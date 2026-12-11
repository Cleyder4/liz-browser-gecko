package io.github.lizbrowser.mobile

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import org.mozilla.geckoview.GeckoSession
import java.io.File
import java.util.UUID

fun newId(): String = UUID.randomUUID().toString().substring(0, 8)

class Space(val id: String, var name: String, var color: Int) {
    var selectedTabId: String? = null
}

class Tab(val id: String, var spaceId: String, var url: String, var title: String) {
    var customTitle: String? = null
    var essential = false
    var desktop = false
    var state: String? = null
    var parentId: String? = null
    var folderId: String? = null

    // só em memória
    var session: GeckoSession? = null
    var lastUsed = System.currentTimeMillis()
    var progress = 100
    var canGoBack = false
    var canGoForward = false
    var secure = false
    var playing = false
    var blocked = 0

    val label: String get() = customTitle ?: title.ifBlank { url }
    val asleep: Boolean get() = session == null
}

class Folder(val id: String, var spaceId: String, var name: String) {
    var collapsed = false
}

class Essential(var url: String, var title: String, var tabId: String? = null, var id: String = newId())

class HistoryEntry(val url: String, var title: String, var time: Long)

class DownloadEntry(val name: String, val uri: String, val time: Long)

class Bookmark(var url: String, var title: String, val time: Long)

object Engines {
    /** nome, endereço de pesquisa (%s = termos), site (para o ícone) */
    val list = listOf(
        Triple("Google", "https://www.google.com/search?q=%s", "https://www.google.com"),
        Triple("DuckDuckGo", "https://duckduckgo.com/?q=%s", "https://duckduckgo.com"),
        Triple("Bing", "https://www.bing.com/search?q=%s", "https://www.bing.com"),
        Triple("Startpage", "https://www.startpage.com/do/search?q=%s", "https://www.startpage.com"),
        Triple("Brave Search", "https://search.brave.com/search?q=%s", "https://search.brave.com"),
        Triple("Ecosia", "https://www.ecosia.org/search?q=%s", "https://www.ecosia.org"),
        Triple("Wikipédia", "https://pt.wikipedia.org/w/index.php?search=%s", "https://pt.wikipedia.org"),
    )
    val names get() = list.map { it.first }
    fun url(name: String) = (list.firstOrNull { it.first == name } ?: list[0]).second
    fun site(name: String) = (list.firstOrNull { it.first == name } ?: list[0]).third
}

/** Tudo o que o Liz guarda entre aberturas. Fica em arquivos JSON na pasta do app. */
class Store(ctx: Context) {
    private val stateFile = File(ctx.filesDir, "state.json")
    private val historyFile = File(ctx.filesDir, "history.json")
    private val downloadsFile = File(ctx.filesDir, "downloads.json")
    private val bookmarksFile = File(ctx.filesDir, "bookmarks.json")

    val spaces = mutableListOf<Space>()
    val tabs = mutableListOf<Tab>()
    val folders = mutableListOf<Folder>()
    val essentials = mutableListOf<Essential>()
    val history = mutableListOf<HistoryEntry>()
    val downloads = mutableListOf<DownloadEntry>()
    val bookmarks = mutableListOf<Bookmark>()
    var currentSpaceId = ""
    var currentTabId: String? = null
    var engine = "Google"
    var sleepMinutes = 15
    var firstRun = true
    var barTop = false          // barra de endereço em cima
    var tabsHorizontal = false  // abas numa fileira horizontal em vez da barra lateral
    var appIcon = "cube"        // cube, pride, frog, cat, dog
    var inactiveOpen = true     // seção "Abas inativas" aberta na tela de abas

