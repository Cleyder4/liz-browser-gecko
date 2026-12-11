package io.github.lizbrowser.mobile

import android.content.Context
import android.graphics.Canvas
import android.graphics.ColorFilter
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.drawable.Drawable
import android.widget.ImageView
import androidx.core.graphics.PathParser

/** Ícones de traço (24x24, no estilo Material) desenhados por código, sem emoji. */
object Icon {
    const val BACK = "M20,11H7.83l5.59,-5.59L12,4l-8,8 8,8 1.41,-1.41L7.83,13H20v-2z"
    const val FORWARD = "M12,4l-1.41,1.41L16.17,11H4v2h12.17l-5.58,5.59L12,20l8,-8z"
    const val RELOAD = "M17.65,6.35C16.2,4.9 14.21,4 12,4c-4.42,0 -7.99,3.58 -7.99,8s3.57,8 7.99,8c3.73,0 6.84,-2.55 7.73,-6h-2.08c-0.82,2.33 -3.04,4 -5.65,4 -3.31,0 -6,-2.69 -6,-6s2.69,-6 6,-6c1.66,0 3.14,0.69 4.22,1.78L13,11h7V4l-2.35,2.35z"
    const val CLOSE = "M19,6.41L17.59,5 12,10.59 6.41,5 5,6.41 10.59,12 5,17.59 6.41,19 12,13.41 17.59,19 19,17.59 13.41,12z"
    const val SHARE = "M18,16.08c-0.76,0 -1.44,0.3 -1.96,0.77L8.91,12.7c0.05,-0.23 0.09,-0.46 0.09,-0.7s-0.04,-0.47 -0.09,-0.7l7.05,-4.11c0.54,0.5 1.25,0.81 2.04,0.81 1.66,0 3,-1.34 3,-3s-1.34,-3 -3,-3 -3,1.34 -3,3c0,0.24 0.04,0.47 0.09,0.7L8.04,9.81C7.5,9.31 6.79,9 6,9c-1.66,0 -3,1.34 -3,3s1.34,3 3,3c0.79,0 1.5,-0.31 2.04,-0.81l7.12,4.16c-0.05,0.21 -0.08,0.43 -0.08,0.65 0,1.61 1.31,2.92 2.92,2.92 1.61,0 2.92,-1.31 2.92,-2.92s-1.31,-2.92 -2.92,-2.92z"
    const val STAR = "M12,17.27L18.18,21l-1.64,-7.03L22,9.24l-7.19,-0.61L12,2 9.19,8.63 2,9.24l5.46,4.73L5.82,21z"
    const val STAR_OUTLINE = "M22,9.24l-7.19,-0.62L12,2 9.19,8.63 2,9.24l5.46,4.73L5.82,21 12,17.27 18.18,21l-1.63,-7.03L22,9.24zM12,15.4l-3.76,2.27 1,-4.28 -3.32,-2.88 4.38,-0.38L12,6.1l1.71,4.04 4.38,0.38 -3.32,2.88 1,4.28L12,15.4z"
    const val PIN = "M16,9V4l1,0c0.55,0 1,-0.45 1,-1v0c0,-0.55 -0.45,-1 -1,-1H7C6.45,2 6,2.45 6,3v0c0,0.55 0.45,1 1,1l1,0v5c0,1.66 -1.34,3 -3,3h0v2h5.97v7l1,1l1,-1v-7H19v-2h0C17.34,12 16,10.66 16,9z"
    const val HISTORY = "M13,3c-4.97,0 -9,4.03 -9,9H1l3.89,3.89 0.07,0.14L9,12H6c0,-3.87 3.13,-7 7,-7s7,3.13 7,7 -3.13,7 -7,7c-1.93,0 -3.68,-0.79 -4.94,-2.06l-1.42,1.42C8.27,19.99 10.51,21 13,21c4.97,0 9,-4.03 9,-9s-4.03,-9 -9,-9zM12,8v5l4.28,2.54 0.72,-1.21 -3.5,-2.08V8H12z"
    const val DOWNLOAD = "M19,9h-4V3H9v6H5l7,7 7,-7zM5,18v2h14v-2H5z"
    const val SEARCH = "M15.5,14h-0.79l-0.28,-0.27C15.41,12.59 16,11.11 16,9.5 16,5.91 13.09,3 9.5,3S3,5.91 3,9.5 5.91,16 9.5,16c1.61,0 3.09,-0.59 4.23,-1.57l0.27,0.28v0.79l5,4.99L20.49,19l-4.99,-5zM9.5,14C7.01,14 5,11.99 5,9.5S7.01,5 9.5,5 14,7.01 14,9.5 11.99,14 9.5,14z"
    const val DESKTOP = "M21,2H3c-1.1,0 -2,0.9 -2,2v12c0,1.1 0.9,2 2,2h7v2H8v2h8v-2h-2v-2h7c1.1,0 2,-0.9 2,-2V4c0,-1.1 -0.9,-2 -2,-2zM21,16H3V4h18v12z"
    const val SETTINGS = "M19.14,12.94c0.04,-0.3 0.06,-0.61 0.06,-0.94c0,-0.32 -0.02,-0.64 -0.07,-0.94l2.03,-1.58c0.18,-0.14 0.23,-0.41 0.12,-0.61l-1.92,-3.32c-0.12,-0.22 -0.37,-0.29 -0.59,-0.22l-2.39,0.96c-0.5,-0.38 -1.03,-0.7 -1.62,-0.94L14.4,2.81c-0.04,-0.24 -0.24,-0.41 -0.48,-0.41h-3.84c-0.24,0 -0.43,0.17 -0.47,0.41L9.25,5.35C8.66,5.59 8.12,5.92 7.63,6.29L5.24,5.33c-0.22,-0.08 -0.47,0 -0.59,0.22L2.74,8.87C2.62,9.08 2.66,9.34 2.86,9.48l2.03,1.58C4.84,11.36 4.8,11.69 4.8,12s0.02,0.64 0.07,0.94l-2.03,1.58c-0.18,0.14 -0.23,0.41 -0.12,0.61l1.92,3.32c0.12,0.22 0.37,0.29 0.59,0.22l2.39,-0.96c0.5,0.38 1.03,0.7 1.62,0.94l0.36,2.54c0.05,0.24 0.24,0.41 0.48,0.41h3.84c0.24,0 0.44,-0.17 0.47,-0.41l0.36,-2.54c0.59,-0.24 1.13,-0.56 1.62,-0.94l2.39,0.96c0.22,0.08 0.47,0 0.59,-0.22l1.92,-3.32c0.12,-0.22 0.07,-0.47 -0.12,-0.61L19.14,12.94zM12,15.6c-1.98,0 -3.6,-1.62 -3.6,-3.6s1.62,-3.6 3.6,-3.6s3.6,1.62 3.6,3.6S13.98,15.6 12,15.6z"
    const val EXIT = "M14.59,8L12,10.59 9.41,8 8,9.41 10.59,12 8,14.59 9.41,16 12,13.41 14.59,16 16,14.59 13.41,12 16,9.41 14.59,8zM12,2C6.47,2 2,6.47 2,12s4.47,10 10,10 10,-4.47 10,-10S17.53,2 12,2zM12,20c-4.41,0 -8,-3.59 -8,-8s3.59,-8 8,-8 8,3.59 8,8 -3.59,8 -8,8z"
    const val EXTENSION = "M20.5,11H19V7c0,-1.1 -0.9,-2 -2,-2h-4V3.5C13,2.12 11.88,1 10.5,1S8,2.12 8,3.5V5H4c-1.1,0 -1.99,0.9 -1.99,2v3.8H3.5c1.49,0 2.7,1.21 2.7,2.7s-1.21,2.7 -2.7,2.7H2V20c0,1.1 0.9,2 2,2h3.8v-1.5c0,-1.49 1.21,-2.7 2.7,-2.7 1.49,0 2.7,1.21 2.7,2.7V22H17c1.1,0 2,-0.9 2,-2v-4h1.5c1.38,0 2.5,-1.12 2.5,-2.5S21.88,11 20.5,11z"
    const val ADD = "M19,13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"
    const val MORE = "M12,8c1.1,0 2,-0.9 2,-2s-0.9,-2 -2,-2 -2,0.9 -2,2 0.9,2 2,2zM12,10c-1.1,0 -2,0.9 -2,2s0.9,2 2,2 2,-0.9 2,-2 -0.9,-2 -2,-2zM12,16c-1.1,0 -2,0.9 -2,2s0.9,2 2,2 2,-0.9 2,-2 -0.9,-2 -2,-2z"
    const val DROP = "M7,10l5,5 5,-5z"
    const val LAYERS = "M11.99,18.54l-7.37,-5.73L3,14.07l9,7 9,-7 -1.63,-1.27 -7.38,5.74zM12,16l7.36,-5.73L21,9l-9,-7 -9,7 1.63,1.27L12,16z"
    const val FOLDER = "M10,4H4c-1.1,0 -1.99,0.9 -1.99,2L2,18c0,1.1 0.9,2 2,2h16c1.1,0 2,-0.9 2,-2V8c0,-1.1 -0.9,-2 -2,-2h-8l-2,-2z"
    const val CLOUD = "M19.35,10.04C18.67,6.59 15.64,4 12,4 9.11,4 6.6,5.64 5.35,8.04 2.34,8.36 0,10.91 0,14c0,3.31 2.69,6 6,6h13c2.76,0 5,-2.24 5,-5 0,-2.64 -2.05,-4.78 -4.65,-4.96z"
    const val PALETTE = "M12,3c-4.97,0 -9,4.03 -9,9s4.03,9 9,9c0.83,0 1.5,-0.67 1.5,-1.5 0,-0.39 -0.15,-0.74 -0.39,-1.01 -0.23,-0.26 -0.38,-0.61 -0.38,-0.99 0,-0.83 0.67,-1.5 1.5,-1.5H16c2.76,0 5,-2.24 5,-5 0,-4.42 -4.03,-8 -9,-8zM6.5,12c-0.83,0 -1.5,-0.67 -1.5,-1.5S5.67,9 6.5,9 8,9.67 8,10.5 7.33,12 6.5,12zM9.5,8C8.67,8 8,7.33 8,6.5S8.67,5 9.5,5s1.5,0.67 1.5,1.5S10.33,8 9.5,8zM14.5,8c-0.83,0 -1.5,-0.67 -1.5,-1.5S13.67,5 14.5,5s1.5,0.67 1.5,1.5S15.33,8 14.5,8zM17.5,12c-0.83,0 -1.5,-0.67 -1.5,-1.5S16.67,9 17.5,9s1.5,0.67 1.5,1.5 -0.67,1.5 -1.5,1.5z"
    const val TABS = "M4,4h7v7H4zM13,4h7v7h-7zM4,13h7v7H4zM13,13h7v7h-7z"
    const val LOCK = "M18,8h-1V6c0,-2.76 -2.24,-5 -5,-5S7,3.24 7,6v2H6c-1.1,0 -2,0.9 -2,2v10c0,1.1 0.9,2 2,2h12c1.1,0 2,-0.9 2,-2V10c0,-1.1 -0.9,-2 -2,-2zM12,17c-1.1,0 -2,-0.9 -2,-2s0.9,-2 2,-2 2,0.9 2,2 -0.9,2 -2,2zM15.1,8H8.9V6c0,-1.71 1.39,-3.1 3.1,-3.1 1.71,0 3.1,1.39 3.1,3.1v2z"
    const val SHIELD = "M12,1L3,5v6c0,5.55 3.84,10.74 9,12 5.16,-1.26 9,-6.45 9,-12V5l-9,-4z"

