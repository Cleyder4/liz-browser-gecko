package io.github.lizbrowser.mobile

import android.content.Context
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.math.BigInteger
import java.net.HttpURLConnection
import java.net.URL
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.MessageDigest
import java.security.SecureRandom
import java.security.interfaces.ECPublicKey
import java.security.spec.ECGenParameterSpec
import java.security.spec.ECPoint
import java.security.spec.ECPublicKeySpec
import java.security.spec.PKCS8EncodedKeySpec
import java.util.concurrent.Executors
import javax.crypto.Cipher
import javax.crypto.KeyAgreement
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.IvParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * Sincronização com o Liz do computador pela Conta Mozilla (Firefox Sync), sem bibliotecas extras.
 *
 * - Entrada: OAuth da Conta Mozilla numa aba do próprio Liz, com PKCE e a chave de escopo
 *   "oldsync" entregue criptografada (JWE ECDH-ES + A256GCM) para uma chave gerada no aparelho.
 * - Servidor: tokenserver da Mozilla -> armazenamento do Sync 1.5 com autenticação HAWK.
 * - Dados: a coleção "lizspaces", no mesmo formato do Liz Gecko para PC (LizSync.sys.mjs):
 *   "s-<id>" espaço {k, name, color, order}, "g-<id>" pasta {k, label, color, space},
 *   "t-<id>" aba {k, url, title, pinned, space, group, order}; pinned = Essencial.
 *   Cada registro é criptografado com AES-256-CBC + HMAC-SHA256 (chave da coleção em crypto/keys).
 * - Também lê as coleções "clients" e "tabs" para mostrar as abas dos outros aparelhos.
 */
class LizSync(private val ctx: Context, private val store: Store) {

    companion object {
        // Mesmo client_id e redirect do Firefox para Android (Fenix), como fazem IronFox e Fennec F-Droid.
        const val CLIENT_ID = "a2270f727f45f648"
        const val REDIRECT = "https://accounts.firefox.com/oauth/success/$CLIENT_ID"
        const val AUTH_URL = "https://accounts.firefox.com/authorization"
        const val TOKEN_URL = "https://api.accounts.firefox.com/v1/oauth/token"
        const val PROFILE_URL = "https://profile.accounts.firefox.com/v1/profile"
        const val TOKENSERVER = "https://token.services.mozilla.com/1.0/sync/1.5"
        const val SCOPE_SYNC = "https://identity.mozilla.com/apps/oldsync"
        const val COLLECTION = "lizspaces"
    }

    class Device(val name: String, val type: String, val tabs: List<Pair<String, String>>, val lastUsed: Long)

    private val file = File(ctx.filesDir, "sync.json")
    private val pool = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private val rnd = SecureRandom()

    // conta
    var email: String? = null; private set
    private var refreshToken: String? = null
    private var accessToken: String? = null
    private var accessExpiry = 0L
    private var kid: String? = null
    private var kSync: ByteArray? = null
    // sessão no servidor do Sync
    private var hawkId: String? = null
    private var hawkKey: String? = null
    private var api: String? = null
    private var tokenExpiry = 0L
    // estado
    var lastSync = 0L; private set
    private var lastModified = 0.0
    private var snapshot = HashMap<String, String>()
    var syncSpaces = true
    var syncDevices = true
    var devices: List<Device> = emptyList(); private set
    var busy = false; private set
    var lastError: String? = null; private set

    // login em andamento
    private var pendingState: String? = null
    private var pendingVerifier: String? = null
    private var pendingKey: java.security.KeyPair? = null

    val signedIn get() = refreshToken != null && kSync != null

    init { load() }

    // ------------------------------------------------------------------ entrada e saída

