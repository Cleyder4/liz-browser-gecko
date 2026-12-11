package io.github.lizbrowser.mobile

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import android.webkit.URLUtil
import android.widget.Toast
import org.mozilla.geckoview.WebResponse
import java.io.File
import java.net.URLDecoder

/** Salva arquivos baixados na pasta Downloads do celular. */
object Downloads {
    fun save(ctx: Context, response: WebResponse, done: (DownloadEntry?) -> Unit) {
        val body = response.body ?: return done(null)
        val headers = response.headers
        val cd = headers.entries.firstOrNull { it.key.equals("Content-Disposition", true) }?.value
        val mime = headers.entries.firstOrNull { it.key.equals("Content-Type", true) }?.value
            ?.substringBefore(';')?.trim()?.ifBlank { null }
        val name = fileName(response.uri, cd, mime)
        val main = Handler(Looper.getMainLooper())
        Toast.makeText(ctx, "Baixando $name", Toast.LENGTH_SHORT).show()
        Thread {
            val result = runCatching {
                val uri: Uri
                if (Build.VERSION.SDK_INT >= 29) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, name)
                        put(MediaStore.Downloads.MIME_TYPE, mime ?: "application/octet-stream")
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val r = ctx.contentResolver
                    uri = r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)!!
                    r.openOutputStream(uri)!!.use { out -> body.use { it.copyTo(out) } }
                    values.clear(); values.put(MediaStore.Downloads.IS_PENDING, 0)
                    r.update(uri, values, null, null)
                } else {
                    // Android 8/9: pasta Downloads do próprio Liz (não precisa de permissão)
                    val dir = ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: ctx.filesDir
                    dir.mkdirs()
                    var f = File(dir, name); var i = 1
                    while (f.exists()) { f = File(dir, "${name.substringBeforeLast('.')} ($i).${name.substringAfterLast('.', "bin")}"); i++ }
                    f.outputStream().use { out -> body.use { it.copyTo(out) } }
                    uri = Uri.fromFile(f)
                }
                DownloadEntry(name, uri.toString(), System.currentTimeMillis())
            }
            main.post {
                val entry = result.getOrNull()
                Toast.makeText(ctx, if (entry != null) "Download concluído: $name" else "Falha ao baixar $name", Toast.LENGTH_LONG).show()
                done(entry)
            }
        }.start()
    }

    private fun fileName(url: String, cd: String?, mime: String?): String {
        val fromCd = cd?.let {
            Regex("filename\\*=(?:UTF-8'')?([^;]+)", RegexOption.IGNORE_CASE).find(it)?.groupValues?.get(1)
                ?.let { v -> runCatching { URLDecoder.decode(v.trim('"', ' '), "UTF-8") }.getOrNull() }
                ?: Regex("filename=\"?([^\";]+)\"?", RegexOption.IGNORE_CASE).find(it)?.groupValues?.get(1)
        }
        var name = (fromCd ?: URLUtil.guessFileName(url, cd, mime)).replace(Regex("[\\\\/:*?\"<>|]"), "_").trim()
        if (name.isBlank()) name = "download"
        if (!name.contains('.') && mime != null) {
            MimeTypeMap.getSingleton().getExtensionFromMimeType(mime)?.let { name += ".$it" }
        }
        return name
    }
}