    private val cache = HashMap<String, Path>()
    fun path(d: String): Path = cache.getOrPut(d) { PathParser.createPathFromPathData(d) }
}

/** Desenha um ícone de [Icon] na cor pedida, ocupando a área toda. */
class IconDrawable(private val d: String, color: Int) : Drawable() {
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color; style = Paint.Style.FILL }
    private val m = Matrix()
    private val p = Path()
    var color: Int
        get() = paint.color
        set(v) { paint.color = v; invalidateSelf() }

    override fun draw(canvas: Canvas) {
        val b = bounds
        val s = minOf(b.width(), b.height()) / 24f
        m.reset()
        m.postScale(s, s)
        m.postTranslate(b.left + (b.width() - 24 * s) / 2, b.top + (b.height() - 24 * s) / 2)
        p.reset()
        Icon.path(d).transform(m, p)
        canvas.drawPath(p, paint)
    }
    override fun setAlpha(alpha: Int) { paint.alpha = alpha; invalidateSelf() }
    override fun setColorFilter(cf: ColorFilter?) { paint.colorFilter = cf; invalidateSelf() }
    @Deprecated("Deprecated in Java")
    override fun getOpacity() = PixelFormat.TRANSLUCENT
}

fun Context.iconView(d: String, sizeDp: Int, color: Int = Colors.TEXT) = ImageView(this).apply {
    setImageDrawable(IconDrawable(d, color))
    layoutParams = lp(dp(sizeDp), dp(sizeDp))
}