    fun load() {
        runCatching {
            if (stateFile.exists()) {
                val o = JSONObject(stateFile.readText())
                o.optJSONArray("spaces")?.let { a ->
                    for (i in 0 until a.length()) {
                        val s = a.getJSONObject(i)
                        spaces += Space(s.getString("id"), s.getString("name"), s.getInt("color")).apply {
                            selectedTabId = s.optString("sel").ifBlank { null }
                        }
                    }
                }
                o.optJSONArray("folders")?.let { a ->
                    for (i in 0 until a.length()) {
                        val f = a.getJSONObject(i)
                        folders += Folder(f.getString("id"), f.getString("space"), f.getString("name")).apply {
                            collapsed = f.optBoolean("collapsed")
                        }
                    }
                }
                o.optJSONArray("tabs")?.let { a ->
                    for (i in 0 until a.length()) {
                        val t = a.getJSONObject(i)
                        tabs += Tab(t.getString("id"), t.optString("space"), t.getString("url"), t.optString("title")).apply {
                            customTitle = t.optString("custom").ifBlank { null }
                            essential = t.optBoolean("essential")
                            desktop = t.optBoolean("desktop")
                            state = t.optString("state").ifBlank { null }
                            folderId = t.optString("folder").ifBlank { null }
                        }
                    }
                }
                o.optJSONArray("essentials")?.let { a ->
                    for (i in 0 until a.length()) {
                        val e = a.getJSONObject(i)
                        essentials += Essential(e.getString("url"), e.optString("title"), e.optString("tab").ifBlank { null }, e.optString("id").ifBlank { newId() })
                    }
                }
                currentSpaceId = o.optString("space")
                currentTabId = o.optString("tab").ifBlank { null }
                engine = o.optString("engine", engine)
                sleepMinutes = o.optInt("sleep", sleepMinutes)
                firstRun = o.optBoolean("firstRun", true)
                barTop = o.optBoolean("barTop")
                tabsHorizontal = o.optBoolean("tabsHorizontal")
                appIcon = o.optString("appIcon", appIcon)
                inactiveOpen = o.optBoolean("inactiveOpen", true)
            }
        }
        runCatching {
            if (historyFile.exists()) {
                val a = JSONArray(historyFile.readText())
                for (i in 0 until a.length()) {
                    val h = a.getJSONObject(i)
                    history += HistoryEntry(h.getString("u"), h.optString("t"), h.getLong("d"))
                }
            }
        }
        runCatching {
            if (downloadsFile.exists()) {
                val a = JSONArray(downloadsFile.readText())
                for (i in 0 until a.length()) {
                    val d = a.getJSONObject(i)
                    downloads += DownloadEntry(d.getString("n"), d.getString("u"), d.getLong("d"))
                }
            }
        }
        runCatching {
            if (bookmarksFile.exists()) {
                val a = JSONArray(bookmarksFile.readText())
                for (i in 0 until a.length()) {
                    val b = a.getJSONObject(i)
                    bookmarks += Bookmark(b.getString("u"), b.optString("t"), b.optLong("d"))
                }
            }
        }
        // essenciais apontando para abas que não existem mais
        essentials.forEach { e -> if (tabs.none { it.id == e.tabId }) e.tabId = null }
        if (spaces.isEmpty()) spaces += Space(newId(), "Pessoal", Colors.SPACE[0].second)
        if (spaces.none { it.id == currentSpaceId }) currentSpaceId = spaces[0].id
    }

    fun save() {
        val o = JSONObject()
        o.put("spaces", JSONArray().apply {
            spaces.forEach { s -> put(JSONObject().put("id", s.id).put("name", s.name).put("color", s.color).put("sel", s.selectedTabId ?: "")) }
        })
        o.put("folders", JSONArray().apply {
            folders.forEach { f -> put(JSONObject().put("id", f.id).put("space", f.spaceId).put("name", f.name).put("collapsed", f.collapsed)) }
        })
        o.put("tabs", JSONArray().apply {
            tabs.forEach { t ->
                put(JSONObject().put("id", t.id).put("space", t.spaceId).put("url", t.url).put("title", t.title)
                    .put("custom", t.customTitle ?: "").put("essential", t.essential).put("desktop", t.desktop)
                    .put("state", t.state ?: "").put("folder", t.folderId ?: ""))
            }
        })
        o.put("essentials", JSONArray().apply {
            essentials.forEach { e -> put(JSONObject().put("id", e.id).put("url", e.url).put("title", e.title).put("tab", e.tabId ?: "")) }
        })
        o.put("space", currentSpaceId).put("tab", currentTabId ?: "")
        o.put("engine", engine).put("sleep", sleepMinutes).put("firstRun", firstRun)
        o.put("barTop", barTop).put("tabsHorizontal", tabsHorizontal).put("appIcon", appIcon).put("inactiveOpen", inactiveOpen)
        writeAtomic(stateFile, o.toString())
    }

    fun saveHistory() {
        while (history.size > 2000) history.removeAt(0)
        writeAtomic(historyFile, JSONArray().apply {
            history.forEach { put(JSONObject().put("u", it.url).put("t", it.title).put("d", it.time)) }
        }.toString())
    }

    fun saveDownloads() {
        writeAtomic(downloadsFile, JSONArray().apply {
            downloads.forEach { put(JSONObject().put("n", it.name).put("u", it.uri).put("d", it.time)) }
        }.toString())
    }

    fun saveBookmarks() {
        writeAtomic(bookmarksFile, JSONArray().apply {
            bookmarks.forEach { put(JSONObject().put("u", it.url).put("t", it.title).put("d", it.time)) }
        }.toString())
    }

    fun bookmarked(url: String) = bookmarks.any { it.url == url }

    private fun writeAtomic(f: File, text: String) {
        val tmp = File(f.parentFile, f.name + ".tmp")
        tmp.writeText(text)
        tmp.renameTo(f)
    }
}