    /** Endereço da página de entrada da Conta Mozilla (abre numa aba). */
    fun beginLogin(): String {
        val kpg = KeyPairGenerator.getInstance("EC").apply { initialize(ECGenParameterSpec("secp256r1")) }
        val kp = kpg.generateKeyPair()
        pendingKey = kp
        pendingState = b64u(random(16))
        val verifier = b64u(random(32))
        pendingVerifier = verifier
        val challenge = b64u(MessageDigest.getInstance("SHA-256").digest(verifier.toByteArray()))
        val pub = kp.public as ECPublicKey
        val jwk = JSONObject().put("kty", "EC").put("crv", "P-256")
            .put("x", b64u(unsigned32(pub.w.affineX))).put("y", b64u(unsigned32(pub.w.affineY)))
        return Uri.parse(AUTH_URL).buildUpon()
            .appendQueryParameter("action", "email")
            .appendQueryParameter("service", "sync")
            .appendQueryParameter("response_type", "code")
            .appendQueryParameter("access_type", "offline")
            .appendQueryParameter("client_id", CLIENT_ID)
            .appendQueryParameter("redirect_uri", REDIRECT)
            .appendQueryParameter("scope", "profile $SCOPE_SYNC")
            .appendQueryParameter("state", pendingState)
            .appendQueryParameter("code_challenge_method", "S256")
            .appendQueryParameter("code_challenge", challenge)
            .appendQueryParameter("keys_jwk", b64u(jwk.toString().toByteArray()))
            .build().toString()
    }

    fun isRedirect(url: String) = url.startsWith(REDIRECT)

    /** A página da conta voltou para o endereço de retorno: troca o código pelas chaves. */
    fun finishLogin(url: String, done: (String?) -> Unit) {
        val u = Uri.parse(url)
        val code = u.getQueryParameter("code")
        val state = u.getQueryParameter("state")
        if (code == null || state == null || state != pendingState) { done("A entrada foi cancelada ou expirou. Tente de novo."); return }
        val verifier = pendingVerifier ?: return done("Tente entrar de novo.")
        val key = pendingKey ?: return done("Tente entrar de novo.")
        bg(done) {
            val r = post(TOKEN_URL, JSONObject().put("client_id", CLIENT_ID).put("grant_type", "authorization_code")
                .put("code", code).put("code_verifier", verifier))
            if (!r.has("keys_jwe")) throw UserMessage("A Conta Mozilla não liberou as chaves do Sync. Isso acontece quando a entrada é feita pelo Google, pela Apple ou por chave de acesso.\n\nToque em Entrar de novo e, na página da conta, digite o seu e-mail e a senha da Conta Mozilla (a mesma usada no Liz do computador).")
            refreshToken = r.getString("refresh_token")
            accessToken = r.getString("access_token")
            accessExpiry = System.currentTimeMillis() + r.optLong("expires_in", 3600) * 1000 - 60_000
            val keys = JSONObject(String(decryptJwe(r.getString("keys_jwe"), key)))
            val k = keys.getJSONObject(SCOPE_SYNC)
            kid = k.getString("kid")
            kSync = b64uDecode(k.getString("k"))
            runCatching { email = getJson(PROFILE_URL, mapOf("Authorization" to "Bearer $accessToken")).optString("email") }
            pendingKey = null; pendingVerifier = null; pendingState = null
            snapshot.clear(); lastModified = 0.0
            save()
            syncNow()
        }
    }

    fun signOut() {
        val token = refreshToken
        email = null; refreshToken = null; accessToken = null; kid = null; kSync = null
        hawkId = null; hawkKey = null; api = null; tokenExpiry = 0; lastSync = 0; lastModified = 0.0
        snapshot.clear(); devices = emptyList()
        save()
        if (token != null) pool.execute { runCatching { post("https://api.accounts.firefox.com/v1/oauth/destroy", JSONObject().put("client_id", CLIENT_ID).put("token", token)) } }
    }

    // ------------------------------------------------------------------ sincronizar

    /** Sincroniza em segundo plano; [done] recebe null quando deu certo ou a mensagem de erro. */
    fun sync(apply: (List<Triple<String, Boolean, JSONObject?>>) -> Unit, collect: () -> Map<String, JSONObject>, done: (String?) -> Unit) {
        if (!signedIn || busy) { done(null); return }
        busy = true
        // o estado local é lido na thread principal, antes de ir para a rede
        val local = collect()
        pool.execute {
            val err = runCatching { syncInner(local, apply) }.exceptionOrNull()
            if (err != null) android.util.Log.w("LizSync", "sync falhou: ${err.javaClass.name}: ${err.message}", err)
            main.post {
                busy = false
                lastError = err?.let { friendly(it) }
                if (err == null) { lastSync = System.currentTimeMillis(); save() }
                done(lastError)
            }
        }
    }