/** Os ícones do Liz (iguais aos do PC): cubo, cubo LGBTQIAPN+ e os bichinhos em pixel art. */
object LizLogos {
    val CUBE = intArrayOf(0xFFC48CFF.toInt(), 0xFFA971EC.toInt(), 0xFF8F56DA.toInt(), 0xFFA971EC.toInt(), 0xFF8F56DA.toInt(),
        0xFF753BC8.toInt(), 0xFF8F56DA.toInt(), 0xFF753BC8.toInt(), 0xFF5B21B6.toInt())
    val PRIDE = intArrayOf(0xFFE40303.toInt(), 0xFFFF8C00.toInt(), 0xFFFFED00.toInt(), 0xFF008026.toInt(), 0xFF24408E.toInt(),
        0xFF732982.toInt(), 0xFF5BCEFA.toInt(), 0xFFF5A9B8.toInt(), 0xFFFFFFFF.toInt())

    class Pixel(val colors: Map<Char, Int>, val px: List<String>)
    private fun c(s: String) = android.graphics.Color.parseColor(s)
    val PIXELS = mapOf(
        "frog" to Pixel(mapOf('g' to c("#4ade80"), 'l' to c("#bbf7d0"), 'w' to c("#ffffff"), 'k' to c("#111827"), 'p' to c("#f9a8d4")),
            listOf("................", "..gggg....gggg..", ".gwwwkg..gkwwwg.", ".gwwwkg..gkwwwg.", ".gggggggggggggg.", "gggggggggggggggg", "ggpggggggggggpgg", "ggggkkkkkkkkgggg", ".gggggggggggggg.", "..gggggggggggg..", "..gllllllllllg..", ".ggllllllllllgg.", ".gggggggggggggg.", "gg.gg......gg.gg", "................", "................")),
        "cat" to Pixel(mapOf('o' to c("#fb923c"), 'd' to c("#c2410c"), 'p' to c("#f9a8d4"), 'w' to c("#fff7ed"), 'k' to c("#111827")),
            listOf("................", ".o............o.", ".oo..........oo.", ".opo........opo.", ".oppooooooooppo.", ".oooodoooodoooo.", "oooooooooooooooo", "ooowkoooooowkooo", "ooowkoooooowkooo", "oooooooppooooooo", "wwoooookkoooooww", "ooooowwwwwwooooo", ".oooowwwwwwoooo.", "..oooooooooooo..", "................", "................")),
        "dog" to Pixel(mapOf('b' to c("#c2803c"), 'd' to c("#78350f"), 'w' to c("#fef3c7"), 'k' to c("#111827"), 'p' to c("#f472b6")),
            listOf("................", "..dd........dd..", ".dddbbbbbbbbddd.", ".ddbbbbbbbbbbdd.", ".ddbbbbbbbbbbdd.", ".ddbkbbbbbbkbdd.", ".ddbbbbbbbbbbdd.", ".dd.bbwwwwbb.dd.", ".dd.bwwkkwwb.dd.", "....bwwwwwwb....", "....bbwppwbb....", ".....bbppbb.....", "......bbbb......", "................", "................", "................")),
    )

