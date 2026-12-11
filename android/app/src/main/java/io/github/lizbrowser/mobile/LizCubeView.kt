package io.github.lizbrowser.mobile

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.os.SystemClock
import android.provider.Settings
import android.view.View
import android.view.animation.PathInterpolator
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

/**
 * O cubo do Liz como um cubo mágico: uma fileira ou coluna gira uma casa (a peça que sai de
 * um lado entra pelo outro), embaralha alguns movimentos e depois desfaz até voltar resolvido.
 * Mesma lógica do cubo da introdução e das novidades do Liz Gecko para PC (liz-notes.js).
 *
 * O tempo é contado pelo relógio, e não pelo ValueAnimator, para que "remover animações" do
 * Android só deixe o cubo mais lento (como no PC) em vez de parar.
 */
class LizCubeView(ctx: Context) : View(ctx) {

    var colors: IntArray = LizLogos.CUBE.copyOf()
        set(v) { field = v.copyOf(); cur = v.copyOf(); invalidate() }
    private var cur = colors.copyOf()

    /** [coluna?, índice, sentido] */
    private class Move(val col: Boolean, val n: Int, val d: Int)
    private sealed class Step {
        class Turn(val m: Move) : Step()
        class Wait(val ms: Long) : Step()
    }

    private val queue = ArrayDeque<Step>()
    private var active: Move? = null
    private var activeStart = 0L
    private var waitUntil = 0L
    private var looping = false
    private var assembleStart = 0L
    private val assembleFrom = Array(9) { floatArrayOf(0f, 0f, 0f) }

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val rect = RectF()
    private val ease = PathInterpolator(0.6f, 0f, 0.3f, 1f)