    private var syncNowHook: (() -> Unit)? = null
    fun onReadyToSync(hook: () -> Unit) { syncNowHook = hook }
    private fun syncNow() { main.post { syncNowHook?.invoke() } }

    private fun syncInner(localNow: Map<String, JSONObject>, apply: (List<Triple<String, Boolean, JSONObject?>>) -> Unit) {
        ensureToken()
        val (encKey, macKey) = collectionKey(COLLECTION)
        var local = localNow

        if (syncSpaces) {
            // 1. baixa o que mudou nos outros aparelhos
            val since = lastModified
            val incoming = getArray("/storage/$COLLECTION?full=1" + if (since > 0) "&newer=$since" else "")
            val changes = mutableListOf<Triple<String, Boolean, JSONObject?>>()
            var maxMod = since
            for (i in 0 until incoming.length()) {
                val bso = incoming.getJSONObject(i)
                maxMod = maxOf(maxMod, bso.optDouble("modified", 0.0))
                val clear = runCatching { decryptRecord(bso.getString("payload"), encKey, macKey) }.getOrNull() ?: continue
                val id = clear.optString("id", bso.getString("id"))
                val deleted = clear.optBoolean("deleted")
                changes += Triple(id, deleted, if (deleted) null else clear.optJSONObject("item"))
            }
            if (changes.isNotEmpty()) {
                // aplica na thread principal e espera, para depois enviar o estado já mesclado
                val lock = Object()
                var applied: Map<String, JSONObject>? = null
                main.post {
                    apply(changes)
                    synchronized(lock) { applied = collectHook?.invoke() ?: local; lock.notifyAll() }
                }
                synchronized(lock) { while (applied == null) lock.wait(10_000) }
                local = applied!!
                changes.forEach { (id, del, item) -> if (del) snapshot.remove(id) else if (item != null) snapshot[id] = keyOf(item) }
            }
            lastModified = maxMod

            // 2. envia o que mudou aqui (ou tudo, na primeira vez)
            val out = JSONArray()
            local.forEach { (id, item) ->
                val k = keyOf(item)
                if (snapshot[id] != k) out.put(JSONObject().put("id", id).put("payload", encryptRecord(JSONObject().put("id", id).put("item", item), encKey, macKey)))
            }
            if (lastSync > 0) snapshot.keys.filter { it !in local }.forEach { id ->
                out.put(JSONObject().put("id", id).put("payload", encryptRecord(JSONObject().put("id", id).put("deleted", true), encKey, macKey)))
            }
            var i = 0
            while (i < out.length()) {
                val batch = JSONArray()
                for (j in i until minOf(i + 100, out.length())) batch.put(out.get(j))
                val r = request("POST", "/storage/$COLLECTION", batch.toString())
                runCatching { lastModified = maxOf(lastModified, JSONObject(r).optDouble("modified", lastModified)) }
                i += 100
            }
            snapshot.clear()
            local.forEach { (id, item) -> snapshot[id] = keyOf(item) }
        }

        // 3. abas dos outros aparelhos (coleções padrão do Firefox Sync)
        if (syncDevices) devices = runCatching { readDevices() }.getOrDefault(devices)
        save()
    }

    /** Chamado na thread principal para reler o estado depois de aplicar o que chegou. */
    var collectHook: (() -> Map<String, JSONObject>)? = null

    private fun keyOf(item: JSONObject): String {
        val copy = JSONObject(item.toString())
        copy.remove("title")
        return copy.toString()
    }