    /** chave, nome, alias no AndroidManifest */
    val CHOICES = listOf("cube" to "Cubo", "pride" to "Cubo LGBTQIAPN+", "frog" to "Sapinho", "cat" to "Gatinho", "dog" to "Cachorrinho")

    /** Cores do cubo animado para o ícone escolhido (os bichinhos usam o cubo roxo). */
    fun cubeColors(key: String) = if (key == "pride") PRIDE else CUBE

    /** Prévia estática de qualquer ícone. */
    fun drawable(key: String): Drawable = PIXELS[key]?.let { PixelDrawable(it) } ?: CubeDrawable(cubeColors(key))

    /** Nove tons da cor de um espaço, do claro (canto de cima) ao escuro (canto de baixo), como o cubo do logo. */
    fun shades(color: Int): IntArray {
        val steps = floatArrayOf(0.35f, 0.18f, 0f, 0.18f, 0f, -0.18f, 0f, -0.18f, -0.36f)
        return IntArray(9) { k ->
            val t = steps[k]
            if (t >= 0) androidx.core.graphics.ColorUtils.blendARGB(color, 0xFFFFFFFF.toInt(), t)
            else androidx.core.graphics.ColorUtils.blendARGB(color, 0xFF000000.toInt(), -t)
        }
    }
}

