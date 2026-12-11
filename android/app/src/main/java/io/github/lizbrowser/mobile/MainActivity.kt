package io.github.lizbrowser.mobile

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.app.Dialog
import android.app.DownloadManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentCallbacks2
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.Editable
import android.text.TextWatcher
import android.util.TypedValue
import android.view.GestureDetector
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.GridLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.addCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.graphics.ColorUtils
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.drawerlayout.widget.DrawerLayout
import org.mozilla.geckoview.AllowOrDeny
import org.mozilla.geckoview.ContentBlocking
import org.mozilla.geckoview.GeckoResult
import org.mozilla.geckoview.GeckoRuntime
import org.mozilla.geckoview.GeckoSession
import org.mozilla.geckoview.GeckoSession.ContentDelegate
import org.mozilla.geckoview.GeckoSession.NavigationDelegate
import org.mozilla.geckoview.GeckoSession.PermissionDelegate
import org.mozilla.geckoview.GeckoSession.ProgressDelegate
import org.mozilla.geckoview.GeckoSessionSettings
import org.mozilla.geckoview.GeckoView
import org.mozilla.geckoview.MediaSession
import org.mozilla.geckoview.StorageController
import org.mozilla.geckoview.WebExtension
import org.mozilla.geckoview.WebExtensionController
import org.mozilla.geckoview.WebResponse
import java.io.File
import org.json.JSONObject
import kotlin.math.abs
import kotlin.math.max

/** Ação de um item de menu (o valor devolvido é ignorado). */
typealias Action = () -> Any?

class MainActivity : ComponentActivity() {

    companion object {
        const val PRIVACY_URL = "https://liz-browser.github.io/privacidade.html"
        const val ADDONS_URL = "https://addons.mozilla.org/pt-BR/android/"
    }

    private lateinit var store: Store
    private lateinit var runtime: GeckoRuntime
    private lateinit var icons: Favicons
    private val handler = Handler(Looper.getMainLooper())
    private val prompts by lazy { Prompts(this) }
    private lateinit var sync: LizSync
    private var applyingSync = false
    private var loginTab: Tab? = null

    // telas
    private lateinit var root: FrameLayout
    private lateinit var drawer: DrawerLayout
    private lateinit var mainFrame: FrameLayout
    private lateinit var column: LinearLayout
    private lateinit var pageArea: FrameLayout
    private lateinit var chrome: LinearLayout
    private lateinit var geckoView: GeckoView
    private lateinit var home: LinearLayout
    private lateinit var homeCube: LizCubeView
    private lateinit var homeTitle: TextView
    private lateinit var progress: ProgressBar
    private lateinit var bar: LinearLayout
    private lateinit var strip: HorizontalScrollView
    private lateinit var stripRow: LinearLayout
    private lateinit var tabsBtn: TextView
    private lateinit var urlPill: LinearLayout
    private lateinit var engineBtn: FrameLayout
    private lateinit var urlText: TextView
    private lateinit var lockIcon: ImageView
    private lateinit var findBar: LinearLayout
    private lateinit var findInput: EditText
    private lateinit var findCount: TextView
    private lateinit var side: LinearLayout
    private var sideCube: LizCubeView? = null
    private lateinit var palette: LinearLayout
    private lateinit var paletteInput: EditText
    private lateinit var paletteList: LinearLayout
    private lateinit var glance: FrameLayout
    private lateinit var glanceView: GeckoView
    private lateinit var glanceTitle: TextView
    private lateinit var tabsScreen: LinearLayout
    private lateinit var tabsHead: LinearLayout
    private lateinit var tabsContent: LinearLayout
    private lateinit var tabsScroll: ScrollView
    private lateinit var tabsAdd: FrameLayout
    private var tabsCube: LizCubeView? = null
    private var splash: FrameLayout? = null

    private var current: Tab? = null
    private var glanceSession: GeckoSession? = null
    private var glanceUrl = ""
    private var paletteNewTab = false
    /** "Desta vez, pesquisar em": vale só para a próxima pesquisa. */
    private var oneShotEngine: String? = null
    /** A caixa de pesquisa mostrando só favoritos, abas ou histórico. */
    private var paletteFilter: String? = null
    private var fullscreen = false
    private var sideDirty = true
    private var tabsSection = "tabs"
    private val closed = ArrayDeque<Tab>()
    private val thumbs = HashMap<String, Bitmap>()
    private val thumbDir by lazy { File(cacheDir, "thumbs").apply { mkdirs() } }

    // ---------- arquivos e permissões do Android ----------