    private fun readDevices(): List<Device> {
        val (encKey, macKey) = collectionKey("clients")
        val names = HashMap<String, Pair<String, String>>()
        runCatching {
            val clients = getArray("/storage/clients?full=1")
            for (i in 0 until clients.length()) {
                val c = runCatching { decryptRecord(clients.getJSONObject(i).getString("payload"), encKey, macKey) }.getOrNull() ?: continue
                names[c.optString("id")] = c.optString("name") to c.optString("type")
            }
        }
        val (tk, tm) = collectionKey("tabs")
        val arr = getArray("/storage/tabs?full=1")
        val out = mutableListOf<Device>()
        for (i in 0 until arr.length()) {
            val bso = arr.getJSONObject(i)
            val r = runCatching { decryptRecord(bso.getString("payload"), tk, tm) }.getOrNull() ?: continue
            val tabs = r.optJSONArray("tabs") ?: continue
            val list = mutableListOf<Pair<String, String>>()
            var last = 0L
            for (j in 0 until tabs.length()) {
                val t = tabs.getJSONObject(j)
                val url = t.optJSONArray("urlHistory")?.optString(0) ?: continue
                list += t.optString("title").ifBlank { url } to url
                last = maxOf(last, t.optLong("lastUsed") * 1000)
            }
            if (list.isEmpty()) continue
            val (name, type) = names[r.optString("id")] ?: (r.optString("clientName").ifBlank { "Outro aparelho" } to "desktop")
            out += Device(name.ifBlank { r.optString("clientName") }, type, list, (bso.optDouble("modified", 0.0) * 1000).toLong().coerceAtLeast(last))
        }
        return out.sortedByDescending { it.lastUsed }
    }

    // ------------------------------------------------------------------ tokens

    private fun ensureToken() {
        if (accessToken == null || System.currentTimeMillis() > accessExpiry) {
            val r = post(TOKEN_URL, JSONObject().put("client_id", CLIENT_ID).put("grant_type", "refresh_token")
                .put("refresh_token", refreshToken).put("scope", SCOPE_SYNC))
            accessToken = r.getString("access_token")
            accessExpiry = System.currentTimeMillis() + r.optLong("expires_in", 3600) * 1000 - 60_000
            tokenExpiry = 0
        }
        if (api == null || System.currentTimeMillis() > tokenExpiry) {
            val r = getJson(TOKENSERVER, mapOf("Authorization" to "Bearer $accessToken", "X-KeyID" to kid!!))
            hawkId = r.getString("id")
            hawkKey = r.getString("key")
            api = r.getString("api_endpoint").trimEnd('/')
            tokenExpiry = System.currentTimeMillis() + r.optLong("duration", 300) * 1000 - 30_000
            keysCache = null
        }
    }

    private var keysCache: JSONObject? = null

    /** Chave da coleção (ou a padrão), tirada de crypto/keys com a chave da conta. */
    private fun collectionKey(collection: String): Pair<ByteArray, ByteArray> {
        val keys = keysCache ?: run {
            val bso = JSONObject(request("GET", "/storage/crypto/keys", null))
            val ks = kSync!!
            decryptRecord(bso.getString("payload"), ks.copyOfRange(0, 32), ks.copyOfRange(32, 64)).also { keysCache = it }
        }
        val pair = keys.optJSONObject("collections")?.optJSONArray(collection) ?: keys.getJSONArray("default")
        return Base64.decode(pair.getString(0), Base64.DEFAULT) to Base64.decode(pair.getString(1), Base64.DEFAULT)
    }

    // ------------------------------------------------------------------ criptografia dos registros

    private fun decryptRecord(payload: String, enc: ByteArray, mac: ByteArray): JSONObject {
        val p = JSONObject(payload)
        val ct = p.getString("ciphertext")
        val hmac = hex(hmac(mac, ct.toByteArray()))
        if (!MessageDigest.isEqual(hmac.toByteArray(), p.getString("hmac").lowercase().toByteArray())) error("HMAC inválido")
        val c = Cipher.getInstance("AES/CBC/PKCS5Padding")
        c.init(Cipher.DECRYPT_MODE, SecretKeySpec(enc, "AES"), IvParameterSpec(Base64.decode(p.getString("IV"), Base64.DEFAULT)))
        return JSONObject(String(c.doFinal(Base64.decode(ct, Base64.DEFAULT))))
    }

    private fun encryptRecord(clear: JSONObject, enc: ByteArray, mac: ByteArray): String {
        val iv = random(16)
        val c = Cipher.getInstance("AES/CBC/PKCS5Padding")
        c.init(Cipher.ENCRYPT_MODE, SecretKeySpec(enc, "AES"), IvParameterSpec(iv))
        val ct = Base64.encodeToString(c.doFinal(clear.toString().toByteArray()), Base64.NO_WRAP)
        return JSONObject().put("ciphertext", ct).put("IV", Base64.encodeToString(iv, Base64.NO_WRAP))
            .put("hmac", hex(hmac(mac, ct.toByteArray()))).toString()
    }