class CubeDrawable(private val colors: IntArray) : Drawable() {
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val r = RectF()
    override fun draw(canvas: Canvas) {
        val b = bounds
        val size = minOf(b.width(), b.height()).toFloat()
        val step = size * 21f / 64f
        val cell = size * 18f / 64f
        val ox = b.left + (b.width() - size) / 2 + size * 2f / 64f
        val oy = b.top + (b.height() - size) / 2 + size * 2f / 64f
        for (k in 0 until 9) {
            paint.color = colors[k]
            r.set(ox + (k % 3) * step, oy + (k / 3) * step, ox + (k % 3) * step + cell, oy + (k / 3) * step + cell)
            canvas.drawRoundRect(r, cell * 0.22f, cell * 0.22f, paint)
        }
    }
    override fun setAlpha(alpha: Int) { paint.alpha = alpha }
    override fun setColorFilter(cf: ColorFilter?) { paint.colorFilter = cf }
    @Deprecated("Deprecated in Java")
    override fun getOpacity() = PixelFormat.TRANSLUCENT
}

class PixelDrawable(private val icon: LizLogos.Pixel) : Drawable() {
    private val paint = Paint()
    override fun draw(canvas: Canvas) {
        val b = bounds
        val n = icon.px.size
        val s = minOf(b.width(), b.height()) / n.toFloat()
        val ox = b.left + (b.width() - s * n) / 2
        val oy = b.top + (b.height() - s * n) / 2
        icon.px.forEachIndexed { y, row ->
            row.forEachIndexed { x, ch ->
                val c = icon.colors[ch] ?: return@forEachIndexed
                paint.color = c
                canvas.drawRect(ox + x * s, oy + y * s, ox + (x + 1) * s + 0.5f, oy + (y + 1) * s + 0.5f, paint)
            }
        }
    }
    override fun setAlpha(alpha: Int) { paint.alpha = alpha }
    override fun setColorFilter(cf: ColorFilter?) { paint.colorFilter = cf }
    @Deprecated("Deprecated in Java")
    override fun getOpacity() = PixelFormat.TRANSLUCENT
}