    private var fileCallback: ((Array<Uri>?) -> Unit)? = null
    private val fileLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val cb = fileCallback; fileCallback = null
        val data = r.data
        if (r.resultCode != RESULT_OK || data == null) { cb?.invoke(null); return@registerForActivityResult }
        val uris = mutableListOf<Uri>()
        data.clipData?.let { c -> for (i in 0 until c.itemCount) uris += c.getItemAt(i).uri }
        if (uris.isEmpty()) data.data?.let { uris += it }
        cb?.invoke(uris.toTypedArray())
    }

    fun pickFiles(mimeTypes: Array<String>?, multiple: Boolean, cb: (Array<Uri>?) -> Unit) {
        fileCallback?.invoke(null)
        fileCallback = cb
        val types = mimeTypes?.filter { it.isNotBlank() && !it.startsWith(".") } ?: emptyList()
        val i = Intent(Intent.ACTION_GET_CONTENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = if (types.size == 1) types[0] else "*/*"
            if (types.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, types.toTypedArray())
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multiple)
        }
        runCatching { fileLauncher.launch(Intent.createChooser(i, "Escolher arquivo")) }.onFailure {
            fileCallback = null; cb(null)
        }
    }

    private var permCallback: PermissionDelegate.Callback? = null
    private val permLauncher = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { res ->
        val cb = permCallback; permCallback = null
        if (res.values.all { it }) cb?.grant() else cb?.reject()
    }

    // ---------- ciclo de vida ----------

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        store = Store(this).apply { load() }
        icons = Favicons(this)
        sync = LizSync(this, store).apply {
            collectHook = { collectSync() }
            onReadyToSync { syncSoon(0) }
        }
        buildUi()
        // a tela de abertura (cubo se montando) aparece antes de o motor começar a carregar
        if (savedInstanceState == null) showSplash()
        runtime = (application as LizApp).runtime
        setupExtensions()

        onBackPressedDispatcher.addCallback(this) { handleBack() }

        val restored = store.tabs.firstOrNull { it.id == store.currentTabId }
            ?.takeIf { it.essential || it.spaceId == store.currentSpaceId }
            ?: spaceTabs().let { list -> list.firstOrNull { it.id == space().selectedTabId } ?: list.lastOrNull() }
        selectTab(restored)
        handleIntent(intent)
        if (store.firstRun) handler.postDelayed({ showIntro() }, 1500)
        handler.postDelayed(sleepTick, 60_000)
        handler.postDelayed(syncTick, 4_000)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleIntent(intent)
    }

    override fun onPause() {
        super.onPause()
        current?.let { captureThumb(it) }
        saveNow()
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        super.onDestroy()
    }

    @Suppress("DEPRECATION")
    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW) {
            store.tabs.filter { it !== current && !it.asleep }.forEach { sleep(it) }
            thumbs.clear()
        }
    }

    private fun handleIntent(intent: Intent?) {
        intent ?: return
        when (intent.action) {
            Intent.ACTION_VIEW -> intent.dataString?.let { openUrl(it, newTab = true) }
            Intent.ACTION_SEND -> intent.getStringExtra(Intent.EXTRA_TEXT)?.let { txt ->
                val link = Regex("https?://\\S+").find(txt)?.value
                openUrl(link ?: searchUrl(txt), newTab = true)
            }
            Intent.ACTION_WEB_SEARCH -> intent.getStringExtra("query")?.let { openUrl(searchUrl(it), newTab = true) }
        }
        intent.action = null
    }

    // ---------- montagem da interface ----------

    private fun buildUi() {
        root = FrameLayout(this)
        drawer = DrawerLayout(this)
        drawer.setScrimColor(Colors.alpha(Color.BLACK, 140))

        mainFrame = FrameLayout(this)
        column = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }

        pageArea = FrameLayout(this)
        geckoView = GeckoView(this)
        pageArea.addView(geckoView, FrameLayout.LayoutParams(MATCH, MATCH))
        home = buildHome()
        pageArea.addView(home, FrameLayout.LayoutParams(MATCH, MATCH))

        findBar = buildFindBar()
        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100; isIndeterminate = false
        }
        bar = buildBar()
        strip = HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false; isFillViewport = false }
        stripRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(6), 0, dp(6), 0)
        }
        strip.addView(stripRow, FrameLayout.LayoutParams(WRAP, MATCH))
        chrome = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        applyLayout()

        mainFrame.addView(column, FrameLayout.LayoutParams(MATCH, MATCH))
        tabsScreen = buildTabsScreen()
        mainFrame.addView(tabsScreen, FrameLayout.LayoutParams(MATCH, MATCH))
        glance = buildGlance()
        mainFrame.addView(glance, FrameLayout.LayoutParams(MATCH, MATCH))
        palette = buildPalette()
        mainFrame.addView(palette, FrameLayout.LayoutParams(MATCH, MATCH))

        drawer.addView(mainFrame, DrawerLayout.LayoutParams(MATCH, MATCH))

        side = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Colors.BG)
            isClickable = true
        }
        drawer.addView(side, DrawerLayout.LayoutParams(dp(310), MATCH, Gravity.START))
        drawer.addDrawerListener(object : DrawerLayout.SimpleDrawerListener() {
            override fun onDrawerStateChanged(newState: Int) {
                if (newState != DrawerLayout.STATE_IDLE && sideDirty) renderSide()
            }
            override fun onDrawerOpened(drawerView: View) { sideCube?.burst(1) }
        })

        root.addView(drawer, FrameLayout.LayoutParams(MATCH, MATCH))
        setContentView(root)
        window.setBackgroundDrawable(ColorDrawable(Colors.BG))

        ViewCompat.setOnApplyWindowInsetsListener(drawer) { _, insets ->
            val sys = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            if (fullscreen) mainFrame.setPadding(0, 0, 0, 0)
            else mainFrame.setPadding(sys.left, sys.top, sys.right, max(sys.bottom, ime.bottom))
            side.setPadding(sys.left + dp(12), sys.top + dp(12), dp(12), sys.bottom + dp(8))
            WindowInsetsCompat.CONSUMED
        }
        WindowInsetsControllerCompat(window, drawer).isAppearanceLightStatusBars = false
    }

    /** Barra de endereço em cima ou embaixo; abas na barra lateral ou numa fileira junto da barra. */
    private fun applyLayout() {
        column.removeAllViews()
        chrome.removeAllViews()
        listOf(progress, strip, bar, findBar).forEach { (it.parent as? ViewGroup)?.removeView(it) }
        strip.visibility = if (store.tabsHorizontal) View.VISIBLE else View.GONE
        if (store.barTop) {
            chrome.addView(bar, lp(MATCH, dp(56)))
            chrome.addView(strip, lp(MATCH, dp(44)))
            chrome.addView(progress, lp(MATCH, dp(3)))
            column.addView(chrome, lp(MATCH, WRAP))
            column.addView(findBar, lp(MATCH, WRAP))
            column.addView(pageArea, lp(MATCH, 0, 1f))
        } else {
            column.addView(pageArea, lp(MATCH, 0, 1f))
            column.addView(findBar, lp(MATCH, WRAP))
            chrome.addView(progress, lp(MATCH, dp(3)))
            chrome.addView(strip, lp(MATCH, dp(44)))
            chrome.addView(bar, lp(MATCH, dp(56)))
            column.addView(chrome, lp(MATCH, WRAP))
        }
        if (::tabsBtn.isInitialized && current != null) updateBar()
        renderStrip()
    }

    private fun buildHome() = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        setBackgroundColor(Colors.BG)
        setPadding(dp(32), dp(32), dp(32), dp(32))
        homeCube = LizCubeView(context).apply {
            colors = LizLogos.cubeColors(store.appIcon)
            setOnClickListener { burst(3) }
        }
        addView(homeCube, lp(dp(84), dp(84)))
        homeTitle = text("Liz", size = 22f, bold = true).apply { gravity = Gravity.CENTER }
        addView(homeTitle, lp(WRAP, WRAP).apply { topMargin = dp(16) })
        addView(text("Nenhuma aba aberta neste espaço.", color = Colors.MUTED, lines = 2).apply { gravity = Gravity.CENTER },
            lp(WRAP, WRAP).apply { topMargin = dp(6) })
        val search = text("Pesquisar ou digitar endereço", color = Colors.MUTED).apply {
            setPadding(dp(18), dp(14), dp(18), dp(14))
            background = rounded(Colors.PANEL, dp(24).toFloat())
            setOnClickListener { openPalette(newTab = true) }
        }
        addView(search, lp(MATCH, WRAP).apply { topMargin = dp(28) })
    }

    private fun showSplash() {
        val s = FrameLayout(this).apply {
            setBackgroundColor(Colors.BG)
            isClickable = true
        }
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL }
        val cube = LizCubeView(this).apply { colors = LizLogos.cubeColors(store.appIcon) }
        box.addView(cube, lp(dp(112), dp(112)))
        box.addView(text("Liz", size = 26f, bold = true).apply { gravity = Gravity.CENTER; alpha = 0f; animate().alpha(1f).setStartDelay(500).setDuration(400).start() },
            lp(WRAP, WRAP).apply { topMargin = dp(18) })
        s.addView(box, FrameLayout.LayoutParams(WRAP, WRAP, Gravity.CENTER))
        root.addView(s, FrameLayout.LayoutParams(MATCH, MATCH))
        splash = s
        cube.assemble()
        handler.postDelayed({ cube.burst(1) }, 950)
        val hide = Runnable { hideSplash() }
        s.setOnClickListener { handler.removeCallbacks(hide); hideSplash() }
        handler.postDelayed(hide, 1900)
    }

    private fun hideSplash() {
        val s = splash ?: return
        splash = null
        s.animate().alpha(0f).setDuration(260).withEndAction { root.removeView(s) }.start()
    }

    private fun buildBar(): LinearLayout {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(8), dp(6), dp(4), dp(6))
        }
        tabsBtn = text("0", size = 13f, bold = true).apply {
            gravity = Gravity.CENTER
            contentDescription = "Abas"
            // tocar abre a tela de abas; segurar abre a barra lateral (depois que o dedo sai da tela,
            // para o toque não cair num botão da barra que acabou de abrir)
            var held = false
            val hold = Runnable { held = true; performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS) }
            setOnTouchListener { v, ev ->
                when (ev.actionMasked) {
                    MotionEvent.ACTION_DOWN -> { held = false; v.isPressed = true; handler.postDelayed(hold, ViewConfiguration.getLongPressTimeout().toLong()) }
                    MotionEvent.ACTION_UP -> {
                        handler.removeCallbacks(hold); v.isPressed = false
                        if (held || ev.eventTime - ev.downTime >= ViewConfiguration.getLongPressTimeout()) handler.post { renderSide(); drawer.openDrawer(side) } else openTabsScreen()
                    }
                    MotionEvent.ACTION_CANCEL -> { handler.removeCallbacks(hold); v.isPressed = false }
                }
                true
            }
            setOnClickListener { openTabsScreen() }  // leitores de tela
        }
        row.addView(tabsBtn, lp(dp(34), dp(34)).apply { marginEnd = dp(8) })

        urlPill = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(4), 0, dp(14), 0)
            background = rounded(Colors.PANEL, dp(20).toFloat())
        }
        engineBtn = FrameLayout(this).apply {
            contentDescription = "Buscador"
            background = oval(Colors.PANEL2)
            setOnClickListener { showEngineMenu() }
        }
        urlPill.addView(engineBtn, lp(dp(34), dp(32)).apply { marginEnd = dp(8) })
        lockIcon = iconView(Icon.LOCK, 14, Colors.MUTED)
        urlPill.addView(lockIcon, lp(dp(14), dp(14)).apply { marginEnd = dp(6) })
        urlText = text("Pesquisar ou digitar endereço", color = Colors.MUTED)
        urlPill.addView(urlText, lp(0, WRAP, 1f))
        row.addView(urlPill, lp(0, dp(40), 1f))
        renderEngineBtn()

        // tocar abre a caixa de pesquisa; deslizar para os lados troca de aba
        val gd = GestureDetector(this, object : GestureDetector.SimpleOnGestureListener() {
            override fun onDown(e: MotionEvent) = true
            override fun onSingleTapUp(e: MotionEvent): Boolean { openPalette(newTab = current == null); return true }
            override fun onLongPress(e: MotionEvent) { current?.let { copy(it.url, "Endereço copiado") } }
            override fun onFling(e1: MotionEvent?, e2: MotionEvent, vx: Float, vy: Float): Boolean {
                if (abs(vx) > abs(vy) && abs(vx) > 600) { stepTab(if (vx < 0) 1 else -1); return true }
                return false
            }
        })
        urlText.setOnTouchListener { _, ev -> gd.onTouchEvent(ev) }
        urlPill.setOnTouchListener { _, ev -> gd.onTouchEvent(ev) }

        row.addView(roundIcon(Icon.MORE, 40) { showMenu() }.apply { contentDescription = "Menu" })
        return row
    }

    /** Botão redondo com um ícone vetorial. */
    private fun roundIcon(d: String, sizeDp: Int, color: Int = Colors.TEXT, iconDp: Int = 22, onClick: () -> Unit) =
        FrameLayout(this).apply {
            layoutParams = lp(dp(sizeDp), dp(sizeDp))
            background = android.graphics.drawable.RippleDrawable(
                android.content.res.ColorStateList.valueOf(Colors.alpha(Color.WHITE, 40)), null, oval(Color.WHITE))
            isClickable = true
            setOnClickListener { onClick() }
            addView(ImageView(context).apply { setImageDrawable(IconDrawable(d, color)) },
                FrameLayout.LayoutParams(dp(iconDp), dp(iconDp), Gravity.CENTER))
        }

    private fun renderEngineBtn() {
        engineBtn.removeAllViews()
        val name = oneShotEngine ?: store.engine
        engineBtn.addView(icons.view(Engines.site(name), name, 20, Colors.PANEL2), FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER or Gravity.START).apply { marginStart = dp(4) })
        engineBtn.addView(ImageView(this).apply { setImageDrawable(IconDrawable(Icon.DROP, Colors.MUTED)) },
            FrameLayout.LayoutParams(dp(14), dp(14), Gravity.CENTER_VERTICAL or Gravity.END))
    }

    private fun buildFindBar() = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        setBackgroundColor(Colors.PANEL)
        setPadding(dp(12), dp(4), dp(4), dp(4))
        visibility = View.GONE
        findInput = EditText(context).apply {
            hint = "Localizar na página"; setSingleLine()
            setTextColor(Colors.TEXT); setHintTextColor(Colors.MUTED); background = null
            imeOptions = EditorInfo.IME_ACTION_SEARCH
            addTextChangedListener(object : TextWatcher {
                override fun afterTextChanged(s: Editable?) { find(s?.toString() ?: "", 0) }
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            })
            setOnEditorActionListener { _, _, _ -> find(null, 0); true }
        }
        addView(findInput, lp(0, WRAP, 1f))
        findCount = text("", size = 13f, color = Colors.MUTED)
        addView(findCount, lp(WRAP, WRAP).apply { marginEnd = dp(4) })
        addView(iconButton("▲", 36, 14f) { find(null, GeckoSession.FINDER_FIND_BACKWARDS) })
        addView(iconButton("▼", 36, 14f) { find(null, 0) })
        addView(roundIcon(Icon.CLOSE, 36, iconDp = 18) { closeFind() })
    }

    private fun buildPalette() = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setBackgroundColor(Colors.BG)
        visibility = View.GONE
        isClickable = true
        val top = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(10), dp(6), dp(10))
        }
        paletteInput = EditText(context).apply {
            hint = "Pesquisar, digitar endereço ou comando"
            setSingleLine()
            setTextColor(Colors.TEXT); setHintTextColor(Colors.MUTED)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            background = rounded(Colors.PANEL, dp(22).toFloat())
            setPadding(dp(18), dp(10), dp(18), dp(10))
            imeOptions = EditorInfo.IME_ACTION_GO
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_URI
            addTextChangedListener(object : TextWatcher {
                override fun afterTextChanged(s: Editable?) { renderPalette() }
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            })
            setOnEditorActionListener { _, action, ev ->
                if (action == EditorInfo.IME_ACTION_GO || ev?.keyCode == KeyEvent.KEYCODE_ENTER) {
                    submitPalette(text.toString()); true
                } else false
            }
        }
        top.addView(paletteInput, lp(0, WRAP, 1f))
        top.addView(text("Cancelar", color = Colors.ACCENT).apply {
            setPadding(dp(12), dp(10), dp(8), dp(10))
            setOnClickListener { closePalette() }
        })
        addView(top, lp(MATCH, WRAP))
        val scroll = ScrollView(context)
        paletteList = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(8), 0, dp(8), dp(16)) }
        scroll.addView(paletteList)
        addView(scroll, lp(MATCH, 0, 1f))
    }

    private fun buildGlance() = FrameLayout(this).apply {
        setBackgroundColor(Colors.alpha(Color.BLACK, 160))
        visibility = View.GONE
        isClickable = true
        setOnClickListener { closeGlance() }
        val card = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = rounded(Colors.PANEL, dp(18).toFloat())
            clipToOutline = true
            isClickable = true
        }
        val head = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(14), dp(4), dp(4), dp(4))
        }
        glanceTitle = text("Espiada", size = 14f, color = Colors.MUTED)
        head.addView(glanceTitle, lp(0, WRAP, 1f))
        head.addView(text("Abrir como aba", size = 14f, color = Colors.ACCENT).apply {
            setPadding(dp(10), dp(8), dp(10), dp(8))
            setOnClickListener { promoteGlance() }
        })
        head.addView(roundIcon(Icon.CLOSE, 38, iconDp = 18) { closeGlance() })
        card.addView(head, lp(MATCH, WRAP))
        glanceView = GeckoView(context)
        card.addView(glanceView, lp(MATCH, 0, 1f))
        addView(card, FrameLayout.LayoutParams(MATCH, MATCH).apply { setMargins(dp(10), dp(36), dp(10), dp(24)) })
    }

    // ---------- espaços e abas ----------

    private fun space(): Space = store.spaces.first { it.id == store.currentSpaceId }
    private fun spaceTabs(spaceId: String = store.currentSpaceId) = store.tabs.filter { !it.essential && it.spaceId == spaceId }
    private fun color() = space().color
    fun tabFor(session: GeckoSession): Tab? = store.tabs.firstOrNull { it.session === session }

    /** Ordem em que as abas aparecem na barra lateral: pastas primeiro, depois as soltas. */
    private fun orderedTabs(): List<Tab> {
        val list = spaceTabs()
        val out = mutableListOf<Tab>()
        store.folders.filter { it.spaceId == store.currentSpaceId }.forEach { f -> out += list.filter { it.folderId == f.id } }
        out += list.filter { t -> t.folderId == null || store.folders.none { it.id == t.folderId } }
        return out
    }

    private fun newSession(desktop: Boolean): GeckoSession {
        val settings = GeckoSessionSettings.Builder()
            .usePrivateMode(false)
            .useTrackingProtection(true)
            .userAgentMode(if (desktop) GeckoSessionSettings.USER_AGENT_MODE_DESKTOP else GeckoSessionSettings.USER_AGENT_MODE_MOBILE)
            .viewportMode(if (desktop) GeckoSessionSettings.VIEWPORT_MODE_DESKTOP else GeckoSessionSettings.VIEWPORT_MODE_MOBILE)
            .build()
        return GeckoSession(settings)
    }

    private fun ensureSession(tab: Tab): GeckoSession {
        tab.session?.let { return it }
        val s = newSession(tab.desktop)
        attach(s, tab)
        s.open(runtime)
        tab.session = s
        val state = tab.state?.let { runCatching { GeckoSession.SessionState.fromString(it) }.getOrNull() }
        if (state != null) s.restoreState(state) else s.loadUri(tab.url)
        return s
    }

    private fun selectTab(tab: Tab?) {
        val prev = current
        if (prev != null && prev !== tab) {
            captureThumb(prev)
            prev.lastUsed = System.currentTimeMillis()
            prev.session?.let { it.setActive(false); runCatching { runtime.webExtensionController.setTabActive(it, false) } }
        }
        current = tab
        store.currentTabId = tab?.id
        closeFind()
        if (tab == null) {
            geckoView.releaseSession()
            home.visibility = View.VISIBLE
            homeCube.startLoop()
        } else {
            if (!tab.essential) space().selectedTabId = tab.id
            val s = ensureSession(tab)
            if (!s.isOpen) {
                // aba aberta por um link (target=_blank): o motor ainda está abrindo a sessão
                handler.postDelayed({ if (current === tab) selectTab(tab) }, 50)
                return
            }
            if (geckoView.session !== s) { geckoView.releaseSession(); geckoView.setSession(s) }
            s.setActive(true)
            runCatching { runtime.webExtensionController.setTabActive(s, true) }
            tab.lastUsed = System.currentTimeMillis()
            home.visibility = View.GONE
            homeCube.stopLoop()
        }
        updateBar()
        invalidateSide()
        scheduleSave()
    }

    private fun createTab(url: String, select: Boolean = true, folderId: String? = null): Tab {
        val t = Tab(newId(), store.currentSpaceId, url, hostOf(url).ifBlank { url })
        t.folderId = folderId ?: current?.takeIf { !it.essential && it.spaceId == store.currentSpaceId }?.folderId
        insertAfterCurrent(t)
        if (select) selectTab(t) else invalidateSide()
        return t
    }

    private fun insertAfterCurrent(t: Tab) {
        val idx = current?.let { store.tabs.indexOf(it) } ?: -1
        if (idx >= 0 && current?.spaceId == t.spaceId) store.tabs.add(idx + 1, t) else store.tabs.add(t)
    }

    fun openUrl(url: String, newTab: Boolean) {
        val cur = current
        if (!newTab && cur != null) {
            ensureSession(cur).loadUri(url)
            cur.url = url
            updateBar()
        } else createTab(url)
    }

    private fun closeTab(tab: Tab) {
        if (!tab.essential) {
            closed.addFirst(tab)
            while (closed.size > 25) closed.removeLast()
        }
        tab.session?.let { if (geckoView.session === it) geckoView.releaseSession(); it.close() }
        tab.session = null
        thumbs.remove(tab.id)
        File(thumbDir, tab.id + ".jpg").delete()
        store.essentials.filter { it.tabId == tab.id }.forEach { it.tabId = null }
        if (tab !== current) { store.tabs.remove(tab); invalidateSide(); updateBar(); scheduleSave(); return }
        val list = orderedTabs()
        val i = list.indexOf(tab)
        store.tabs.remove(tab)
        val next = store.tabs.firstOrNull { it.id == tab.parentId && !it.essential && it.spaceId == store.currentSpaceId }
            ?: list.getOrNull(i + 1) ?: list.getOrNull(i - 1)?.takeIf { it !== tab }
            ?: spaceTabs().lastOrNull()
        current = null
        selectTab(next)
    }

    private fun reopenClosed() {
        val t = closed.removeFirstOrNull() ?: return toast("Nenhuma aba fechada recentemente")
        t.session = null
        if (store.spaces.none { it.id == t.spaceId }) t.spaceId = store.currentSpaceId
        if (t.spaceId != store.currentSpaceId) { store.currentSpaceId = t.spaceId }
        store.tabs.add(t)
        selectTab(t)
    }

    private fun stepTab(dir: Int) {
        val list = orderedTabs()
        if (list.isEmpty()) return
        val i = list.indexOf(current)
        val next = list[((if (i < 0) 0 else i + dir) + list.size) % list.size]
        if (next !== current) selectTab(next)
    }

    private fun sleep(tab: Tab) {
        val s = tab.session ?: return
        if (geckoView.session === s) geckoView.releaseSession()
        s.close()
        tab.session = null
        invalidateSide()
    }

    /** Repouso: abas paradas há muito tempo saem da memória (menos a atual e as que tocam som). */
    private val sleepTick = object : Runnable {
        override fun run() {
            val limit = store.sleepMinutes * 60_000L
            if (limit > 0) {
                val now = System.currentTimeMillis()
                store.tabs.filter { it !== current && !it.asleep && !it.playing && now - it.lastUsed > limit }.forEach { sleep(it) }
            }
            handler.postDelayed(this, 60_000)
        }
    }

    private fun switchSpace(id: String) {
        if (store.spaces.none { it.id == id }) return
        store.currentSpaceId = id
        val sp = space()
        val list = spaceTabs()
        current?.let { if (!it.essential) it.session?.setActive(false) }
        current = null
        selectTab(list.firstOrNull { it.id == sp.selectedTabId } ?: list.lastOrNull())
        renderSide()
        sideCube?.burst(2)
        if (tabsScreen.visibility == View.VISIBLE) renderTabsScreen()
        tabsCube?.burst(2)
    }

    // ---------- miniaturas das abas ----------

    private fun captureThumb(tab: Tab) {
        val s = tab.session ?: return
        if (geckoView.session !== s || home.visibility == View.VISIBLE || geckoView.width == 0) return
        runCatching {
            geckoView.capturePixels().accept({ bmp ->
                if (bmp == null || bmp.width == 0) return@accept
                val w = 300
                val h = (bmp.height * w / bmp.width).coerceAtMost(w * 2)
                val small = Bitmap.createScaledBitmap(bmp, w, (bmp.height * w / bmp.width), true)
                val cropped = if (small.height > h) Bitmap.createBitmap(small, 0, 0, w, h) else small
                thumbs[tab.id] = cropped
                Thread { runCatching { File(thumbDir, tab.id + ".jpg").outputStream().use { cropped.compress(Bitmap.CompressFormat.JPEG, 70, it) } } }.start()
                if (tabsScreen.visibility == View.VISIBLE) renderTabsScreen()
            }, { _ -> })
        }
    }

    private fun thumbOf(tab: Tab): Bitmap? = thumbs[tab.id] ?: File(thumbDir, tab.id + ".jpg").takeIf { it.exists() }
        ?.let { runCatching { BitmapFactory.decodeFile(it.path) }.getOrNull() }?.also { thumbs[tab.id] = it }

    // ---------- delegados do motor ----------

    private fun attach(s: GeckoSession, tab: Tab) {
        s.navigationDelegate = object : NavigationDelegate {
            override fun onLocationChange(
                session: GeckoSession, url: String?,
                perms: MutableList<PermissionDelegate.ContentPermission>, hasUserGesture: Boolean
            ) {
                if (url == null) return
                if (url != tab.url) tab.blocked = 0
                tab.url = url
                if (tab === current) updateBar()
                invalidateSide(); scheduleSave()
            }
            override fun onCanGoBack(session: GeckoSession, canGoBack: Boolean) { tab.canGoBack = canGoBack }
            override fun onCanGoForward(session: GeckoSession, canGoForward: Boolean) { tab.canGoForward = canGoForward }
            override fun onLoadRequest(session: GeckoSession, request: NavigationDelegate.LoadRequest): GeckoResult<AllowOrDeny>? =
                handleLoad(request.uri)
            override fun onNewSession(session: GeckoSession, uri: String): GeckoResult<GeckoSession> = openChild(tab, uri)
        }
        s.progressDelegate = object : ProgressDelegate {
            override fun onPageStart(session: GeckoSession, url: String) { tab.progress = 5; if (tab === current) updateProgress() }
            override fun onProgressChange(session: GeckoSession, progress: Int) { tab.progress = progress; if (tab === current) updateProgress() }
            override fun onPageStop(session: GeckoSession, success: Boolean) {
                tab.progress = 100
                if (tab === current) { updateProgress(); handler.postDelayed({ if (tab === current) captureThumb(tab) }, 600) }
                if (success) addHistory(tab.url, tab.title)
            }
            override fun onSecurityChange(session: GeckoSession, securityInfo: ProgressDelegate.SecurityInformation) {
                tab.secure = securityInfo.isSecure
                if (tab === current) updateBar()
            }
            override fun onSessionStateChange(session: GeckoSession, sessionState: GeckoSession.SessionState) {
                tab.state = sessionState.toString(); scheduleSave()
            }
        }
        s.contentDelegate = object : ContentDelegate {
            override fun onTitleChange(session: GeckoSession, title: String?) {
                tab.title = title ?: ""
                store.history.lastOrNull()?.takeIf { it.url == tab.url }?.title = tab.title
                if (tab === current) updateBar()
                invalidateSide(); scheduleSave()
            }
            override fun onContextMenu(session: GeckoSession, screenX: Int, screenY: Int, element: ContentDelegate.ContextElement) {
                contextMenu(element)
            }
            override fun onFullScreen(session: GeckoSession, fullScreen: Boolean) { setFullscreen(fullScreen) }
            override fun onExternalResponse(session: GeckoSession, response: WebResponse) {
                val type = response.headers.entries.firstOrNull { it.key.equals("content-type", true) }?.value ?: ""
                if (type.contains("x-xpinstall") || response.uri.substringBefore('?').endsWith(".xpi")) installExtension(response.uri)
                else download(response)
            }
            override fun onCloseRequest(session: GeckoSession) { closeTab(tab) }
            override fun onCrash(session: GeckoSession) { crashed(tab) }
            override fun onKill(session: GeckoSession) { crashed(tab) }
        }
        s.mediaSessionDelegate = object : MediaSession.Delegate {
            override fun onPlay(session: GeckoSession, mediaSession: MediaSession) { tab.playing = true; invalidateSide() }
            override fun onPause(session: GeckoSession, mediaSession: MediaSession) { tab.playing = false; invalidateSide() }
            override fun onStop(session: GeckoSession, mediaSession: MediaSession) { tab.playing = false; invalidateSide() }
        }
        s.contentBlockingDelegate = object : ContentBlocking.Delegate {
            override fun onContentBlocked(session: GeckoSession, event: ContentBlocking.BlockEvent) { tab.blocked++ }
        }
        s.promptDelegate = prompts
        s.permissionDelegate = permissions
    }

    private fun crashed(tab: Tab) {
        tab.session?.let { if (geckoView.session === it) geckoView.releaseSession(); runCatching { it.close() } }
        tab.session = null
        if (tab === current) {
            toast("A página parou de responder e foi recarregada")
            current = null
            selectTab(tab)
        }
    }

    private fun openChild(parent: Tab, uri: String): GeckoResult<GeckoSession> {
        val t = Tab(newId(), store.currentSpaceId, uri, hostOf(uri))
        t.parentId = parent.id
        t.folderId = parent.folderId.takeIf { parent.spaceId == store.currentSpaceId }
        val s = newSession(false)
        attach(s, t)
        t.session = s
        insertAfterCurrent(t)
        handler.post { selectTab(t) }
        return GeckoResult.fromValue(s)
    }

    /** Links para apps (tel:, mailto:, intent:, whatsapp: ...) saem do navegador; .xpi instala a extensão. */
    private fun handleLoad(uri: String): GeckoResult<AllowOrDeny>? {
        if (sync.isRedirect(uri)) { finishLogin(uri); return GeckoResult.fromValue(AllowOrDeny.DENY) }
        val parsed = Uri.parse(uri)
        val scheme = parsed.scheme?.lowercase() ?: return null
        if ((scheme == "https" || scheme == "http") && (parsed.path ?: "").endsWith(".xpi")) {
            installExtension(uri)
            return GeckoResult.fromValue(AllowOrDeny.DENY)
        }
        if (scheme in setOf("http", "https", "about", "data", "blob", "file", "resource", "chrome", "moz-extension", "javascript", "view-source")) return null
        try {
            val intent = if (scheme == "intent") Intent.parseUri(uri, Intent.URI_INTENT_SCHEME)
                         else Intent(Intent.ACTION_VIEW, Uri.parse(uri))
            intent.addCategory(Intent.CATEGORY_BROWSABLE)
            intent.component = null
            intent.selector = null
            try {
                startActivity(intent)
            } catch (e: Exception) {
                val fallback = intent.getStringExtra("browser_fallback_url")
                if (fallback != null) current?.session?.loadUri(fallback)
                else toast("Nenhum app abre este link")
            }
        } catch (e: Exception) {
            toast("Link inválido")
        }
        return GeckoResult.fromValue(AllowOrDeny.DENY)
    }

    private val permissions = object : PermissionDelegate {
        override fun onAndroidPermissionsRequest(session: GeckoSession, permissions: Array<out String>?, callback: PermissionDelegate.Callback) {
            val missing = permissions?.filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED } ?: emptyList()
            if (missing.isEmpty()) { callback.grant(); return }
            permCallback?.reject()
            permCallback = callback
            permLauncher.launch(missing.toTypedArray())
        }

        override fun onContentPermissionRequest(session: GeckoSession, perm: PermissionDelegate.ContentPermission): GeckoResult<Int> {
            val what = when (perm.permission) {
                PermissionDelegate.PERMISSION_AUTOPLAY_INAUDIBLE, PermissionDelegate.PERMISSION_AUTOPLAY_AUDIBLE ->
                    return GeckoResult.fromValue(PermissionDelegate.ContentPermission.VALUE_ALLOW)
                PermissionDelegate.PERMISSION_GEOLOCATION -> "saber a sua localização"
                PermissionDelegate.PERMISSION_DESKTOP_NOTIFICATION -> "mostrar notificações"
                PermissionDelegate.PERMISSION_PERSISTENT_STORAGE -> "guardar dados no aparelho"
                PermissionDelegate.PERMISSION_MEDIA_KEY_SYSTEM_ACCESS -> "tocar vídeos protegidos (DRM)"
                PermissionDelegate.PERMISSION_XR -> "usar realidade virtual"
                else -> "acessar um recurso do aparelho"
            }
            val r = GeckoResult<Int>()
            var done = false
            fun answer(v: Int) { if (!done) { done = true; r.complete(v) } }
            AlertDialog.Builder(this@MainActivity, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle(hostOf(perm.uri))
                .setMessage("Este site quer $what.")
                .setPositiveButton("Permitir") { _, _ -> answer(PermissionDelegate.ContentPermission.VALUE_ALLOW) }
                .setNegativeButton("Bloquear") { _, _ -> answer(PermissionDelegate.ContentPermission.VALUE_DENY) }
                .setOnDismissListener { answer(PermissionDelegate.ContentPermission.VALUE_PROMPT) }
                .show()
            return r
        }

        override fun onMediaPermissionRequest(
            session: GeckoSession, uri: String,
            video: Array<out PermissionDelegate.MediaSource>?, audio: Array<out PermissionDelegate.MediaSource>?,
            callback: PermissionDelegate.MediaCallback
        ) {
            val v: PermissionDelegate.MediaSource? = video?.firstOrNull()
            val a: PermissionDelegate.MediaSource? = audio?.firstOrNull()
            val what = listOfNotNull(v?.let { "câmera" }, a?.let { "microfone" }).joinToString(" e ")
            var done = false
            AlertDialog.Builder(this@MainActivity, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle(hostOf(uri))
                .setMessage("Este site quer usar a $what.")
                .setPositiveButton("Permitir") { _, _ -> if (!done) { done = true; callback.grant(v, a) } }
                .setNegativeButton("Bloquear") { _, _ -> if (!done) { done = true; callback.reject() } }
                .setOnDismissListener { if (!done) { done = true; callback.reject() } }
                .show()
        }
    }

    private fun download(response: WebResponse) {
        Downloads.save(this, response) { entry ->
            if (entry != null) { store.downloads.add(0, entry); store.saveDownloads() }
        }
    }

    // ---------- extensões ----------

    private fun setupExtensions() {
        runtime.webExtensionController.promptDelegate = object : WebExtensionController.PromptDelegate {
            override fun onInstallPromptRequest(
                extension: WebExtension, permissions: Array<out String>, origins: Array<out String>, dataCollection: Array<out String>
            ): GeckoResult<WebExtension.PermissionPromptResponse> {
                val r = GeckoResult<WebExtension.PermissionPromptResponse>()
                var done = false
                fun answer(ok: Boolean) { if (!done) { done = true; r.complete(WebExtension.PermissionPromptResponse(ok, false, false)) } }
                val what = (permissions.map { permissionLabel(it) } + origins.take(3).map { "Acessar $it" }).distinct()
                AlertDialog.Builder(this@MainActivity, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                    .setTitle("Adicionar ${extension.metaData.name ?: "extensão"}?")
                    .setMessage(if (what.isEmpty()) "Esta extensão não pede permissões especiais." else "Ela vai poder:\n• " + what.joinToString("\n• "))
                    .setPositiveButton("Adicionar") { _, _ -> answer(true) }
                    .setNegativeButton("Cancelar") { _, _ -> answer(false) }
                    .setOnDismissListener { answer(false) }
                    .show()
                return r
            }
        }
    }

    private fun permissionLabel(p: String) = when (p) {
        "tabs" -> "Ver as suas abas"
        "storage", "unlimitedStorage" -> "Guardar dados no aparelho"
        "webRequest", "webRequestBlocking" -> "Ver e bloquear o que as páginas carregam"
        "cookies" -> "Ler e mudar cookies"
        "history" -> "Ver o histórico"
        "bookmarks" -> "Ver os favoritos"
        "downloads" -> "Baixar arquivos"
        "notifications" -> "Mostrar notificações"
        "privacy" -> "Mudar ajustes de privacidade"
        "<all_urls>" -> "Acessar os dados de todos os sites"
        else -> p
    }

    private fun installExtension(url: String) {
        toast("Instalando a extensão…")
        runtime.webExtensionController.install(url).accept({ ext ->
            toast("${ext?.metaData?.name ?: "Extensão"} adicionada")
        }, { e ->
            val msg = e?.message ?: ""
            if (!msg.contains("USER_CANCELED", true) && !msg.contains("canceled", true)) toast("Não foi possível instalar a extensão")
        })
    }

    private fun showExtensions() {
        runtime.webExtensionController.list().accept({ all ->
            val list = (all ?: emptyList()).filter { !it.isBuiltIn }
            val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(16), dp(8), dp(16), dp(8)) }
            if (list.isEmpty()) box.addView(text("Nenhuma extensão ainda. Toque em Procurar extensões e depois em \"Adicionar ao Firefox\" na página da extensão.",
                size = 14f, color = Colors.MUTED, lines = 0).apply { setPadding(dp(4), dp(8), dp(4), dp(8)) })
            var dialog: AlertDialog? = null
            list.forEach { ext ->
                val row = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                    setPadding(dp(4), dp(10), 0, dp(10))
                }
                val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
                col.addView(text(ext.metaData.name ?: ext.id, size = 16f))
                col.addView(text("versão ${ext.metaData.version}" + if (ext.metaData.optionsPageUrl != null) " · toque para os ajustes" else "", size = 12f, color = Colors.MUTED))
                row.addView(col, lp(0, WRAP, 1f))
                row.addView(Switch(this).apply {
                    isChecked = ext.metaData.enabled
                    setOnCheckedChangeListener { _, on ->
                        val c = runtime.webExtensionController
                        (if (on) c.enable(ext, WebExtensionController.EnableSource.USER) else c.disable(ext, WebExtensionController.EnableSource.USER))
                            .accept({ toast(if (on) "Extensão ligada" else "Extensão desligada") }, { _ -> })
                    }
                })
                row.addView(roundIcon(Icon.CLOSE, 40, Colors.MUTED, 18) {
                    AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                        .setTitle("Remover ${ext.metaData.name}?")
                        .setPositiveButton("Remover") { _, _ ->
                            runtime.webExtensionController.uninstall(ext).accept({ toast("Extensão removida"); dialog?.dismiss() }, { _ -> })
                        }.setNegativeButton("Cancelar", null).show()
                })
                ext.metaData.optionsPageUrl?.let { opt -> row.setOnClickListener { dialog?.dismiss(); createTab(opt) } }
                box.addView(row)
            }
            dialog = AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Extensões")
                .setView(ScrollView(this).apply { addView(box) })
                .setPositiveButton("Procurar extensões") { _, _ -> createTab(ADDONS_URL) }
                .setNegativeButton("Fechar", null)
                .show()
        }, { _ -> toast("Não foi possível ler as extensões") })
    }

    // ---------- barra de endereço ----------

    private fun updateBar() {
        val c = color()
        val t = current
        tabsBtn.text = spaceTabs().size.toString()
        tabsBtn.background = rounded(Colors.alpha(c, 50), dp(10).toFloat(), c, dp(2))
        val barBg = ColorUtils.blendARGB(Colors.BG, c, 0.08f)
        bar.setBackgroundColor(barBg)
        strip.setBackgroundColor(barBg)
        progress.progressTintList = android.content.res.ColorStateList.valueOf(c)
        homeTitle.text = space().name
        if (t == null) {
            urlText.text = "Pesquisar ou digitar endereço"; urlText.setTextColor(Colors.MUTED); lockIcon.visibility = View.GONE
        } else {
            val host = hostOf(t.url)
            urlText.text = if (host.isNotBlank()) host else t.url
            urlText.setTextColor(Colors.TEXT)
            lockIcon.visibility = if (t.url.startsWith("https") && t.secure) View.VISIBLE else View.GONE
        }
        updateProgress()
        renderStrip()
    }

    private fun updateProgress() {
        val p = current?.progress ?: 100
        progress.progress = p
        progress.visibility = if (p in 1..99) View.VISIBLE else View.INVISIBLE
    }

    private fun setFullscreen(on: Boolean) {
        fullscreen = on
        val ctl = WindowInsetsControllerCompat(window, drawer)
        if (on) {
            ctl.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            ctl.hide(WindowInsetsCompat.Type.systemBars())
            chrome.visibility = View.GONE
            drawer.setDrawerLockMode(DrawerLayout.LOCK_MODE_LOCKED_CLOSED)
        } else {
            ctl.show(WindowInsetsCompat.Type.systemBars())
            chrome.visibility = View.VISIBLE; updateProgress()
            drawer.setDrawerLockMode(DrawerLayout.LOCK_MODE_UNLOCKED)
        }
        ViewCompat.requestApplyInsets(drawer)
    }

    private fun handleBack() {
        when {
            splash != null -> hideSplash()
            palette.visibility == View.VISIBLE -> closePalette()
            glance.visibility == View.VISIBLE -> closeGlance()
            tabsScreen.visibility == View.VISIBLE -> closeTabsScreen()
            drawer.isDrawerOpen(side) -> drawer.closeDrawer(side)
            findBar.visibility == View.VISIBLE -> closeFind()
            fullscreen -> current?.session?.exitFullScreen()
            current?.canGoBack == true -> current?.session?.goBack()
            current?.parentId != null && store.tabs.any { it.id == current?.parentId } -> current?.let { closeTab(it) }
            else -> moveTaskToBack(true)
        }
    }

    // ---------- abas na horizontal (fileira junto da barra) ----------

    private fun renderStrip() {
        if (!::stripRow.isInitialized || !store.tabsHorizontal) return
        stripRow.removeAllViews()
        val sp = space()
        val c = sp.color
        // cubo do espaço: abre a lista de espaços
        stripRow.addView(LizCubeView(this).apply {
            colors = LizLogos.shades(c)
            contentDescription = "Espaço ${sp.name}"
            setOnClickListener { burst(1); openTabsScreen("spaces") }
        }, lp(dp(22), dp(22)).apply { setMargins(dp(4), 0, dp(8), 0) })
        store.essentials.forEach { e ->
            val tab = store.tabs.firstOrNull { it.id == e.tabId }
            val sel = tab != null && tab === current
            stripRow.addView(FrameLayout(this).apply {
                background = rounded(if (sel) Colors.alpha(c, 70) else Colors.PANEL, dp(10).toFloat(), if (sel) c else null, dp(2))
                addView(icons.view(e.url, e.title, 18, c), FrameLayout.LayoutParams(dp(18), dp(18), Gravity.CENTER))
                setOnClickListener { openEssential(e) }
                setOnLongClickListener { essentialMenu(e); true }
            }, lp(dp(34), dp(32)).apply { marginEnd = dp(4) })
        }
        var selView: View? = null
        orderedTabs().forEach { t ->
            val sel = t === current
            val chip = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(8), 0, if (sel) dp(2) else dp(10), 0)
                background = rounded(if (sel) Colors.alpha(c, 70) else Colors.PANEL, dp(10).toFloat(), if (sel) c else null, dp(2))
                alpha = if (t.asleep && !sel) 0.7f else 1f
                addView(icons.view(t.url, t.label, 16, c), lp(dp(16), dp(16)).apply { marginEnd = dp(6) })
                addView(text(t.label, size = 13f).apply { maxWidth = dp(120) })
                if (sel) addView(roundIcon(Icon.CLOSE, 26, Colors.MUTED, 14) { closeTab(t) })
                setOnClickListener { selectTab(t) }
                setOnLongClickListener { tabMenu(t); true }
            }
            stripRow.addView(chip, lp(WRAP, dp(32)).apply { marginEnd = dp(4) })
            if (sel) selView = chip
        }
        stripRow.addView(roundIcon(Icon.ADD, 32, Colors.TEXT, 18) { openPalette(newTab = true) }.apply { contentDescription = "Nova aba" })
        selView?.let { v -> strip.post { strip.smoothScrollTo((v.left - dp(60)).coerceAtLeast(0), 0) } }
    }

    // ---------- menu ⋮ (no estilo do IronFox) ----------

    private fun sheet(): Pair<Dialog, LinearLayout> {
        val d = Dialog(this)
        d.requestWindowFeature(android.view.Window.FEATURE_NO_TITLE)
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = GradientDrawableTop(Colors.PANEL, dp(28).toFloat())
            setPadding(dp(14), dp(10), dp(14), dp(18))
        }
        box.addView(View(this).apply { background = rounded(Colors.alpha(Colors.MUTED, 120), dp(3).toFloat()) },
            lp(dp(36), dp(4)).apply { gravity = Gravity.CENTER_HORIZONTAL; bottomMargin = dp(14) })
        val scroll = ScrollView(this).apply { addView(box) }
        d.setContentView(scroll)
        d.window?.apply {
            setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
            setGravity(Gravity.BOTTOM)
            setLayout(MATCH, WRAP)
            setDimAmount(0.45f)
            attributes = attributes.apply { windowAnimations = android.R.style.Animation_InputMethod }
        }
        // a folha fica acima da barra de navegação do sistema
        ViewCompat.setOnApplyWindowInsetsListener(scroll) { v, insets ->
            val nav = insets.getInsets(WindowInsetsCompat.Type.navigationBars())
            box.setPadding(dp(14), dp(10), dp(14), dp(18) + nav.bottom)
            insets
        }
        return d to box
    }

    private fun GradientDrawableTop(color: Int, r: Float) = android.graphics.drawable.GradientDrawable().apply {
        setColor(color); cornerRadii = floatArrayOf(r, r, r, r, 0f, 0f, 0f, 0f)
    }

    private fun card(d: Dialog, icon: String, label: String, sub: String? = null, tint: Int = Colors.TEXT, act: () -> Unit) =
        LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(18), dp(14), dp(18), dp(14))
            background = android.graphics.drawable.RippleDrawable(
                android.content.res.ColorStateList.valueOf(Colors.alpha(Color.WHITE, 30)),
                rounded(Colors.PANEL2, dp(22).toFloat()), null)
            addView(iconView(icon, 22, tint), lp(dp(22), dp(22)).apply { marginEnd = dp(16) })
            val col = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
            col.addView(text(label, size = 16f, color = tint))
            if (sub != null) col.addView(text(sub, size = 12f, color = Colors.MUTED))
            addView(col, lp(0, WRAP, 1f))
            setOnClickListener { d.dismiss(); act() }
        }

    private fun squareCard(d: Dialog, icon: String, label: String, act: () -> Unit) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER
        setPadding(dp(6), dp(16), dp(6), dp(14))
        background = android.graphics.drawable.RippleDrawable(
            android.content.res.ColorStateList.valueOf(Colors.alpha(Color.WHITE, 30)),
            rounded(Colors.PANEL2, dp(22).toFloat()), null)
        addView(iconView(icon, 24), lp(dp(24), dp(24)))
        addView(text(label, size = 13f).apply { gravity = Gravity.CENTER }, lp(WRAP, WRAP).apply { topMargin = dp(8) })
        setOnClickListener { d.dismiss(); act() }
    }

    private fun showMenu() {
        val t = current
        val (d, box) = sheet()
        val c = color()

        // voltar, avançar, recarregar, compartilhar, favorito, Essenciais
        val nav = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER }
        fun navBtn(icon: String, desc: String, enabled: Boolean, tint: Int = Colors.TEXT, act: () -> Unit) =
            roundIcon(icon, 48, tint, 24) { d.dismiss(); act() }.apply {
                contentDescription = desc
                alpha = if (enabled) 1f else 0.35f; isEnabled = enabled
                layoutParams = lp(0, dp(52), 1f)
            }
        val loading = (t?.progress ?: 100) in 1..99
        val marked = t != null && store.bookmarked(t.url)
        nav.addView(navBtn(Icon.BACK, "Voltar", t?.canGoBack == true) { t?.session?.goBack() })
        nav.addView(navBtn(Icon.FORWARD, "Avançar", t?.canGoForward == true) { t?.session?.goForward() })
        nav.addView(navBtn(if (loading) Icon.CLOSE else Icon.RELOAD, if (loading) "Parar" else "Recarregar", t != null) {
            if (loading) t?.session?.stop() else t?.session?.reload()
        })
        nav.addView(navBtn(Icon.SHARE, "Compartilhar", t != null) { t?.let { share(it.url, it.label) } })
        nav.addView(navBtn(if (marked) Icon.STAR else Icon.STAR_OUTLINE, if (marked) "Tirar dos favoritos" else "Adicionar aos favoritos",
            t != null && t.url.startsWith("http"), if (marked) c else Colors.TEXT) { t?.let { toggleBookmark(it) } })
        nav.addView(navBtn(Icon.PIN, "Fixar nos Essenciais", t != null && !t.essential) { t?.let { pinEssential(it) } })
        box.addView(nav, lp(MATCH, WRAP).apply { bottomMargin = dp(10) })

        box.addView(card(d, Icon.EXTENSION, "Extensões", "Adicionar, ligar e desligar") { showExtensions() }, lp(MATCH, WRAP).apply { bottomMargin = dp(8) })

        val three = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        three.addView(squareCard(d, Icon.HISTORY, "Histórico") { showHistory() }, lp(0, WRAP, 1f).apply { marginEnd = dp(8) })
        three.addView(squareCard(d, Icon.STAR_OUTLINE, "Favoritos") { showBookmarks() }, lp(0, WRAP, 1f).apply { marginEnd = dp(8) })
        three.addView(squareCard(d, Icon.DOWNLOAD, "Downloads") { showDownloads() }, lp(0, WRAP, 1f))
        box.addView(three, lp(MATCH, WRAP).apply { bottomMargin = dp(8) })

        if (t != null) {
            box.addView(card(d, Icon.SEARCH, "Localizar na página") { openFind() }, lp(MATCH, WRAP).apply { bottomMargin = dp(8) })
            box.addView(card(d, Icon.DESKTOP, "Site para computador", if (t.desktop) "Ligado nesta aba" else null) { toggleDesktop(t) },
                lp(MATCH, WRAP).apply { bottomMargin = dp(8) })
        }
        box.addView(card(d, Icon.MORE, "Mais opções", "Espiar, copiar endereço, reabrir aba fechada") { moreOptions() },
            lp(MATCH, WRAP).apply { bottomMargin = dp(8) })
        box.addView(card(d, Icon.SETTINGS, "Configurações") { showSettings() }, lp(MATCH, WRAP).apply { bottomMargin = dp(8) })
        box.addView(card(d, Icon.EXIT, "Sair do Liz", tint = 0xFFF87171.toInt()) { quit() }, lp(MATCH, WRAP))
        d.show()
    }

    private fun moreOptions() {
        val t = current
        val items = mutableListOf<Pair<String, Action>>()
        items += "Nova aba" to { openPalette(newTab = true) }
        items += "Espiar endereço…" to { askText("Espiar", "Endereço para abrir na espiada", "") { s -> openGlance(toUrl(s) ?: searchUrl(s)) } }
        if (t != null) {
            items += "Copiar endereço" to { copy(t.url, "Endereço copiado") }
            items += "Copiar como Markdown" to { copy("[${t.label}](${t.url})", "Copiado como Markdown") }
            items += "Fechar aba" to { closeTab(t) }
        }
        items += "Reabrir aba fechada" to { reopenClosed() }
        items += "Abas fechadas recentemente" to { showClosed() }
        listDialog("Mais opções", items)
    }

    /** Salva tudo e fecha o app (a tarefa sai da lista de recentes). */
    private fun quit() {
        current?.let { captureThumb(it) }
        saveNow()
        applyAppIcon()
        finishAndRemoveTask()
    }

    private fun toggleDesktop(t: Tab) {
        t.desktop = !t.desktop
        val s = ensureSession(t)
        s.settings.userAgentMode = if (t.desktop) GeckoSessionSettings.USER_AGENT_MODE_DESKTOP else GeckoSessionSettings.USER_AGENT_MODE_MOBILE
        s.settings.viewportMode = if (t.desktop) GeckoSessionSettings.VIEWPORT_MODE_DESKTOP else GeckoSessionSettings.VIEWPORT_MODE_MOBILE
        s.reload()
        scheduleSave()
    }

    // ---------- favoritos ----------

    private fun toggleBookmark(t: Tab) {
        val b = store.bookmarks.firstOrNull { it.url == t.url }
        if (b != null) { store.bookmarks.remove(b); toast("Tirada dos favoritos") }
        else { store.bookmarks.add(0, Bookmark(t.url, t.label, System.currentTimeMillis())); toast("Adicionada aos favoritos") }
        store.saveBookmarks()
    }

    private fun showBookmarks() {
        if (store.bookmarks.isEmpty()) return toast("Nenhum favorito ainda: toque na estrela do menu ⋮ numa página")
        openPalette(newTab = true, filter = "bookmarks")
    }

    private fun bookmarkMenu(b: Bookmark) {
        listDialog(b.title.ifBlank { hostOf(b.url) }, listOf(
            "Abrir em nova aba" to { createTab(b.url) },
            "Renomear" to { askText("Renomear favorito", "Nome", b.title) { s -> b.title = s.ifBlank { b.title }; store.saveBookmarks(); renderPalette() } },
            "Copiar endereço" to { copy(b.url, "Endereço copiado") },
            "Remover dos favoritos" to { store.bookmarks.remove(b); store.saveBookmarks(); renderPalette() },
        ))
    }

    // ---------- localizar ----------

    private fun openFind() {
        findBar.visibility = View.VISIBLE
        findInput.setText("")
        findInput.requestFocus()
        showKeyboard(findInput)
    }

    private fun closeFind() {
        if (findBar.visibility != View.VISIBLE) return
        findBar.visibility = View.GONE
        current?.session?.finder?.clear()
        hideKeyboard(findInput)
    }

    private fun find(q: String?, flags: Int) {
        val s = current?.session ?: return
        if (q != null && q.isEmpty()) { s.finder.clear(); findCount.text = ""; return }
        s.finder.find(q, flags).accept { r -> if (r != null) findCount.text = if (r.total > 0) "${r.current}/${r.total}" else "0" }
    }

    // ---------- buscador da vez ----------

    private fun showEngineMenu() {
        val d = Dialog(this)
        d.requestWindowFeature(android.view.Window.FEATURE_NO_TITLE)
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = rounded(Colors.PANEL, dp(20).toFloat())
            setPadding(dp(6), dp(12), dp(6), dp(10))
        }
        box.addView(text("Desta vez, pesquisar em:", size = 13f, color = Colors.MUTED).apply { setPadding(dp(14), 0, dp(14), dp(6)) })
        fun row(icon: View, label: String, act: () -> Unit) = box.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(14), dp(11), dp(14), dp(11))
            addView(icon, lp(dp(22), dp(22)).apply { marginEnd = dp(14) })
            addView(text(label, size = 15f), lp(0, WRAP, 1f))
            setOnClickListener { d.dismiss(); act() }
        })
        Engines.list.forEach { (name, _, site) ->
            row(icons.view(site, name, 22, Colors.PANEL2), if (name == store.engine) "$name (padrão)" else name) {
                oneShotEngine = name.takeIf { it != store.engine }
                renderEngineBtn()
                openPalette(newTab = current == null)
            }
        }
        box.addView(View(this).apply { setBackgroundColor(Colors.PANEL2) }, lp(MATCH, 1).apply { setMargins(dp(14), dp(6), dp(14), dp(6)) })
        row(iconView(Icon.STAR_OUTLINE, 22, Colors.MUTED), "Favoritos") { openPalette(newTab = true, filter = "bookmarks") }
        row(iconView(Icon.TABS, 22, Colors.MUTED), "Abas") { openPalette(newTab = true, filter = "tabs") }
        row(iconView(Icon.HISTORY, 22, Colors.MUTED), "Histórico") { openPalette(newTab = true, filter = "history") }
        row(iconView(Icon.SETTINGS, 22, Colors.MUTED), "Config. de pesquisa") { chooseDefaultEngine() }
        d.setContentView(ScrollView(this).apply { addView(box) })
        d.window?.apply {
            setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
            setGravity((if (store.barTop) Gravity.TOP else Gravity.BOTTOM) or Gravity.START)
            setLayout(dp(290), WRAP)
            attributes = attributes.apply { x = dp(30); y = dp(64) }
        }
        d.show()
    }

    private fun chooseDefaultEngine() {
        val names = Engines.names
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Buscador padrão")
            .setSingleChoiceItems(names.toTypedArray(), names.indexOf(store.engine).coerceAtLeast(0)) { dd, i ->
                store.engine = names[i]; oneShotEngine = null; renderEngineBtn(); scheduleSave(); dd.dismiss()
            }.show()
    }

    // ---------- caixa de pesquisa (paleta) ----------

    private fun openPalette(newTab: Boolean, filter: String? = null) {
        drawer.closeDrawer(side)
        closeTabsScreen()
        paletteNewTab = newTab
        paletteFilter = filter
        palette.visibility = View.VISIBLE
        paletteInput.hint = when (filter) {
            "bookmarks" -> "Pesquisar nos favoritos"
            "tabs" -> "Pesquisar nas abas"
            "history" -> "Pesquisar no histórico"
            else -> oneShotEngine?.let { "Pesquisar no $it" } ?: "Pesquisar, digitar endereço ou comando"
        }
        paletteInput.setText(if (!newTab && filter == null) current?.url ?: "" else "")
        paletteInput.selectAll()
        paletteInput.requestFocus()
        showKeyboard(paletteInput)
        renderPalette()
    }

    private fun closePalette() {
        if (palette.visibility != View.VISIBLE) return
        hideKeyboard(paletteInput)
        palette.visibility = View.GONE
        paletteFilter = null
        if (oneShotEngine != null) { oneShotEngine = null; renderEngineBtn() }
    }

    private fun searchUrl(q: String) = Engines.url(oneShotEngine ?: store.engine).replace("%s", Uri.encode(q))

    private fun submitPalette(input: String) {
        val s = input.trim()
        if (s.isEmpty()) return
        val url = toUrl(s) ?: searchUrl(s)
        closePalette()
        openUrl(url, paletteNewTab)
    }

    private fun commands(): List<Pair<String, Action>> {
        val t = current
        val list = mutableListOf<Pair<String, Action>>(
            "Nova aba" to { openPalette(newTab = true) },
            "Novo espaço" to { newSpace() },
            "Nova pasta" to { newFolder(null) },
            "Abas" to { openTabsScreen() },
            "Favoritos" to { showBookmarks() },
            "Histórico" to { showHistory() },
            "Downloads" to { showDownloads() },
            "Extensões" to { showExtensions() },
            "Configurações" to { showSettings() },
            "Aparência" to { showAppearance() },
            "Reabrir aba fechada" to { reopenClosed() },
            "Editar espaço" to { editSpace(space()) },
            "Sair do Liz" to { quit() },
        )
        if (t != null) {
            list += "Fechar aba" to { closeTab(t) }
            list += "Copiar endereço" to { copy(t.url, "Endereço copiado") }
            list += "Copiar como Markdown" to { copy("[${t.label}](${t.url})", "Copiado como Markdown") }
            list += "Localizar na página" to { openFind() }
            list += "Site para computador" to { toggleDesktop(t) }
            list += "Recarregar" to { t.session?.reload() }
            if (t.url.startsWith("http")) list += (if (store.bookmarked(t.url)) "Tirar dos favoritos" else "Adicionar aos favoritos") to { toggleBookmark(t) }
            if (!t.essential) list += "Fixar nos Essenciais" to { pinEssential(t) }
        }
        store.spaces.forEach { sp -> list += "Ir para o espaço ${sp.name}" to { switchSpace(sp.id) } }
        return list
    }

    private fun renderPalette() {
        paletteList.removeAllViews()
        val q = paletteInput.text.toString().trim()
        val ql = q.lowercase()
        val only = paletteFilter
        fun section(title: String) = paletteList.addView(text(title.uppercase(), size = 11f, color = Colors.MUTED, bold = true).apply {
            setPadding(dp(12), dp(14), dp(12), dp(4))
        })
        fun row(icon: View?, title: String, sub: String?, long: (() -> Unit)? = null, act: () -> Unit) {
            val r = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(12), dp(10), dp(12), dp(10))
                background = rounded(Color.TRANSPARENT, dp(12).toFloat())
                setOnClickListener { closePalette(); act() }
                if (long != null) setOnLongClickListener { long(); true }
            }
            if (icon != null) r.addView(icon.apply { layoutParams = lp(dp(24), dp(24)).apply { marginEnd = dp(12) } })
            val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
            col.addView(text(title, size = 15f))
            if (!sub.isNullOrBlank()) col.addView(text(sub, size = 12f, color = Colors.MUTED))
            r.addView(col, lp(0, WRAP, 1f))
            paletteList.addView(r)
        }
        fun glyph(d: String) = iconView(d, 22, Colors.MUTED)

        if (only == null && q.isNotEmpty()) {
            val url = toUrl(q)
            val engine = oneShotEngine ?: store.engine
            if (url != null) row(glyph(Icon.FORWARD), url, "Abrir endereço") { openUrl(url, paletteNewTab) }
            row(icons.view(Engines.site(engine), engine, 24, Colors.PANEL2), q, "Pesquisar no $engine") { openUrl(searchUrl(q), paletteNewTab) }
            if (url == null) row(glyph(Icon.LAYERS), "Espiar \"$q\"", "Abrir a pesquisa num cartão por cima") { openGlance(searchUrl(q)) }
        }

        if (only == null) {
            val cmds = if (q.isEmpty()) emptyList() else commands().filter { it.first.lowercase().contains(ql) }.take(6)
            if (cmds.isNotEmpty()) { section("Comandos"); cmds.forEach { (n, act) -> row(glyph(Icon.MORE), n, null) { act() } } }
        }

        if (only == null || only == "bookmarks") {
            val marks = store.bookmarks.filter { q.isEmpty() || it.url.lowercase().contains(ql) || it.title.lowercase().contains(ql) }
                .take(if (only != null) 500 else if (q.isEmpty()) 0 else 6)
            if (marks.isNotEmpty()) {
                section("Favoritos")
                marks.forEach { b -> row(icons.view(b.url, b.title, 24, color()), b.title.ifBlank { b.url }, hostOf(b.url), { bookmarkMenu(b) }) { openUrl(b.url, paletteNewTab) } }
            } else if (only == "bookmarks") paletteList.addView(text("Nenhum favorito encontrado.", color = Colors.MUTED).apply { setPadding(dp(12), dp(16), dp(12), dp(8)) })
        }

        if (only == null || only == "tabs") {
            val tabs = store.tabs.filter { q.isEmpty() && (only == "tabs" || it.spaceId == store.currentSpaceId && !it.essential) ||
                q.isNotEmpty() && (it.label.lowercase().contains(ql) || it.url.lowercase().contains(ql)) }.take(if (only != null) 500 else 8)
            if (tabs.isNotEmpty()) {
                section(if (q.isEmpty() && only == null) "Abas neste espaço" else "Abas abertas")
                tabs.forEach { t ->
                    val sp = store.spaces.firstOrNull { it.id == t.spaceId }
                    row(icons.view(t.url, t.label, 24, sp?.color ?: Colors.ACCENT), t.label,
                        if (t.essential) "Essencial" else if (sp != null && sp.id != store.currentSpaceId) "Espaço ${sp.name}" else hostOf(t.url)) {
                        if (!t.essential && t.spaceId != store.currentSpaceId) { store.currentSpaceId = t.spaceId; current = null }
                        selectTab(t)
                    }
                }
            }
        }

        if (only == null || only == "history") {
            val seen = HashSet<String>()
            val hist = store.history.asReversed().asSequence()
                .filter { q.isEmpty() || it.url.lowercase().contains(ql) || it.title.lowercase().contains(ql) }
                .filter { seen.add(it.url) }.take(if (only != null) 300 else if (q.isEmpty()) 6 else 10).toList()
            if (hist.isNotEmpty()) {
                section(if (q.isEmpty() && only == null) "Recentes" else "Histórico")
                hist.forEach { h -> row(icons.view(h.url, h.title, 24, color()), h.title.ifBlank { h.url }, hostOf(h.url)) { openUrl(h.url, paletteNewTab) } }
            }
        }
    }

    // ---------- espiada ----------

    fun openGlance(url: String) {
        closePalette()
        glanceSession?.let { glanceView.releaseSession(); it.close() }
        val s = newSession(false)
        glanceUrl = url
        s.navigationDelegate = object : NavigationDelegate {
            override fun onLocationChange(session: GeckoSession, url: String?, perms: MutableList<PermissionDelegate.ContentPermission>, hasUserGesture: Boolean) {
                if (url != null) { glanceUrl = url; if (glanceTitle.text.isBlank()) glanceTitle.text = hostOf(url) }
            }
            override fun onLoadRequest(session: GeckoSession, request: NavigationDelegate.LoadRequest) = handleLoad(request.uri)
            override fun onNewSession(session: GeckoSession, uri: String): GeckoResult<GeckoSession>? {
                handler.post { closeGlance(); createTab(uri) }
                return null
            }
        }
        s.contentDelegate = object : ContentDelegate {
            override fun onTitleChange(session: GeckoSession, title: String?) { glanceTitle.text = title ?: hostOf(glanceUrl) }
            override fun onContextMenu(session: GeckoSession, screenX: Int, screenY: Int, element: ContentDelegate.ContextElement) { contextMenu(element) }
            override fun onExternalResponse(session: GeckoSession, response: WebResponse) { download(response) }
            override fun onCloseRequest(session: GeckoSession) { closeGlance() }
        }
        s.promptDelegate = prompts
        s.permissionDelegate = permissions
        s.open(runtime)
        glanceSession = s
        glanceTitle.text = hostOf(url)
        glanceView.setSession(s)
        s.loadUri(url)
        glance.visibility = View.VISIBLE
        glance.alpha = 0f; glance.animate().alpha(1f).setDuration(160).start()
    }

    private fun closeGlance() {
        glanceView.releaseSession()
        glanceSession?.close()
        glanceSession = null
        glance.visibility = View.GONE
    }

    private fun promoteGlance() {
        val s = glanceSession ?: return
        glanceView.releaseSession()
        glanceSession = null
        glance.visibility = View.GONE
        val t = Tab(newId(), store.currentSpaceId, glanceUrl, glanceTitle.text.toString())
        attach(s, t)
        t.session = s
        insertAfterCurrent(t)
        selectTab(t)
    }

    // ---------- menu do link (toque longo) ----------

    private fun contextMenu(el: ContentDelegate.ContextElement) {
        val link = el.linkUri
        val src = el.srcUri
        val items = mutableListOf<Pair<String, Action>>()
        if (link != null) {
            items += "Espiar" to { openGlance(link) }
            items += "Abrir em nova aba" to { createTab(link) }
            items += "Abrir em segundo plano" to { createTab(link, select = false); toast("Aba aberta") }
            items += "Copiar link" to { copy(link, "Link copiado") }
            items += "Compartilhar link" to { share(link, el.title ?: link) }
        }
        if (src != null && el.type == ContentDelegate.ContextElement.TYPE_IMAGE) {
            items += "Abrir imagem em nova aba" to { createTab(src) }
            items += "Baixar imagem" to { current?.session?.loadUri(src); toast("Abrindo a imagem; use Compartilhar para salvar") }
            items += "Copiar endereço da imagem" to { copy(src, "Endereço copiado") }
        }
        if (items.isEmpty()) return
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle(link ?: src)
            .setItems(items.map { it.first }.toTypedArray()) { _, i -> items[i].second() }
            .show()
    }

    // ---------- tela de abas (grade, como no IronFox) ----------

    private fun buildTabsScreen() = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setBackgroundColor(Colors.BG)
        visibility = View.GONE
        isClickable = true
        tabsHead = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(10), dp(8), dp(10), dp(4))
        }
        addView(tabsHead, lp(MATCH, WRAP))
        tabsScroll = ScrollView(context)
        tabsContent = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(10), dp(4), dp(10), dp(16)) }
        tabsScroll.addView(tabsContent)
        addView(tabsScroll, lp(MATCH, 0, 1f))
        val foot = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(8), dp(12), dp(10))
        }
        val pill = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(16), 0, dp(4), 0)
            background = rounded(Colors.PANEL, dp(24).toFloat())
            setOnClickListener { openPalette(newTab = true, filter = "tabs") }
        }
        pill.addView(iconView(Icon.SEARCH, 20, Colors.MUTED), lp(dp(20), dp(20)).apply { marginEnd = dp(10) })
        pill.addView(text("Pesquisar abas", color = Colors.MUTED), lp(0, WRAP, 1f))
        pill.addView(roundIcon(Icon.MORE, 40) { tabsScreenMenu() })
        foot.addView(pill, lp(0, dp(48), 1f).apply { marginEnd = dp(10) })
        tabsAdd = FrameLayout(context).apply {
            contentDescription = "Nova aba"
            addView(ImageView(context).apply { setImageDrawable(IconDrawable(Icon.ADD, Color.WHITE)) }, FrameLayout.LayoutParams(dp(26), dp(26), Gravity.CENTER))
            setOnClickListener { closeTabsScreen(); openPalette(newTab = true) }
        }
        foot.addView(tabsAdd, lp(dp(52), dp(52)))
        addView(foot, lp(MATCH, WRAP))
    }

    private fun openTabsScreen(section: String = "tabs") {
        drawer.closeDrawer(side)
        current?.let { captureThumb(it) }
        tabsSection = section
        tabsScreen.visibility = View.VISIBLE
        tabsScreen.alpha = 0f
        tabsScreen.animate().alpha(1f).setDuration(150).start()
        renderTabsScreen()
    }

    private fun closeTabsScreen() {
        if (tabsScreen.visibility != View.VISIBLE) return
        tabsScreen.visibility = View.GONE
        tabsContent.removeAllViews()
        tabsCube = null
    }

    private fun renderTabsScreen() {
        val sp = space()
        val c = sp.color
        tabsAdd.background = rounded(c, dp(16).toFloat())

        // abas de seção: Espaços, abas do espaço, Essenciais
        tabsHead.removeAllViews()
        fun sectionBtn(key: String, desc: String, content: View) = FrameLayout(this).apply {
            contentDescription = desc
            val sel = tabsSection == key
            background = if (sel) rounded(Colors.alpha(c, 60), dp(14).toFloat()) else null
            addView(content, FrameLayout.LayoutParams(dp(26), dp(26), Gravity.CENTER))
            setOnClickListener { tabsSection = key; renderTabsScreen() }
        }
        tabsHead.addView(sectionBtn("spaces", "Espaços", iconView(Icon.LAYERS, 24, if (tabsSection == "spaces") c else Colors.TEXT)), lp(0, dp(46), 1f))
        val count = text(spaceTabs().size.toString(), size = 13f, bold = true).apply {
            gravity = Gravity.CENTER
            background = rounded(Color.TRANSPARENT, dp(6).toFloat(), if (tabsSection == "tabs") c else Colors.TEXT, dp(2))
            layoutParams = FrameLayout.LayoutParams(dp(26), dp(26))
        }
        tabsHead.addView(sectionBtn("tabs", "Abas", count), lp(0, dp(46), 1f))
        tabsHead.addView(sectionBtn("essentials", "Essenciais", iconView(Icon.PIN, 24, if (tabsSection == "essentials") c else Colors.TEXT)), lp(0, dp(46), 1f))
        if (sync.signedIn) tabsHead.addView(sectionBtn("devices", "Outros dispositivos", iconView(Icon.CLOUD, 24, if (tabsSection == "devices") c else Colors.TEXT)), lp(0, dp(46), 1f))

        tabsContent.removeAllViews()
        // cabeçalho do espaço, com o cubo que gira quando você toca ou troca de espaço
        val head = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(4), dp(8), dp(4), dp(8))
        }
        val cube = LizCubeView(this).apply { colors = LizLogos.shades(c) }
        tabsCube = cube
        head.addView(cube, lp(dp(26), dp(26)).apply { marginEnd = dp(10) })
        head.addView(text(sp.name, size = 20f, bold = true), lp(0, WRAP, 1f))
        head.setOnClickListener { cube.burst(2); tabsSection = "spaces"; renderTabsScreen() }
        tabsContent.addView(head)

        when (tabsSection) {
            "spaces" -> renderSpacesSection()
            "essentials" -> renderEssentialsSection(c)
            "devices" -> renderDevicesSection(c)
            else -> renderTabsSection(c)
        }
    }

    private fun renderTabsSection(c: Int) {
        val tabs = orderedTabs()
        val blocked = tabs.sumOf { it.blocked }
        if (blocked > 0) tabsContent.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(6), dp(2), dp(6), dp(8))
            addView(iconView(Icon.SHIELD, 16, c), lp(dp(16), dp(16)).apply { marginEnd = dp(8) })
            addView(text("$blocked ${if (blocked == 1) "rastreador bloqueado" else "rastreadores bloqueados"}", size = 13f, color = Colors.MUTED))
        })
        if (tabs.isEmpty()) {
            tabsContent.addView(text("Nenhuma aba aberta neste espaço.", color = Colors.MUTED, lines = 2).apply {
                gravity = Gravity.CENTER; setPadding(dp(12), dp(48), dp(12), dp(12))
            }, lp(MATCH, WRAP))
            return
        }
        // abas em repouso ficam numa seção recolhível
        val inactive = tabs.filter { it.asleep && it !== current }
        if (inactive.isNotEmpty()) {
            tabsContent.addView(LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(14), dp(12), dp(14), dp(12))
                background = rounded(Colors.PANEL, dp(16).toFloat())
                addView(text("Abas inativas (${inactive.size})", size = 15f, bold = true), lp(0, WRAP, 1f))
                addView(ImageView(context).apply {
                    setImageDrawable(IconDrawable(Icon.DROP, Colors.MUTED)); rotation = if (store.inactiveOpen) 180f else 0f
                }, lp(dp(22), dp(22)))
                setOnClickListener { store.inactiveOpen = !store.inactiveOpen; scheduleSave(); renderTabsScreen() }
            }, lp(MATCH, WRAP).apply { bottomMargin = dp(6) })
            if (store.inactiveOpen) inactive.forEach { t ->
                tabsContent.addView(LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                    setPadding(dp(14), dp(6), dp(4), dp(6))
                    addView(icons.view(t.url, t.label, 20, c), lp(dp(20), dp(20)).apply { marginEnd = dp(12) })
                    val col = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
                    col.addView(text(t.label, size = 14f))
                    col.addView(text(hostOf(t.url), size = 12f, color = Colors.MUTED))
                    addView(col, lp(0, WRAP, 1f))
                    addView(roundIcon(Icon.CLOSE, 36, Colors.MUTED, 16) { closeTab(t); renderTabsScreen() })
                    setOnClickListener { selectTab(t); closeTabsScreen() }
                    setOnLongClickListener { tabMenu(t); true }
                })
            }
            tabsContent.addView(View(this), lp(MATCH, dp(8)))
        }
        val active = tabs.filter { !(it.asleep && it !== current) }
        val folders = store.folders.filter { it.spaceId == store.currentSpaceId }
        folders.forEach { f ->
            val inside = active.filter { it.folderId == f.id }
            if (inside.isEmpty()) return@forEach
            tabsContent.addView(LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(6), dp(10), dp(6), dp(6))
                addView(iconView(Icon.FOLDER, 18, c), lp(dp(18), dp(18)).apply { marginEnd = dp(8) })
                addView(text(f.name, size = 15f, bold = true), lp(0, WRAP, 1f))
                addView(text(inside.size.toString(), size = 12f, color = Colors.MUTED))
                setOnLongClickListener { folderMenu(f); true }
            })
            tabsContent.addView(tabGrid(inside, c))
        }
        val loose = active.filter { t -> t.folderId == null || folders.none { it.id == t.folderId } }
        if (loose.isNotEmpty()) {
            if (folders.any { f -> active.any { it.folderId == f.id } }) tabsContent.addView(text("Abas", size = 15f, bold = true).apply { setPadding(dp(6), dp(10), dp(6), dp(6)) })
            tabsContent.addView(tabGrid(loose, c))
        }
    }

    private fun tabGrid(tabs: List<Tab>, c: Int): GridLayout {
        val grid = GridLayout(this).apply { columnCount = 2 }
        tabs.forEach { t -> grid.addView(tabCard(t, c), GridLayout.LayoutParams().apply {
            width = cellWidth(); height = WRAP
            columnSpec = GridLayout.spec(GridLayout.UNDEFINED)
            setMargins(dp(4), dp(4), dp(4), dp(4))
        }) }
        return grid
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun tabCard(t: Tab, c: Int): View {
        val sel = t === current
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = rounded(Colors.PANEL, dp(16).toFloat(), if (sel) c else null, dp(3))
            clipToOutline = true
            setPadding(dp(3), dp(3), dp(3), dp(3))
        }
        val head = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(8), dp(2), 0, dp(2))
        }
        head.addView(icons.view(t.url, t.label, 16, c), lp(dp(16), dp(16)).apply { marginEnd = dp(6) })
        head.addView(text(t.label, size = 13f), lp(0, WRAP, 1f))
        head.addView(roundIcon(Icon.CLOSE, 34, Colors.MUTED, 16) { closeTab(t); renderTabsScreen() })
        card.addView(head, lp(MATCH, WRAP))
        val pic = FrameLayout(this).apply { background = rounded(Colors.PANEL2, dp(12).toFloat()); clipToOutline = true }
        val bmp = thumbOf(t)
        if (bmp != null) pic.addView(ImageView(this).apply { scaleType = ImageView.ScaleType.MATRIX; setImageBitmap(bmp); imageMatrix = topCrop(bmp) },
            FrameLayout.LayoutParams(MATCH, MATCH))
        else pic.addView(icons.view(t.url, t.label, 44, c), FrameLayout.LayoutParams(dp(44), dp(44), Gravity.CENTER))
        card.addView(pic, lp(MATCH, dp(170)))

        // tocar abre; deslizar para o lado fecha
        val slop = ViewConfiguration.get(this).scaledTouchSlop
        var downX = 0f; var downY = 0f; var dragging = false; var moved = false
        val long = Runnable { if (!moved) { moved = true; tabMenu(t) } }
        card.setOnTouchListener { v, ev ->
            when (ev.actionMasked) {
                MotionEvent.ACTION_DOWN -> { downX = ev.rawX; downY = ev.rawY; dragging = false; moved = false; handler.postDelayed(long, ViewConfiguration.getLongPressTimeout().toLong()) }
                MotionEvent.ACTION_MOVE -> {
                    val dx = ev.rawX - downX; val dy = ev.rawY - downY
                    if (!dragging && (abs(dx) > slop || abs(dy) > slop)) {
                        moved = true; handler.removeCallbacks(long)
                        if (abs(dx) > abs(dy)) { dragging = true; v.parent.requestDisallowInterceptTouchEvent(true) }
                    }
                    if (dragging) { v.translationX = dx; v.alpha = 1f - (abs(dx) / v.width).coerceAtMost(0.8f) }
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    handler.removeCallbacks(long)
                    val dx = ev.rawX - downX
                    if (dragging && abs(dx) > v.width * 0.35f) {
                        v.animate().translationX(if (dx > 0) v.width * 1.2f else -v.width * 1.2f).alpha(0f).setDuration(150)
                            .withEndAction { closeTab(t); renderTabsScreen() }.start()
                    } else if (dragging) v.animate().translationX(0f).alpha(1f).setDuration(150).start()
                    else if (!moved && ev.actionMasked == MotionEvent.ACTION_UP) { selectTab(t); closeTabsScreen() }
                }
            }
            true
        }
        return card
    }

    /** Mostra o topo da página na miniatura (como as abas do IronFox). */
    private fun cellWidth() = (resources.displayMetrics.widthPixels - dp(20) - dp(16)) / 2

    private fun topCrop(b: Bitmap): android.graphics.Matrix = android.graphics.Matrix().apply {
        val w = (cellWidth() - dp(6)).toFloat()
        val s = w / b.width
        setScale(s, s)
    }

    private fun renderSpacesSection() {
        store.spaces.forEach { s ->
            val sel = s.id == store.currentSpaceId
            tabsContent.addView(LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(14), dp(12), dp(8), dp(12))
                background = rounded(if (sel) Colors.alpha(s.color, 60) else Colors.PANEL, dp(16).toFloat(), if (sel) s.color else null, dp(2))
                val cube = LizCubeView(context).apply { colors = LizLogos.shades(s.color) }
                addView(cube, lp(dp(28), dp(28)).apply { marginEnd = dp(14) })
                val col = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
                col.addView(text(s.name, size = 16f, bold = sel))
                val n = spaceTabs(s.id).size
                col.addView(text(if (n == 1) "1 aba" else "$n abas", size = 12f, color = Colors.MUTED))
                addView(col, lp(0, WRAP, 1f))
                addView(roundIcon(Icon.SETTINGS, 40, Colors.MUTED, 18) { editSpace(s) })
                setOnClickListener { cube.burst(1); switchSpace(s.id); tabsSection = "tabs"; renderTabsScreen() }
            }, lp(MATCH, WRAP).apply { bottomMargin = dp(8) })
        }
        tabsContent.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(14), dp(14), dp(8), dp(14))
            background = rounded(Color.TRANSPARENT, dp(16).toFloat(), Colors.PANEL2, dp(2))
            addView(iconView(Icon.ADD, 22, Colors.MUTED), lp(dp(22), dp(22)).apply { marginEnd = dp(16) })
            addView(text("Novo espaço", size = 15f, color = Colors.MUTED))
            setOnClickListener { newSpace() }
        }, lp(MATCH, WRAP))
    }

    private fun renderEssentialsSection(c: Int) {
        if (store.essentials.isEmpty()) {
            tabsContent.addView(text("Os Essenciais são os sites fixos que aparecem em todos os espaços. Para fixar um, abra o site e toque em ⋮ › alfinete.",
                color = Colors.MUTED, lines = 0).apply { setPadding(dp(8), dp(24), dp(8), dp(8)) })
            return
        }
        val grid = GridLayout(this).apply { columnCount = 4 }
        store.essentials.forEach { e ->
            val tab = store.tabs.firstOrNull { it.id == e.tabId }
            val sel = tab != null && tab === current
            grid.addView(LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER
                setPadding(dp(4), dp(12), dp(4), dp(10))
                background = rounded(if (sel) Colors.alpha(c, 70) else Colors.PANEL, dp(16).toFloat(), if (sel) c else null, dp(2))
                addView(icons.view(e.url, e.title, 30, c), lp(dp(30), dp(30)))
                addView(text(e.title.ifBlank { hostOf(e.url) }, size = 11f, color = Colors.MUTED).apply { gravity = Gravity.CENTER }, lp(MATCH, WRAP).apply { topMargin = dp(6) })
                setOnClickListener { openEssential(e); closeTabsScreen() }
                setOnLongClickListener { essentialMenu(e); true }
            }, GridLayout.LayoutParams().apply {
                width = 0; height = WRAP
                columnSpec = GridLayout.spec(GridLayout.UNDEFINED, 1f)
                setMargins(dp(4), dp(4), dp(4), dp(4))
            })
        }
        tabsContent.addView(grid)
    }

    private fun tabsScreenMenu() {
        listDialog("Abas de ${space().name}", listOf(
            "Nova aba" to { closeTabsScreen(); openPalette(newTab = true) },
            "Nova pasta" to { newFolder(null) },
            "Repousar as outras abas" to { spaceTabs().filter { it !== current }.forEach { sleep(it) }; renderTabsScreen() },
            "Reabrir aba fechada" to { reopenClosed(); renderTabsScreen() },
            "Fechar todas as abas do espaço" to {
                AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                    .setTitle("Fechar as ${spaceTabs().size} abas de ${space().name}?")
                    .setPositiveButton("Fechar") { _, _ -> spaceTabs().toList().forEach { closeTab(it) }; renderTabsScreen() }
                    .setNegativeButton("Cancelar", null).show()
            },
            "Ver na barra lateral" to { closeTabsScreen(); renderSide(); drawer.openDrawer(side) },
        ))
    }

    // ---------- barra lateral ----------

    private fun invalidateSide() {
        if (drawer.isDrawerOpen(side) || drawer.isDrawerVisible(side)) renderSide() else sideDirty = true
        if (::stripRow.isInitialized) renderStrip()
        if (::tabsScreen.isInitialized && tabsScreen.visibility == View.VISIBLE) handler.removeCallbacks(tabsRefresh).also { handler.postDelayed(tabsRefresh, 300) }
    }
    private val tabsRefresh = Runnable { if (tabsScreen.visibility == View.VISIBLE) renderTabsScreen() }

    private fun renderSide() {
        sideDirty = false
        side.removeAllViews()
        val sp = space()
        val c = sp.color

        // cabeçalho do espaço: o cubo gira quando você toca ou troca de espaço
        val head = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(6), dp(4), 0, dp(10))
        }
        val cube = LizCubeView(this).apply { colors = LizLogos.shades(c) }
        sideCube = cube
        head.addView(cube, lp(dp(24), dp(24)).apply { marginEnd = dp(10) })
        head.addView(text(sp.name, size = 19f, bold = true).apply { setOnClickListener { cube.burst(2) } }, lp(0, WRAP, 1f))
        head.addView(roundIcon(Icon.SETTINGS, 36, Colors.MUTED, 18) { editSpace(sp) })
        cube.setOnClickListener { cube.burst(2) }
        side.addView(head)

        // Essenciais
        if (store.essentials.isNotEmpty()) {
            val grid = GridLayout(this).apply { columnCount = 4 }
            store.essentials.forEach { e ->
                val tab = store.tabs.firstOrNull { it.id == e.tabId }
                val tile = FrameLayout(this).apply {
                    val sel = tab != null && tab === current
                    background = rounded(if (sel) Colors.alpha(c, 70) else Colors.PANEL2, dp(14).toFloat(), if (sel) c else null, dp(2))
                    alpha = if (tab == null || tab.asleep) 0.75f else 1f
                    addView(icons.view(e.url, e.title, 26, c), FrameLayout.LayoutParams(dp(26), dp(26), Gravity.CENTER))
                    setOnClickListener { openEssential(e) }
                    setOnLongClickListener { essentialMenu(e); true }
                }
                grid.addView(tile, GridLayout.LayoutParams().apply {
                    width = 0; height = dp(54)
                    columnSpec = GridLayout.spec(GridLayout.UNDEFINED, 1f)
                    setMargins(dp(3), dp(3), dp(3), dp(3))
                })
            }
            side.addView(grid, lp(MATCH, WRAP).apply { bottomMargin = dp(10) })
        }

        side.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(10), dp(12), dp(10))
            addView(iconView(Icon.ADD, 18, Colors.MUTED), lp(dp(18), dp(18)).apply { marginEnd = dp(10) })
            addView(text("Nova aba", size = 15f, color = Colors.MUTED))
            setOnClickListener { openPalette(newTab = true) }
        })

        // abas e pastas
        val scroll = ScrollView(this)
        val list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val tabs = spaceTabs()
        store.folders.filter { it.spaceId == sp.id }.forEach { f ->
            val inside = tabs.filter { it.folderId == f.id }
            list.addView(LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(10), dp(9), dp(10), dp(9))
                addView(ImageView(context).apply { setImageDrawable(IconDrawable(Icon.DROP, Colors.MUTED)); rotation = if (f.collapsed) -90f else 0f }, lp(dp(18), dp(18)))
                addView(iconView(Icon.FOLDER, 18, c), lp(dp(18), dp(18)).apply { marginEnd = dp(8); marginStart = dp(2) })
                addView(text(f.name, size = 15f), lp(0, WRAP, 1f))
                addView(text(inside.size.toString(), size = 12f, color = Colors.MUTED))
                setOnClickListener { f.collapsed = !f.collapsed; scheduleSave(); renderSide() }
                setOnLongClickListener { folderMenu(f); true }
            })
            if (!f.collapsed) inside.forEach { list.addView(tabRow(it, c, indent = true)) }
        }
        tabs.filter { t -> t.folderId == null || store.folders.none { it.id == t.folderId } }.forEach { list.addView(tabRow(it, c, indent = false)) }
        if (tabs.isEmpty()) list.addView(text("Nenhuma aba aqui ainda.", size = 14f, color = Colors.MUTED).apply { setPadding(dp(12), dp(12), dp(12), dp(12)) })
        scroll.addView(list)
        side.addView(scroll, lp(MATCH, 0, 1f))

        // rodapé: abas, espaços, novo espaço, ajustes
        val foot = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        foot.addView(roundIcon(Icon.TABS, 40, Colors.TEXT, 20) { openTabsScreen() }.apply { contentDescription = "Abas" })
        val dotsScroll = HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false }
        val dots = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER }
        store.spaces.forEach { s ->
            val selected = s.id == sp.id
            dots.addView(View(this).apply {
                background = oval(if (selected) s.color else Colors.alpha(s.color, 110), if (selected) Colors.TEXT else null, dp(2))
                contentDescription = s.name
                setOnClickListener { switchSpace(s.id) }
                setOnLongClickListener { editSpace(s); true }
            }, lp(dp(if (selected) 18 else 14), dp(if (selected) 18 else 14)).apply { setMargins(dp(6), 0, dp(6), 0) })
        }
        dotsScroll.addView(dots)
        foot.addView(dotsScroll, lp(0, dp(40), 1f).apply { marginStart = dp(4) })
        foot.addView(roundIcon(Icon.ADD, 40, Colors.TEXT, 20) { newSpace() }.apply { contentDescription = "Novo espaço" })
        foot.addView(roundIcon(Icon.SETTINGS, 40, Colors.TEXT, 20) { showSettings() }.apply { contentDescription = "Configurações" })
        side.addView(foot, lp(MATCH, WRAP))
    }

    private fun tabRow(t: Tab, c: Int, indent: Boolean): View {
        val sel = t === current
        return LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(if (indent) 30 else 10), dp(4), dp(2), dp(4))
            background = rounded(if (sel) Colors.alpha(c, 60) else Color.TRANSPARENT, dp(12).toFloat())
            addView(icons.view(t.url, t.label, 20, c).apply { alpha = if (t.asleep) 0.5f else 1f },
                lp(dp(20), dp(20)).apply { marginEnd = dp(10) })
            addView(text(t.label, size = 15f, color = if (t.asleep) Colors.MUTED else Colors.TEXT), lp(0, WRAP, 1f))
            if (t.playing) addView(text("🔊", size = 13f), lp(WRAP, WRAP).apply { marginEnd = dp(2) })
            addView(roundIcon(Icon.CLOSE, 36, Colors.MUTED, 16) { closeTab(t) })
            setOnClickListener { selectTab(t); drawer.closeDrawer(side) }
            setOnLongClickListener { tabMenu(t); true }
        }.also { it.layoutParams = lp(MATCH, WRAP).apply { topMargin = dp(1) } }
    }

    private fun tabMenu(t: Tab) {
        val items = mutableListOf<Pair<String, Action>>(
            "Renomear" to {
                askText("Renomear aba", "Nome da aba (vazio volta ao título do site)", t.customTitle ?: t.title) { s ->
                    t.customTitle = s.trim().ifBlank { null }; invalidateSide(); scheduleSave()
                }
            },
            "Fixar nos Essenciais" to { pinEssential(t) },
            "Mover para pasta…" to { chooseFolder(t) },
            "Mover para espaço…" to { chooseSpace(t) },
            "Duplicar" to { createTab(t.url, select = false) },
            "Espiar" to { openGlance(t.url) },
        )
        if (t.url.startsWith("http")) items += (if (store.bookmarked(t.url)) "Tirar dos favoritos" else "Adicionar aos favoritos") to { toggleBookmark(t) }
        if (!t.asleep && t !== current) items += "Repousar agora" to { sleep(t) }
        items += "Fechar" to { closeTab(t) }
        listDialog(t.label, items)
    }

    private fun chooseFolder(t: Tab) {
        val folders = store.folders.filter { it.spaceId == t.spaceId }
        val items = mutableListOf<Pair<String, Action>>()
        if (t.folderId != null) items += "Tirar da pasta" to { t.folderId = null; invalidateSide(); scheduleSave() }
        folders.forEach { f -> items += f.name to { t.folderId = f.id; f.collapsed = false; invalidateSide(); scheduleSave() } }
        items += "Nova pasta…" to { newFolder(t) }
        listDialog("Mover para pasta", items)
    }

    private fun chooseSpace(t: Tab) {
        val items = store.spaces.filter { it.id != t.spaceId }.map { s ->
            s.name to {
                t.spaceId = s.id; t.folderId = null; t.essential = false
                if (t === current) {
                    t.session?.setActive(false)
                    current = null
                    selectTab(spaceTabs().lastOrNull())
                }
                invalidateSide(); scheduleSave()
            }
        }
        if (items.isEmpty()) return toast("Crie outro espaço primeiro")
        listDialog("Mover para espaço", items)
    }

    private fun newFolder(t: Tab?) {
        askText("Nova pasta", "Nome da pasta", "Pasta") { name ->
            val f = Folder(newId(), store.currentSpaceId, name.ifBlank { "Pasta" })
            store.folders += f
            (t ?: current?.takeIf { !it.essential })?.folderId = f.id
            renderSide(); invalidateSide(); scheduleSave()
        }
    }

    private fun folderMenu(f: Folder) {
        listDialog(f.name, listOf(
            "Renomear" to { askText("Renomear pasta", "Nome da pasta", f.name) { f.name = it.ifBlank { f.name }; renderSide(); invalidateSide(); scheduleSave() } },
            "Desfazer pasta (as abas ficam)" to {
                store.tabs.filter { it.folderId == f.id }.forEach { it.folderId = null }
                store.folders.remove(f); renderSide(); invalidateSide(); scheduleSave()
            },
            "Excluir pasta e fechar as abas" to {
                store.tabs.filter { it.folderId == f.id }.toList().forEach { closeTab(it) }
                store.folders.remove(f); renderSide(); invalidateSide(); scheduleSave()
            },
        ))
    }

    // ---------- Essenciais ----------

    private fun pinEssential(t: Tab) {
        if (t.essential) return
        t.essential = true
        t.folderId = null
        store.essentials += Essential(t.url, t.label, t.id)
        if (t === current) space().selectedTabId = null
        toast("Fixada nos Essenciais")
        invalidateSide(); updateBar(); scheduleSave()
    }

    private fun openEssential(e: Essential) {
        val tab = store.tabs.firstOrNull { it.id == e.tabId } ?: Tab(newId(), "", e.url, e.title).also {
            it.essential = true; store.tabs += it; e.tabId = it.id
        }
        selectTab(tab)
        drawer.closeDrawer(side)
    }

    private fun essentialMenu(e: Essential) {
        val tab = store.tabs.firstOrNull { it.id == e.tabId }
        val items = mutableListOf<Pair<String, Action>>()
        if (tab != null) items += "Voltar ao endereço fixado" to {
            val s = tab.session
            if (s != null) s.loadUri(e.url) else { tab.url = e.url; tab.state = null }
        }
        if (tab != null) items += "Fixar o endereço atual" to { e.url = tab.url; e.title = tab.label; scheduleSave() }
        if (tab != null && tab !== current) items += "Descarregar" to { closeTab(tab) }
        items += "Remover dos Essenciais" to {
            store.essentials.remove(e)
            tab?.let { if (it === current) { it.essential = false; it.spaceId = store.currentSpaceId } else closeTab(it) }
            invalidateSide(); updateBar(); scheduleSave()
        }
        listDialog(e.title.ifBlank { hostOf(e.url) }, items)
    }

    // ---------- espaços ----------

    private fun newSpace() {
        val used = store.spaces.map { it.color }.toSet()
        val color = Colors.SPACE.map { it.second }.firstOrNull { it !in used } ?: Colors.ACCENT
        val s = Space(newId(), "Espaço ${store.spaces.size + 1}", color)
        editSpace(s, isNew = true)
    }

    private fun editSpace(s: Space, isNew: Boolean = false) {
        var chosen = s.color
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(8), dp(20), 0) }
        val name = EditText(this).apply { setText(s.name); setSingleLine(); setSelection(text.length) }
        box.addView(name)
        val colors = GridLayout(this).apply { columnCount = 6 }
        val swatches = mutableListOf<View>()
        fun paint() = swatches.forEachIndexed { i, v ->
            val col = Colors.SPACE[i].second
            v.background = oval(col, if (col == chosen) Colors.TEXT else null, dp(3))
        }
        Colors.SPACE.forEach { (label, col) ->
            val v = View(this).apply { contentDescription = label; setOnClickListener { chosen = col; paint() } }
            swatches += v
            colors.addView(v, GridLayout.LayoutParams().apply { width = dp(34); height = dp(34); setMargins(dp(5), dp(8), dp(5), dp(4)) })
        }
        paint()
        box.addView(colors)
        val b = AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle(if (isNew) "Novo espaço" else "Editar espaço")
            .setView(box)
            .setPositiveButton(if (isNew) "Criar" else "Salvar") { _, _ ->
                s.name = name.text.toString().trim().ifBlank { s.name }
                s.color = chosen
                if (isNew) { store.spaces += s; switchSpace(s.id) }
                updateBar(); renderSide(); invalidateSide(); scheduleSave()
                if (tabsScreen.visibility == View.VISIBLE) renderTabsScreen()
            }
            .setNegativeButton("Cancelar", null)
        if (!isNew && store.spaces.size > 1) b.setNeutralButton("Excluir") { _, _ -> deleteSpace(s) }
        b.show()
    }

    private fun deleteSpace(s: Space) {
        val n = spaceTabs(s.id).size
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Excluir \"${s.name}\"?")
            .setMessage(if (n > 0) "As $n abas deste espaço serão fechadas." else "O espaço está vazio.")
            .setPositiveButton("Excluir") { _, _ ->
                spaceTabs(s.id).forEach { t -> t.session?.let { if (geckoView.session === it) geckoView.releaseSession(); it.close() }; store.tabs.remove(t) }
                store.folders.removeAll { it.spaceId == s.id }
                store.spaces.remove(s)
                if (store.currentSpaceId == s.id) { current = null; switchSpace(store.spaces[0].id) } else renderSide()
                if (tabsScreen.visibility == View.VISIBLE) renderTabsScreen()
                scheduleSave()
            }
            .setNegativeButton("Cancelar", null).show()
    }

    // ---------- histórico, downloads e ajustes ----------

    private fun showHistory() {
        if (store.history.isEmpty()) return toast("O histórico está vazio")
        openPalette(newTab = true, filter = "history")
    }

    private fun showDownloads() {
        if (store.downloads.isEmpty()) return toast("Nenhum download ainda")
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Downloads")
            .setItems(store.downloads.map { it.name }.toTypedArray()) { _, i ->
                val d = store.downloads[i]
                val open = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(Uri.parse(d.uri), contentResolver.getType(Uri.parse(d.uri)))
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                runCatching { startActivity(open) }.onFailure {
                    runCatching { startActivity(Intent(DownloadManager.ACTION_VIEW_DOWNLOADS)) }
                }
            }
            .setNeutralButton("Limpar lista") { _, _ -> store.downloads.clear(); store.saveDownloads() }
            .setNegativeButton("Fechar", null)
            .show()
    }

    private fun showClosed() {
        if (closed.isEmpty()) return toast("Nenhuma aba fechada recentemente")
        val list = closed.toList()
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Abas fechadas")
            .setItems(list.map { it.label }.toTypedArray()) { _, i ->
                val t = list[i]; closed.remove(t); closed.addFirst(t); reopenClosed()
            }
            .setNegativeButton("Fechar", null).show()
    }

    private fun clearHistory() {
        store.history.clear(); store.saveHistory()
        runtime.storageController.clearData(StorageController.ClearFlags.ALL_CACHES)
        toast("Histórico apagado")
    }

    private fun showSettings() {
        drawer.closeDrawer(side)
        val sleepLabel = if (store.sleepMinutes == 0) "desligado" else "${store.sleepMinutes} min"
        listDialog("Configurações", listOf(
            "Aparência (barra, abas, ícone, cor)" to { showAppearance() },
            (if (sync.signedIn) "Conta Mozilla: ${sync.email ?: "conectada"}" else "Conta Mozilla (sincronizar com o Liz do PC)") to { showAccount() },
            "Buscador padrão: ${store.engine}" to { chooseDefaultEngine() },
            "Extensões" to { showExtensions() },
            "Repouso de abas: $sleepLabel" to {
                val opts = listOf(0, 15, 30, 60, 120)
                AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                    .setTitle("Abas paradas entram em repouso depois de")
                    .setSingleChoiceItems(opts.map { if (it == 0) "Nunca" else "$it minutos" }.toTypedArray(), opts.indexOf(store.sleepMinutes)) { d, i ->
                        store.sleepMinutes = opts[i]; scheduleSave(); d.dismiss()
                    }.show()
            },
            "Tornar o Liz o navegador padrão" to {
                runCatching { startActivity(Intent(android.provider.Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS)) }
                    .onFailure { toast("Abra Configurações › Apps › Apps padrão") }
            },
            "Apagar histórico" to { clearHistory() },
            "Apagar cookies e dados dos sites" to {
                AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                    .setTitle("Apagar cookies e dados dos sites?")
                    .setMessage("Você vai sair das contas em todos os sites.")
                    .setPositiveButton("Apagar") { _, _ ->
                        runtime.storageController.clearData(StorageController.ClearFlags.ALL)
                        toast("Dados dos sites apagados")
                    }.setNegativeButton("Cancelar", null).show()
            },
            "Ver a introdução de novo" to { showIntro() },
            "Sobre o Liz" to {
                AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                    .setTitle("Liz para Android ${BuildConfig.VERSION_NAME}")
                    .setMessage("Navegador com Espaços, Essenciais, pastas e espiada, sobre o motor Gecko (GeckoView), o mesmo do Liz Gecko para computador.\n\nSem telemetria. Código sob a Mozilla Public License 2.0.")
                    .setPositiveButton("OK", null)
                    .setNeutralButton("Política de privacidade") { _, _ -> createTab(PRIVACY_URL) }
                    .show()
            },
        ))
    }

    private fun showAppearance() {
        listDialog("Aparência", listOf(
            "Barra de endereço: ${if (store.barTop) "Em cima" else "Embaixo"}" to {
                choose("Barra de endereço", listOf("Embaixo", "Em cima"), if (store.barTop) 1 else 0) { i -> setBarTop(i == 1) }
            },
            "Abas: ${if (store.tabsHorizontal) "Fileira horizontal" else "Lista vertical (barra lateral)"}" to {
                choose("Abas", listOf("Lista vertical (barra lateral)", "Fileira horizontal"), if (store.tabsHorizontal) 1 else 0) { i -> setTabsHorizontal(i == 1) }
            },
            "Ícone do app: ${LizLogos.CHOICES.first { it.first == store.appIcon }.second}" to { chooseIcon() },
            "Cor do Liz (todos os espaços)" to { pickColor { c -> store.spaces.forEach { it.color = c }; updateBar(); invalidateSide(); scheduleSave() } },
        ))
    }

    private fun choose(title: String, opts: List<String>, sel: Int, cb: (Int) -> Unit) {
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle(title)
            .setSingleChoiceItems(opts.toTypedArray(), sel) { d, i -> d.dismiss(); cb(i) }
            .show()
    }

    private fun setBarTop(on: Boolean) { store.barTop = on; applyLayout(); updateBar(); scheduleSave() }
    private fun setTabsHorizontal(on: Boolean) { store.tabsHorizontal = on; applyLayout(); updateBar(); scheduleSave() }

    /** Grade com as prévias dos ícones (como em Configurações › Aparência › Mais ícones no PC). */
    private fun iconGrid(onPick: (String) -> Unit): GridLayout {
        val grid = GridLayout(this).apply { columnCount = 5 }
        val cells = mutableListOf<Pair<String, View>>()
        fun paint() = cells.forEach { (k, v) -> v.background = rounded(Colors.PANEL2, dp(14).toFloat(), if (k == store.appIcon) color() else null, dp(2)) }
        LizLogos.CHOICES.forEach { (key, name) ->
            val v = FrameLayout(this).apply {
                contentDescription = name
                addView(ImageView(context).apply { setImageDrawable(LizLogos.drawable(key)) }, FrameLayout.LayoutParams(dp(34), dp(34), Gravity.CENTER))
                setOnClickListener { onPick(key); paint() }
            }
            cells += key to v
            grid.addView(v, GridLayout.LayoutParams().apply { width = dp(50); height = dp(50); setMargins(dp(4), dp(6), dp(4), dp(6)) })
        }
        paint()
        return grid
    }

    private fun chooseIcon() {
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; setPadding(dp(12), dp(8), dp(12), 0) }
        box.addView(iconGrid { setAppIcon(it) })
        box.addView(text("O ícone pode levar alguns segundos para mudar na tela inicial.", size = 12f, color = Colors.MUTED, lines = 0).apply { gravity = Gravity.CENTER },
            lp(MATCH, WRAP).apply { topMargin = dp(8) })
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Ícone do app")
            .setView(box)
            .setPositiveButton("OK", null)
            .show()
    }

    /** Guarda o ícone escolhido; a troca de verdade é feita quando o Liz sai da tela (veja onStop),
     *  porque desligar o atalho por onde o app foi aberto faz o Android fechar a janela na hora. */
    private fun setAppIcon(key: String) {
        if (key == store.appIcon) return
        store.appIcon = key
        homeCube.colors = LizLogos.cubeColors(key)
        iconPending = true
        saveNow()
        toast("O ícone novo aparece na tela inicial quando você sair do Liz.")
    }

    private var iconPending = false

    private fun applyAppIcon() {
        if (!iconPending) return
        iconPending = false
        val key = store.appIcon
        val pm = packageManager
        pm.setComponentEnabledSetting(ComponentName(this, "$packageName.Icon_$key"),
            PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
        LizLogos.CHOICES.map { it.first }.filter { it != key }.forEach { k ->
            pm.setComponentEnabledSetting(ComponentName(this, "$packageName.Icon_$k"),
                PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
        }
    }

    override fun onStop() {
        super.onStop()
        if (!isChangingConfigurations) applyAppIcon()
    }

    private fun showIntro() {
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(dp(24), dp(20), dp(24), dp(8))
        }
        val cube = LizCubeView(this).apply { colors = LizLogos.cubeColors(store.appIcon) }
        box.addView(cube, lp(dp(72), dp(72)))
        cube.startLoop(300, 2000)
        box.addView(text("Bem-vindo ao Liz", size = 22f, bold = true).apply { gravity = Gravity.CENTER }, lp(WRAP, WRAP).apply { topMargin = dp(14) })
        box.addView(text("Escolha a cor do seu primeiro espaço, onde ficam a barra e as abas, e o ícone do app. Dá para mudar tudo depois em Configurações › Aparência.",
            size = 14f, color = Colors.MUTED, lines = 0).apply { gravity = Gravity.CENTER }, lp(MATCH, WRAP).apply { topMargin = dp(8) })

        fun label(s: String) = box.addView(text(s, size = 12f, color = Colors.MUTED, bold = true).apply { gravity = Gravity.CENTER }, lp(MATCH, WRAP).apply { topMargin = dp(14) })
        label("COR")
        val grid = GridLayout(this).apply { columnCount = 6 }
        val swatches = mutableListOf<Pair<Int, View>>()
        fun paintColors() = swatches.forEach { (col, v) -> v.background = oval(col, if (col == space().color) Colors.TEXT else null, dp(3)) }
        Colors.SPACE.forEach { (label, col) ->
            val v = View(this).apply {
                contentDescription = label
                setOnClickListener { space().color = col; cube.colors = cube.colors; paintColors(); updateBar(); invalidateSide() }
            }
            swatches += col to v
            grid.addView(v, GridLayout.LayoutParams().apply { width = dp(32); height = dp(32); setMargins(dp(5), dp(6), dp(5), dp(4)) })
        }
        paintColors()
        box.addView(grid, lp(WRAP, WRAP))

        fun segmented(opts: List<String>, sel: () -> Int, pick: (Int) -> Unit): LinearLayout {
            val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; background = rounded(Colors.PANEL2, dp(14).toFloat()); setPadding(dp(3), dp(3), dp(3), dp(3)) }
            val views = mutableListOf<TextView>()
            fun paint() = views.forEachIndexed { i, v -> v.background = if (i == sel()) rounded(color(), dp(11).toFloat()) else null }
            opts.forEachIndexed { i, s ->
                val v = text(s, size = 14f).apply { gravity = Gravity.CENTER; setPadding(dp(8), dp(9), dp(8), dp(9)); setOnClickListener { pick(i); paint() } }
                views += v
                row.addView(v, lp(0, WRAP, 1f))
            }
            paint()
            return row
        }
        label("BARRA DE ENDEREÇO")
        box.addView(segmented(listOf("Embaixo", "Em cima"), { if (store.barTop) 1 else 0 }) { setBarTop(it == 1) }, lp(MATCH, WRAP).apply { topMargin = dp(6) })
        label("ABAS")
        box.addView(segmented(listOf("Vertical", "Horizontal"), { if (store.tabsHorizontal) 1 else 0 }) { setTabsHorizontal(it == 1) }, lp(MATCH, WRAP).apply { topMargin = dp(6) })
        label("ÍCONE DO APP")
        box.addView(iconGrid { k -> setAppIcon(k); cube.colors = LizLogos.cubeColors(k) }, lp(WRAP, WRAP))

        val dialog = AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setView(ScrollView(this).apply { addView(box) })
            .setPositiveButton("Começar") { _, _ -> finishIntro() }
            .setOnCancelListener { finishIntro() }
            .setOnDismissListener { cube.stopLoop() }
            .show()
        dialog.setCanceledOnTouchOutside(false)
    }

    private fun finishIntro() {
        if (!store.firstRun) return
        store.firstRun = false
        updateBar(); invalidateSide(); saveNow()
    }

    // ---------- sincronização com o Liz do PC (Conta Mozilla) ----------

    private fun hexColor(c: Int) = String.format("#%06x", c and 0xFFFFFF)
    private fun parseColor(s: String?, fallback: Int): Int = runCatching {
        if (s != null && s.startsWith("#")) Color.parseColor(s) else fallback
    }.getOrDefault(fallback)

    /** O estado local no mesmo formato da coleção "lizspaces" do Liz para PC. */
    private fun collectSync(): Map<String, JSONObject> {
        val out = LinkedHashMap<String, JSONObject>()
        store.spaces.forEachIndexed { i, s ->
            out["s-" + s.id] = JSONObject().put("k", "space").put("name", s.name).put("color", hexColor(s.color)).put("order", i)
        }
        val usedFolders = HashSet<String>()
        store.tabs.forEachIndexed { i, t ->
            if (t.essential || !t.url.matches(Regex("^(https?|ftp|file):.*", RegexOption.IGNORE_CASE))) return@forEachIndexed
            val folder = store.folders.firstOrNull { it.id == t.folderId }
            out["t-" + t.id] = JSONObject().put("k", "tab").put("url", t.url).put("title", t.label).put("pinned", false)
                .put("space", t.spaceId).put("group", folder?.id ?: JSONObject.NULL).put("order", i)
            if (folder != null) usedFolders += folder.id
        }
        store.folders.filter { it.id in usedFolders }.forEach { f ->
            out["g-" + f.id] = JSONObject().put("k", "group").put("label", f.name).put("color", "purple").put("space", f.spaceId)
        }
        store.essentials.forEachIndexed { i, e ->
            if (!e.url.startsWith("http")) return@forEachIndexed
            out["t-" + e.id] = JSONObject().put("k", "tab").put("url", e.url).put("title", e.title).put("pinned", true)
                .put("space", JSONObject.NULL).put("group", JSONObject.NULL).put("order", i)
        }
        return out
    }

    /** Aplica o que mudou nos outros aparelhos (vale a mudança mais recente, como no PC). */
    private fun applySync(list: List<Triple<String, Boolean, JSONObject?>>) {
        applyingSync = true
        try {
            for ((id, deleted, it) in list.filter { it.first.startsWith("s-") }) {
                val sid = id.substring(2)
                if (sid == "novidades") continue
                val sp = store.spaces.firstOrNull { s -> s.id == sid }
                if (deleted) {
                    if (sp != null && store.spaces.size > 1) {
                        val other = store.spaces.first { s -> s !== sp }
                        store.tabs.filter { t -> t.spaceId == sp.id }.forEach { t -> t.spaceId = other.id }
                        store.folders.filter { f -> f.spaceId == sp.id }.forEach { f -> f.spaceId = other.id }
                        store.spaces.remove(sp)
                        if (store.currentSpaceId == sp.id) store.currentSpaceId = other.id
                    }
                } else if (it != null) {
                    if (sp == null) store.spaces += Space(sid, it.optString("name", "Espaço"), parseColor(it.optString("color"), Colors.ACCENT))
                    else { sp.name = it.optString("name", sp.name); sp.color = parseColor(it.optString("color"), sp.color) }
                }
            }
            val order = list.filter { it.first.startsWith("s-") && it.third != null }.associate { it.first.substring(2) to it.third!!.optInt("order", 99) }
            if (order.isNotEmpty()) store.spaces.sortBy { s -> order[s.id] ?: (store.spaces.indexOf(s) + 100) }

            val groups = list.filter { it.first.startsWith("g-") }.associate { it.first.substring(2) to it.third }
            fun folderFor(gid: String?, spaceId: String): String? {
                if (gid == null) return null
                store.folders.firstOrNull { f -> f.id == gid }?.let { f ->
                    groups[gid]?.optString("label")?.takeIf { l -> l.isNotBlank() }?.let { l -> f.name = l }
                    return f.id
                }
                store.folders += Folder(gid, spaceId, groups[gid]?.optString("label")?.ifBlank { null } ?: "Pasta")
                return gid
            }

            for ((id, deleted, it) in list.filter { it.first.startsWith("t-") }) {
                val sid = id.substring(2)
                val tab = store.tabs.firstOrNull { t -> t.id == sid && !t.essential }
                val ess = store.essentials.firstOrNull { e -> e.id == sid }
                if (deleted) {
                    if (tab != null) closeTab(tab)
                    if (ess != null) {
                        store.essentials.remove(ess)
                        store.tabs.firstOrNull { t -> t.id == ess.tabId }?.let { t -> if (t === current) { t.essential = false; t.spaceId = store.currentSpaceId } else closeTab(t) }
                    }
                    continue
                }
                if (it == null) continue
                val url = it.optString("url")
                if (!url.matches(Regex("^(https?|ftp|file):.*", RegexOption.IGNORE_CASE))) continue
                val title = it.optString("title").ifBlank { url }
                if (it.optBoolean("pinned")) {
                    if (tab != null) closeTab(tab)
                    if (ess != null) { ess.url = url; ess.title = title }
                    else store.essentials += Essential(url, title, null, sid)
                    continue
                }
                if (ess != null) {
                    store.essentials.remove(ess)
                    store.tabs.firstOrNull { t -> t.id == ess.tabId }?.let { t -> if (t !== current) closeTab(t) else { t.essential = false; t.spaceId = store.currentSpaceId } }
                }
                val spaceId = it.optString("space").takeIf { s -> store.spaces.any { sp -> sp.id == s } } ?: (tab?.spaceId ?: store.currentSpaceId)
                val gid = if (it.isNull("group")) null else it.optString("group").ifBlank { null }
                if (tab == null) {
                    val t = Tab(sid, spaceId, url, title)
                    t.folderId = folderFor(gid, spaceId)
                    t.lastUsed = 0
                    store.tabs += t
                } else {
                    tab.spaceId = spaceId
                    tab.folderId = folderFor(gid, spaceId)
                    if (url != tab.url && tab !== current) {
                        tab.url = url; tab.title = title; tab.state = null
                        tab.session?.loadUri(url)
                    }
                }
            }
            // pastas vazias que o outro aparelho apagou
            list.filter { it.first.startsWith("g-") && it.second }.forEach { (id, _, _) ->
                val gid = id.substring(2)
                if (store.tabs.none { t -> t.folderId == gid }) store.folders.removeAll { f -> f.id == gid }
            }
            if (current != null && store.tabs.none { t -> t === current }) { current = null; selectTab(spaceTabs().lastOrNull()) }
            updateBar(); renderSide(); invalidateSide()
            saveNow()
        } finally { applyingSync = false }
    }

    private val syncRunnable = Runnable { runSync(null) }
    private fun syncSoon(delay: Long) {
        if (!::sync.isInitialized || !sync.signedIn) return
        handler.removeCallbacks(syncRunnable); handler.postDelayed(syncRunnable, delay)
    }

    /** Busca mudanças dos outros aparelhos a cada minuto enquanto o Liz está aberto. */
    private val syncTick = object : Runnable {
        override fun run() {
            if (sync.signedIn && hasWindowFocus()) runSync(null)
            handler.postDelayed(this, 60_000)
        }
    }

    private fun runSync(done: ((String?) -> Unit)?) {
        sync.sync({ applySync(it) }, { collectSync() }) { err ->
            if (tabsScreen.visibility == View.VISIBLE) renderTabsScreen()
            done?.invoke(err)
        }
    }

    override fun onResume() {
        super.onResume()
        if (::sync.isInitialized) syncSoon(1_500)
    }

    private fun startLogin() {
        val url = sync.beginLogin()
        loginTab = createTab(url)
    }

    private fun finishLogin(url: String) {
        handler.post {
            loginTab?.let { t -> if (store.tabs.contains(t)) closeTab(t) }
            loginTab = null
            toast("Conectando à Conta Mozilla…")
            sync.finishLogin(url) { err ->
                if (err != null) {
                    AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                        .setTitle("Não foi possível entrar").setMessage(err).setPositiveButton("OK", null).show()
                } else toast("Conta conectada: ${sync.email ?: ""}")
            }
        }
    }

    private fun showAccount() {
        if (!sync.signedIn) {
            AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Conta Mozilla")
                .setMessage("Entre com a mesma Conta Mozilla (Firefox) usada no Liz do computador para sincronizar espaços, pastas, abas e Essenciais, e ver as abas dos outros aparelhos.\n\nOs dados vão criptografados de ponta a ponta para o servidor do Firefox Sync; nem a Mozilla nem o Liz conseguem lê-los.")
                .setPositiveButton("Entrar") { _, _ -> startLogin() }
                .setNegativeButton("Agora não", null)
                .show()
            return
        }
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(22), dp(8), dp(22), 0) }
        val last = if (sync.lastSync == 0L) "ainda não" else android.text.format.DateUtils.getRelativeTimeSpanString(sync.lastSync).toString()
        box.addView(text(sync.email ?: "Conta conectada", size = 16f, bold = true))
        box.addView(text("Último sync: $last" + (sync.lastError?.let { "\n$it" } ?: ""), size = 13f, color = Colors.MUTED, lines = 0), lp(MATCH, WRAP).apply { topMargin = dp(4); bottomMargin = dp(8) })
        fun option(label: String, on: Boolean, set: (Boolean) -> Unit) = box.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(6), 0, dp(6))
            addView(text(label, size = 15f, lines = 2), lp(0, WRAP, 1f))
            addView(Switch(context).apply { isChecked = on; setOnCheckedChangeListener { _, v -> set(v); sync.saveOptions() } })
        })
        option("Espaços, pastas, abas e Essenciais", sync.syncSpaces) { sync.syncSpaces = it }
        option("Abas dos outros aparelhos", sync.syncDevices) { sync.syncDevices = it }
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Conta Mozilla")
            .setView(box)
            .setPositiveButton("Sincronizar agora") { _, _ ->
                toast("Sincronizando…")
                runSync { err -> toast(err ?: "Sincronizado") }
            }
            .setNeutralButton("Sair da conta") { _, _ ->
                AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                    .setTitle("Sair da Conta Mozilla?")
                    .setMessage("As abas e espaços continuam neste aparelho; só param de sincronizar.")
                    .setPositiveButton("Sair") { _, _ -> sync.signOut(); toast("Você saiu da conta") }
                    .setNegativeButton("Cancelar", null).show()
            }
            .setNegativeButton("Fechar", null)
            .show()
    }

    private fun renderDevicesSection(c: Int) {
        if (!sync.signedIn) {
            tabsContent.addView(text("Entre na Conta Mozilla (Configurações › Conta Mozilla) para ver as abas do Liz do computador e dos outros aparelhos.",
                color = Colors.MUTED, lines = 0).apply { setPadding(dp(8), dp(24), dp(8), dp(8)) })
            return
        }
        if (sync.devices.isEmpty()) {
            tabsContent.addView(text(if (sync.busy) "Sincronizando…" else "Nenhuma aba de outro aparelho ainda.", color = Colors.MUTED, lines = 0).apply { setPadding(dp(8), dp(24), dp(8), dp(8)) })
            return
        }
        sync.devices.forEach { d ->
            tabsContent.addView(LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(6), dp(12), dp(6), dp(6))
                addView(iconView(if (d.type == "mobile") Icon.TABS else Icon.DESKTOP, 18, c), lp(dp(18), dp(18)).apply { marginEnd = dp(8) })
                addView(text(d.name, size = 15f, bold = true), lp(0, WRAP, 1f))
                addView(text(d.tabs.size.toString(), size = 12f, color = Colors.MUTED))
            })
            d.tabs.take(50).forEach { (title, url) ->
                tabsContent.addView(LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                    setPadding(dp(14), dp(8), dp(8), dp(8))
                    addView(icons.view(url, title, 20, c), lp(dp(20), dp(20)).apply { marginEnd = dp(12) })
                    val col = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
                    col.addView(text(title, size = 14f))
                    col.addView(text(hostOf(url), size = 12f, color = Colors.MUTED))
                    addView(col, lp(0, WRAP, 1f))
                    setOnClickListener { closeTabsScreen(); createTab(url) }
                })
            }
        }
    }

    // ---------- histórico e salvamento ----------

    private fun addHistory(url: String, title: String) {
        if (!url.startsWith("http")) return
        val last = store.history.lastOrNull()
        if (last != null && last.url == url) { last.title = title; last.time = System.currentTimeMillis() }
        else store.history += HistoryEntry(url, title, System.currentTimeMillis())
        scheduleSave()
    }

    private val saveRunnable = Runnable { saveNow() }
    private fun scheduleSave() {
        handler.removeCallbacks(saveRunnable); handler.postDelayed(saveRunnable, 1500)
        if (!applyingSync && ::sync.isInitialized && sync.signedIn) syncSoon(5_000)
    }
    private fun saveNow() {
        handler.removeCallbacks(saveRunnable)
        runCatching { store.save(); store.saveHistory() }
    }

    // ---------- utilidades ----------

    private fun listDialog(title: String, items: List<Pair<String, Action>>) {
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle(title)
            .setItems(items.map { it.first }.toTypedArray()) { _, i -> items[i].second() }
            .show()
    }

    private fun askText(title: String, hint: String, value: String, ok: (String) -> Unit) {
        val input = EditText(this).apply { this.hint = hint; setText(value); setSingleLine(); selectAll() }
        val box = FrameLayout(this).apply { setPadding(dp(20), dp(8), dp(20), 0); addView(input) }
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle(title).setView(box)
            .setPositiveButton("OK") { _, _ -> ok(input.text.toString()) }
            .setNegativeButton("Cancelar", null)
            .show()
        input.requestFocus()
    }

    private fun pickColor(cb: (Int) -> Unit) {
        listDialog("Cor", Colors.SPACE.map { (name, c) -> name to { cb(c) } })
    }

    private fun copy(s: String, msg: String) {
        (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("Liz", s))
        toast(msg)
    }

    private fun share(url: String, title: String) {
        val i = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, url)
            putExtra(Intent.EXTRA_SUBJECT, title)
        }
        startActivity(Intent.createChooser(i, "Compartilhar"))
    }

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_SHORT).show()

    private fun showKeyboard(v: View) {
        v.post { (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager).showSoftInput(v, 0) }
    }

    private fun hideKeyboard(v: View) {
        (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager).hideSoftInputFromWindow(v.windowToken, 0)
    }
}
