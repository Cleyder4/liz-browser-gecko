package io.github.lizbrowser.mobile

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.widget.FrameLayout
import android.widget.ImageView
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/** Ícones dos sites: tenta /apple-touch-icon.png e /favicon.ico do próprio site, guarda em cache. */
class Favicons(private val ctx: Context) {
    private val mem = HashMap<String, Bitmap?>()
    private val waiting = HashMap<String, MutableList<(Bitmap?) -> Unit>>()
    private val pool = Executors.newFixedThreadPool(3)
    private val main = Handler(Looper.getMainLooper())
    private val dir = File(ctx.cacheDir, "favicons").apply { mkdirs() }

    fun get(host: String, cb: (Bitmap?) -> Unit) {
        if (host.isBlank()) return cb(null)
        if (mem.containsKey(host)) return cb(mem[host])
        waiting[host]?.let { it += cb; return }
        waiting[host] = mutableListOf(cb)
        pool.execute {
            val bmp = runCatching { load(host) }.getOrNull()
            main.post {
                mem[host] = bmp
                waiting.remove(host)?.forEach { it(bmp) }
            }
        }
    }

    private fun load(host: String): Bitmap? {
        val f = File(dir, host.replace(Regex("[^a-zA-Z0-9.-]"), "_") + ".png")
        if (f.exists()) {
            if (f.length() == 0L && System.currentTimeMillis() - f.lastModified() < 86_400_000L) return null
            BitmapFactory.decodeFile(f.path)?.let { return it }
        }
        for (path in listOf("/apple-touch-icon.png", "/favicon.ico")) {
            val bmp = fetch("https://$host$path") ?: continue
            f.outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
            return bmp
        }
        f.writeBytes(ByteArray(0)) // lembra que não tem ícone por um dia
        return null
    }

    private fun fetch(url: String): Bitmap? {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 5000; c.readTimeout = 5000
        c.instanceFollowRedirects = true
        return try {
            if (c.responseCode !in 200..299) null
            else c.inputStream.use { BitmapFactory.decodeStream(it) }?.takeIf { it.width >= 16 }
        } finally { c.disconnect() }
    }

    /** Quadradinho com a letra do site; troca pelo ícone quando ele chegar. */
    fun view(url: String, title: String, sizeDp: Int, color: Int): FrameLayout {
        val box = FrameLayout(ctx)
        val size = ctx.dp(sizeDp)
        box.layoutParams = android.widget.LinearLayout.LayoutParams(size, size)
        val host = hostOf(url)
        val letter = (title.ifBlank { host }.trim().firstOrNull() ?: '•').uppercaseChar().toString()
        val tv = ctx.text(letter, size = sizeDp * 0.45f, color = 0xFFFFFFFF.toInt(), bold = true).apply {
            gravity = Gravity.CENTER
            background = rounded(color, size * 0.28f)
        }
        box.addView(tv, FrameLayout.LayoutParams(size, size))
        val img = ImageView(ctx).apply { scaleType = ImageView.ScaleType.FIT_CENTER; visibility = android.view.View.GONE }
        box.addView(img, FrameLayout.LayoutParams(size, size))
        if (url.startsWith("http")) get(host) { bmp ->
            if (bmp != null) {
                img.setImageBitmap(bmp); img.visibility = android.view.View.VISIBLE; tv.visibility = android.view.View.GONE
            }
        }
        return box
    }
}
