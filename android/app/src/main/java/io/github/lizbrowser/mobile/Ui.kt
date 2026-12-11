package io.github.lizbrowser.mobile

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView

object Colors {
    const val BG = 0xFF1D1A24.toInt()
    const val PANEL = 0xFF26222F.toInt()
    const val PANEL2 = 0xFF332D40.toInt()
    const val TEXT = 0xFFEDE9F5.toInt()
    const val MUTED = 0xFF9D95AD.toInt()
    const val ACCENT = 0xFFA855F7.toInt()

    val SPACE = listOf(
        "Roxo" to 0xFFA855F7.toInt(),
        "Lilás" to 0xFFC48CFF.toInt(),
        "Rosa" to 0xFFEC4899.toInt(),
        "Vermelho" to 0xFFEF4444.toInt(),
        "Laranja" to 0xFFF97316.toInt(),
        "Amarelo" to 0xFFEAB308.toInt(),
        "Verde" to 0xFF22C55E.toInt(),
        "Ciano" to 0xFF06B6D4.toInt(),
        "Azul" to 0xFF3B82F6.toInt(),
        "Prata" to 0xFF94A3B8.toInt(),
        "Cinza" to 0xFF6B7280.toInt(),
        "Preto" to 0xFF111111.toInt(),
    )

    fun alpha(c: Int, a: Int) = Color.argb(a, Color.red(c), Color.green(c), Color.blue(c))
}

fun Context.dp(v: Number): Int = (v.toFloat() * resources.displayMetrics.density + 0.5f).toInt()

fun rounded(color: Int, radius: Float, strokeColor: Int? = null, strokeWidth: Int = 0) =
    GradientDrawable().apply {
        setColor(color)
        cornerRadius = radius
        if (strokeColor != null) setStroke(strokeWidth, strokeColor)
    }

fun oval(color: Int, strokeColor: Int? = null, strokeWidth: Int = 0) = GradientDrawable().apply {
    shape = GradientDrawable.OVAL
    setColor(color)
    if (strokeColor != null) setStroke(strokeWidth, strokeColor)
}

fun Context.text(
    s: CharSequence, size: Float = 15f, color: Int = Colors.TEXT, bold: Boolean = false, lines: Int = 1
) = TextView(this).apply {
    text = s
    setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
    setTextColor(color)
    if (bold) typeface = Typeface.DEFAULT_BOLD
    if (lines > 0) { maxLines = lines; ellipsize = TextUtils.TruncateAt.END }
}

/** Botão redondo só com um símbolo. */
fun Context.iconButton(symbol: String, sizeDp: Int = 40, textSp: Float = 20f, onClick: (View) -> Unit) =
    TextView(this).apply {
        text = symbol
        gravity = Gravity.CENTER
        setTextColor(Colors.TEXT)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, textSp)
        layoutParams = LinearLayout.LayoutParams(dp(sizeDp), dp(sizeDp))
        background = android.graphics.drawable.RippleDrawable(
            android.content.res.ColorStateList.valueOf(Colors.alpha(Color.WHITE, 40)), null, oval(Color.WHITE)
        )
        isClickable = true
        setOnClickListener(onClick)
    }

fun lp(w: Int, h: Int, weight: Float = 0f) = LinearLayout.LayoutParams(w, h, weight)
const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT

fun View.margins(l: Int = 0, t: Int = 0, r: Int = 0, b: Int = 0): View {
    (layoutParams as? ViewGroup.MarginLayoutParams)?.setMargins(l, t, r, b)
    return this
}

fun hostOf(url: String): String = runCatching { android.net.Uri.parse(url).host ?: "" }.getOrDefault("")
    .removePrefix("www.")

/** Converte o que foi digitado num endereço, ou devolve null se for uma pesquisa. */
fun toUrl(input: String): String? {
    val s = input.trim()
    if (s.isEmpty()) return null
    if (Regex("^[a-zA-Z][a-zA-Z0-9+.-]*:").containsMatchIn(s) &&
        (s.contains("://") || s.startsWith("about:") || s.startsWith("data:") || s.startsWith("view-source:"))) return s
    if (s.contains(' ')) return null
    if (s.startsWith("localhost") || Regex("^\\d{1,3}(\\.\\d{1,3}){3}(:\\d+)?(/.*)?$").matches(s)) return "http://$s"
    if (Regex("^[^/]+\\.[a-zA-Z]{2,}(:\\d+)?(/.*)?$").matches(s)) return "https://$s"
    return null
}