    /** "Remover animações" do sistema: o cubo continua, só que mais devagar. */
    private val slow: Float by lazy {
        val scale = runCatching { Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) }.getOrDefault(1f)
        if (scale == 0f) 2.5f else 1f
    }
    private val turnMs get() = (420 * slow).toLong()

    /** Gira para sempre: embaralha 4 camadas, espera e desfaz (como o cubo das novidades do PC). */
    fun startLoop(delayMs: Long = 600, every: Long = 2600) {
        if (looping) return
        looping = true
        loopPause = every / 1800f
        if (queue.isEmpty() && active == null) queue.addLast(Step.Wait(delayMs))
        kick()
    }
    private var loopPause = 1f

    fun stopLoop() { looping = false }

    /** Algumas voltas rápidas e volta ao lugar (ao tocar ou trocar de espaço). */
    fun burst(turns: Int = 2) {
        if (queue.isNotEmpty() || active != null) return
        val ms = moves(turns)
        ms.forEach { queue.addLast(Step.Turn(it)); queue.addLast(Step.Wait(90)) }
        ms.asReversed().forEach { queue.addLast(Step.Turn(Move(it.col, it.n, -it.d))); queue.addLast(Step.Wait(90)) }
        kick()
    }

    /** As peças chegam voando de vários lados e se montam no cubo (abertura do app). */
    fun assemble() {
        val r = Random(SystemClock.uptimeMillis())
        for (k in 0 until 9) {
            val a = r.nextFloat() * Math.PI.toFloat() * 2
            val dist = 2.2f + r.nextFloat() * 1.6f
            assembleFrom[k][0] = cos(a) * dist
            assembleFrom[k][1] = sin(a) * dist
            assembleFrom[k][2] = r.nextFloat() * 540f - 270f
        }
        assembleStart = SystemClock.uptimeMillis()
        kick()
    }

    private fun moves(n: Int): List<Move> {
        val out = mutableListOf<Move>()
        while (out.size < n) {
            val m = Move(Random.nextBoolean(), Random.nextInt(3), if (Random.nextBoolean()) 1 else -1)
            val last = out.lastOrNull()
            if (last != null && last.col == m.col && last.n == m.n) continue
            out += m
        }
        return out
    }

    private fun enqueueLoopRound() {
        val ms = moves(4)
        val p = loopPause * slow
        ms.forEach { queue.addLast(Step.Turn(it)); queue.addLast(Step.Wait((160 * p).toLong())) }
        queue.addLast(Step.Wait((900 * p).toLong()))
        ms.asReversed().forEach { queue.addLast(Step.Turn(Move(it.col, it.n, -it.d))); queue.addLast(Step.Wait((160 * p).toLong())) }
        queue.addLast(Step.Wait((1700 * p).toLong()))
    }

    private fun kick() { removeCallbacks(tick); postInvalidateOnAnimation() }
    private val tick = Runnable { invalidate() }

    /** Avança a fila; devolve true se precisa de outro quadro já. */
    private fun advance(now: Long): Boolean {
        active?.let { m ->
            if (now - activeStart >= turnMs) {
                apply(m); active = null
            } else return true
        }
        while (true) {
            if (now < waitUntil) return false
            val s = queue.removeFirstOrNull()
            if (s == null) {
                if (looping && isShown) { enqueueLoopRound(); continue }
                return false
            }
            when (s) {
                is Step.Wait -> waitUntil = now + s.ms
                is Step.Turn -> { active = s.m; activeStart = now; return true }
            }
        }
    }

    private fun apply(m: Move) {
        val idx = IntArray(3) { k -> if (m.col) k * 3 + m.n else m.n * 3 + k }
        val vals = IntArray(3) { cur[idx[it]] }
        for (j in 0 until 3) cur[idx[j]] = vals[(j - m.d + 3) % 3]
    }

    override fun onVisibilityChanged(changedView: View, visibility: Int) {
        super.onVisibilityChanged(changedView, visibility)
        if (isShown) kick()
    }

    override fun onDetachedFromWindow() {
        removeCallbacks(tick)
        super.onDetachedFromWindow()
    }

    override fun onDraw(canvas: Canvas) {
        val now = SystemClock.uptimeMillis()
        val busy = advance(now)
        val size = minOf(width - paddingLeft - paddingRight, height - paddingTop - paddingBottom).toFloat()
        if (size <= 0) return
        val ox = paddingLeft + (width - paddingLeft - paddingRight - size) / 2
        val oy = paddingTop + (height - paddingTop - paddingBottom - size) / 2
        val step = size * 0.35f
        val cell = size * 0.30f
        val radius = cell * 0.22f

        val m = active
        val t = if (m != null) ease.getInterpolation(((now - activeStart).toFloat() / turnMs).coerceIn(0f, 1f)) else 0f
        val moving = if (m != null) IntArray(3) { k -> if (m.col) k * 3 + m.n else m.n * 3 + k } else null

        // montagem (abertura): cada peça vem de longe girando, uma depois da outra
        val assembling = assembleStart > 0 && now - assembleStart < 900 + 8 * 55
        if (!assembling) assembleStart = 0

        canvas.save()
        if (m != null) canvas.clipRect(ox, oy, ox + size, oy + size)
        for (k in 0 until 9) {
            var x = ox + (k % 3) * step
            var y = oy + (k / 3) * step
            var rot = 0f
            var alpha = 255
            if (moving != null && k in moving) {
                if (m!!.col) y += m.d * step * t else x += m.d * step * t
            }
            if (assembling) {
                val local = ((now - assembleStart - k * 55).toFloat() / 900f).coerceIn(0f, 1f)
                val e = 1f - (1f - local) * (1f - local) * (1f - local)
                x += assembleFrom[k][0] * size * (1f - e)
                y += assembleFrom[k][1] * size * (1f - e)
                rot = assembleFrom[k][2] * (1f - e)
                alpha = (255 * local.coerceAtMost(1f)).toInt()
            }
            paint.color = cur[k]
            paint.alpha = alpha
            rect.set(x, y, x + cell, y + cell)
            if (rot != 0f) {
                canvas.save(); canvas.rotate(rot, rect.centerX(), rect.centerY())
                canvas.drawRoundRect(rect, radius, radius, paint)
                canvas.restore()
            } else canvas.drawRoundRect(rect, radius, radius, paint)
        }
        // a peça que sai por um lado entra pelo outro
        if (m != null && moving != null) {
            val out = moving[if (m.d > 0) 2 else 0]
            val start = (if (m.d > 0) -1 else 3) * step
            paint.color = cur[out]; paint.alpha = 255
            val x = if (m.col) ox + m.n * step else ox + start + m.d * step * t
            val y = if (m.col) oy + start + m.d * step * t else oy + m.n * step
            rect.set(x, y, x + cell, y + cell)
            canvas.drawRoundRect(rect, radius, radius, paint)
        }
        canvas.restore()

        when {
            busy || assembling -> postInvalidateOnAnimation()
            waitUntil > now && (looping || queue.isNotEmpty()) -> { removeCallbacks(tick); postDelayed(tick, waitUntil - now) }
            looping && isShown -> postInvalidateOnAnimation()
        }
    }
}