    /** JWE compacto com ECDH-ES (P-256) e A256GCM, como a Conta Mozilla entrega as chaves. */
    private fun decryptJwe(jwe: String, kp: java.security.KeyPair): ByteArray {
        val parts = jwe.split(".")
        val header = JSONObject(String(b64uDecode(parts[0])))
        val epk = header.getJSONObject("epk")
        val params = (kp.public as ECPublicKey).params
        val peer = KeyFactory.getInstance("EC").generatePublic(ECPublicKeySpec(
            ECPoint(BigInteger(1, b64uDecode(epk.getString("x"))), BigInteger(1, b64uDecode(epk.getString("y")))), params))
        val ka = KeyAgreement.getInstance("ECDH")
        ka.init(KeyFactory.getInstance("EC").generatePrivate(PKCS8EncodedKeySpec(kp.private.encoded)))
        ka.doPhase(peer, true)
        val z = ka.generateSecret()
        // Concat KDF (RFC 7518, 4.6.2)
        val enc = header.optString("enc", "A256GCM")
        fun lenPrefixed(b: ByteArray) = java.nio.ByteBuffer.allocate(4 + b.size).putInt(b.size).put(b).array()
        val apu = header.optString("apu").takeIf { it.isNotEmpty() }?.let { b64uDecode(it) } ?: ByteArray(0)
        val apv = header.optString("apv").takeIf { it.isNotEmpty() }?.let { b64uDecode(it) } ?: ByteArray(0)
        val other = lenPrefixed(enc.toByteArray()) + lenPrefixed(apu) + lenPrefixed(apv) + java.nio.ByteBuffer.allocate(4).putInt(256).array()
        val cek = MessageDigest.getInstance("SHA-256").digest(java.nio.ByteBuffer.allocate(4).putInt(1).array() + z + other)
        val iv = b64uDecode(parts[2])
        val ct = b64uDecode(parts[3])
        val tag = b64uDecode(parts[4])
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.DECRYPT_MODE, SecretKeySpec(cek, "AES"), GCMParameterSpec(128, iv))
        c.updateAAD(parts[0].toByteArray(Charsets.US_ASCII))
        return c.doFinal(ct + tag)
    }

    // ------------------------------------------------------------------ HTTP

    private fun request(method: String, path: String, body: String?): String {
        val url = URL(api + path)
        val c = url.openConnection() as HttpURLConnection
        c.requestMethod = method
        c.connectTimeout = 15_000; c.readTimeout = 30_000
        c.setRequestProperty("Authorization", hawk(method, url))
        c.setRequestProperty("Accept", "application/json")
        if (body != null) {
            c.doOutput = true
            c.setRequestProperty("Content-Type", "application/json; charset=utf-8")
            c.outputStream.use { it.write(body.toByteArray()) }
        }
        return read(c)
    }

    private fun getArray(path: String) = runCatching { JSONArray(request("GET", path, null)) }.getOrElse { e ->
        if (e is HttpError && e.code == 404) JSONArray() else throw e
    }

    /** Cabeçalho HAWK (sem hash do corpo, que o Sync não exige). */
    private fun hawk(method: String, url: URL): String {
        val ts = (System.currentTimeMillis() / 1000).toString()
        val nonce = b64u(random(8))
        val port = if (url.port != -1) url.port else url.defaultPort
        val res = url.path + (url.query?.let { "?$it" } ?: "")
        val norm = "hawk.1.header\n$ts\n$nonce\n$method\n$res\n${url.host.lowercase()}\n$port\n\n\n"
        val mac = Base64.encodeToString(hmac(hawkKey!!.toByteArray(), norm.toByteArray()), Base64.NO_WRAP)
        return "Hawk id=\"$hawkId\", ts=\"$ts\", nonce=\"$nonce\", mac=\"$mac\""
    }

    private fun post(url: String, body: JSONObject): JSONObject {
        val c = URL(url).openConnection() as HttpURLConnection
        c.requestMethod = "POST"
        c.connectTimeout = 15_000; c.readTimeout = 30_000
        c.doOutput = true
        c.setRequestProperty("Content-Type", "application/json")
        c.outputStream.use { it.write(body.toString().toByteArray()) }
        return JSONObject(read(c))
    }

    private fun getJson(url: String, headers: Map<String, String>): JSONObject {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15_000; c.readTimeout = 30_000
        headers.forEach { (k, v) -> c.setRequestProperty(k, v) }
        return JSONObject(read(c))
    }

    class HttpError(val code: Int, msg: String) : Exception("HTTP $code: $msg")

    private fun read(c: HttpURLConnection): String {
        try {
            val code = c.responseCode
            val text = (if (code in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
            if (code !in 200..299) throw HttpError(code, text.take(300))
            return text
        } finally { c.disconnect() }
    }

    class UserMessage(msg: String) : Exception(msg)

    private fun friendly(e: Throwable): String = when {
        e is UserMessage -> e.message ?: ""
        e is HttpError && (e.code == 401 || e.code == 400) && e.message?.contains("invalid", true) == true -> {
            "A sessão da conta expirou. Saia e entre de novo."
        }
        e is HttpError -> "O servidor respondeu com erro ${e.code}.\n\n${e.message?.take(300)}"
        e is java.net.UnknownHostException || e is java.net.SocketTimeoutException -> "Sem conexão com a internet."
        else -> "Não foi possível concluir (${e.javaClass.simpleName}: ${e.message?.take(200)})."
    }

    private fun bg(done: (String?) -> Unit, block: () -> Unit) {
        pool.execute {
            val err = runCatching { block() }.exceptionOrNull()
            if (err != null) android.util.Log.w("LizSync", "falha: ${err.javaClass.name}: ${err.message}", err)
            main.post { done(err?.let { friendly(it) }) }
        }
    }

    // ------------------------------------------------------------------ guardar

    private fun load() {
        runCatching {
            if (!file.exists()) return
            val o = JSONObject(file.readText())
            email = o.optString("email").ifBlank { null }
            refreshToken = o.optString("refresh").ifBlank { null }
            kid = o.optString("kid").ifBlank { null }
            kSync = o.optString("ksync").ifBlank { null }?.let { Base64.decode(it, Base64.NO_WRAP) }
            lastSync = o.optLong("lastSync")
            lastModified = o.optDouble("lastModified", 0.0)
            syncSpaces = o.optBoolean("spaces", true)
            syncDevices = o.optBoolean("devices", true)
            o.optJSONObject("snapshot")?.let { s -> s.keys().forEach { snapshot[it] = s.getString(it) } }
        }
    }

    @Synchronized private fun save() {
        val o = JSONObject()
            .put("email", email ?: "").put("refresh", refreshToken ?: "").put("kid", kid ?: "")
            .put("ksync", kSync?.let { Base64.encodeToString(it, Base64.NO_WRAP) } ?: "")
            .put("lastSync", lastSync).put("lastModified", lastModified)
            .put("spaces", syncSpaces).put("devices", syncDevices)
            .put("snapshot", JSONObject(snapshot as Map<*, *>))
        val tmp = File(file.parentFile, file.name + ".tmp")
        tmp.writeText(o.toString())
        tmp.renameTo(file)
    }

    fun saveOptions() = pool.execute { save() }

    // ------------------------------------------------------------------ utilidades

    private fun random(n: Int) = ByteArray(n).also { rnd.nextBytes(it) }
    private fun hmac(key: ByteArray, data: ByteArray) = Mac.getInstance("HmacSHA256").run { init(SecretKeySpec(key, "HmacSHA256")); doFinal(data) }
    private fun hex(b: ByteArray) = b.joinToString("") { "%02x".format(it) }
    private fun b64u(b: ByteArray) = Base64.encodeToString(b, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)
    private fun b64uDecode(s: String) = Base64.decode(s, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)
    private fun unsigned32(v: BigInteger): ByteArray {
        val b = v.toByteArray()
        return when {
            b.size == 32 -> b
            b.size > 32 -> b.copyOfRange(b.size - 32, b.size)
            else -> ByteArray(32 - b.size) + b
        }
    }
}
