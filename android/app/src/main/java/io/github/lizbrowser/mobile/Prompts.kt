package io.github.lizbrowser.mobile

import android.app.AlertDialog
import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.net.Uri
import android.text.InputType
import android.widget.EditText
import android.widget.LinearLayout
import org.mozilla.geckoview.AllowOrDeny
import org.mozilla.geckoview.GeckoResult
import org.mozilla.geckoview.GeckoSession
import org.mozilla.geckoview.GeckoSession.PromptDelegate
import org.mozilla.geckoview.GeckoSession.PromptDelegate.PromptResponse

/** Janelas que as páginas pedem: alert, confirm, prompt, <select>, envio de arquivo, login, data. */
class Prompts(private val a: MainActivity) : PromptDelegate {

    private fun dialog() = AlertDialog.Builder(a, android.R.style.Theme_DeviceDefault_Dialog_Alert)

    /** Garante que o resultado só é completado uma vez, mesmo se o diálogo for cancelado. */
    private class Once(val r: GeckoResult<PromptResponse>, val dismiss: () -> PromptResponse) {
        var done = false
        fun complete(v: PromptResponse) { if (!done) { done = true; r.complete(v) } }
        fun cancel() = complete(dismiss())
    }

    private fun site(session: GeckoSession) = a.tabFor(session)?.url?.let { hostOf(it) } ?: ""

    override fun onAlertPrompt(session: GeckoSession, prompt: PromptDelegate.AlertPrompt): GeckoResult<PromptResponse> {
        val o = Once(GeckoResult()) { prompt.dismiss() }
        dialog().setTitle(prompt.title?.ifBlank { null } ?: site(session))
            .setMessage(prompt.message)
            .setPositiveButton("OK") { _, _ -> o.cancel() }
            .setOnDismissListener { o.cancel() }
            .show()
        return o.r
    }

    override fun onButtonPrompt(session: GeckoSession, prompt: PromptDelegate.ButtonPrompt): GeckoResult<PromptResponse> {
        val o = Once(GeckoResult()) { prompt.dismiss() }
        dialog().setTitle(prompt.title?.ifBlank { null } ?: site(session))
            .setMessage(prompt.message)
            .setPositiveButton("OK") { _, _ -> o.complete(prompt.confirm(PromptDelegate.ButtonPrompt.Type.POSITIVE)) }
            .setNegativeButton("Cancelar") { _, _ -> o.complete(prompt.confirm(PromptDelegate.ButtonPrompt.Type.NEGATIVE)) }
            .setOnDismissListener { o.cancel() }
            .show()
        return o.r
    }

    override fun onTextPrompt(session: GeckoSession, prompt: PromptDelegate.TextPrompt): GeckoResult<PromptResponse> {
        val o = Once(GeckoResult()) { prompt.dismiss() }
        val input = EditText(a).apply { setText(prompt.defaultValue ?: ""); setSingleLine() }
        dialog().setTitle(prompt.title?.ifBlank { null } ?: site(session))
            .setMessage(prompt.message)
            .setView(pad(input))
            .setPositiveButton("OK") { _, _ -> o.complete(prompt.confirm(input.text.toString())) }
            .setNegativeButton("Cancelar") { _, _ -> o.cancel() }
            .setOnDismissListener { o.cancel() }
            .show()
        return o.r
    }

    override fun onAuthPrompt(session: GeckoSession, prompt: PromptDelegate.AuthPrompt): GeckoResult<PromptResponse> {
        val o = Once(GeckoResult()) { prompt.dismiss() }
        val onlyPassword = (prompt.authOptions.flags and PromptDelegate.AuthPrompt.AuthOptions.Flags.ONLY_PASSWORD) != 0
        val user = EditText(a).apply { hint = "Usuário"; setSingleLine(); setText(prompt.authOptions.username ?: "") }
        val pass = EditText(a).apply {
            hint = "Senha"; setSingleLine()
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
        }
        val box = LinearLayout(a).apply {
            orientation = LinearLayout.VERTICAL
            if (!onlyPassword) addView(user)
            addView(pass)
        }
        dialog().setTitle(prompt.title?.ifBlank { null } ?: "Entrar em ${site(session)}")
            .setMessage(prompt.message)
            .setView(pad(box))
            .setPositiveButton("Entrar") { _, _ ->
                o.complete(
                    if (onlyPassword) prompt.confirm(pass.text.toString())
                    else prompt.confirm(user.text.toString(), pass.text.toString())
                )
            }
            .setNegativeButton("Cancelar") { _, _ -> o.cancel() }
            .setOnDismissListener { o.cancel() }
            .show()
        return o.r
    }

    override fun onChoicePrompt(session: GeckoSession, prompt: PromptDelegate.ChoicePrompt): GeckoResult<PromptResponse> {
        val o = Once(GeckoResult()) { prompt.dismiss() }
        // achata os grupos (<optgroup>) numa lista só
        val flat = mutableListOf<PromptDelegate.ChoicePrompt.Choice>()
        fun walk(list: Array<PromptDelegate.ChoicePrompt.Choice>) {
            for (c in list) {
                if (c.separator) continue
                val kids = c.items
                if (kids != null) walk(kids) else flat += c
            }
        }
        walk(prompt.choices)
        val labels = flat.map { it.label }.toTypedArray()
        val b = dialog().setTitle(prompt.title?.ifBlank { null })
        if (prompt.type == PromptDelegate.ChoicePrompt.Type.MULTIPLE) {
            val checked = flat.map { it.selected }.toBooleanArray()
            b.setMultiChoiceItems(labels, checked) { _, i, v -> checked[i] = v }
                .setPositiveButton("OK") { _, _ ->
                    o.complete(prompt.confirm(flat.filterIndexed { i, _ -> checked[i] }.toTypedArray()))
                }
                .setNegativeButton("Cancelar") { _, _ -> o.cancel() }
        } else {
            val sel = flat.indexOfFirst { it.selected }
            b.setSingleChoiceItems(labels, sel) { d, i ->
                if (!flat[i].disabled) { o.complete(prompt.confirm(flat[i])); d.dismiss() }
            }
        }
        b.setOnDismissListener { o.cancel() }.show()
        return o.r
    }

    override fun onFilePrompt(session: GeckoSession, prompt: PromptDelegate.FilePrompt): GeckoResult<PromptResponse> {
        val o = Once(GeckoResult()) { prompt.dismiss() }
        val multiple = prompt.type == PromptDelegate.FilePrompt.Type.MULTIPLE
        a.pickFiles(prompt.mimeTypes, multiple) { uris: Array<Uri>? ->
            when {
                uris.isNullOrEmpty() -> o.cancel()
                multiple -> o.complete(prompt.confirm(a, uris))
                else -> o.complete(prompt.confirm(a, uris[0]))
            }
        }
        return o.r
    }

    override fun onDateTimePrompt(session: GeckoSession, prompt: PromptDelegate.DateTimePrompt): GeckoResult<PromptResponse> {
        val o = Once(GeckoResult()) { prompt.dismiss() }
        val now = java.util.Calendar.getInstance()
        val def = prompt.defaultValue ?: ""
        when (prompt.type) {
            PromptDelegate.DateTimePrompt.Type.DATE -> {
                val p = def.split("-").mapNotNull { it.toIntOrNull() }
                val y = p.getOrNull(0) ?: now.get(java.util.Calendar.YEAR)
                val m = (p.getOrNull(1) ?: (now.get(java.util.Calendar.MONTH) + 1)) - 1
                val d = p.getOrNull(2) ?: now.get(java.util.Calendar.DAY_OF_MONTH)
                DatePickerDialog(a, { _, yy, mm, dd ->
                    o.complete(prompt.confirm("%04d-%02d-%02d".format(yy, mm + 1, dd)))
                }, y, m, d).apply { setOnDismissListener { o.cancel() } }.show()
            }
            PromptDelegate.DateTimePrompt.Type.TIME -> {
                val p = def.split(":").mapNotNull { it.toIntOrNull() }
                TimePickerDialog(a, { _, h, min ->
                    o.complete(prompt.confirm("%02d:%02d".format(h, min)))
                }, p.getOrNull(0) ?: now.get(java.util.Calendar.HOUR_OF_DAY), p.getOrNull(1) ?: 0, true)
                    .apply { setOnDismissListener { o.cancel() } }.show()
            }
            else -> {
                // mês, semana e data+hora: campo de texto no formato que a página espera
                val input = EditText(a).apply { setText(def); setSingleLine() }
                dialog().setView(pad(input))
                    .setPositiveButton("OK") { _, _ -> o.complete(prompt.confirm(input.text.toString())) }
                    .setOnDismissListener { o.cancel() }.show()
            }
        }
        return o.r
    }

    override fun onPopupPrompt(session: GeckoSession, prompt: PromptDelegate.PopupPrompt): GeckoResult<PromptResponse> =
        GeckoResult.fromValue(prompt.confirm(AllowOrDeny.ALLOW))

    override fun onBeforeUnloadPrompt(session: GeckoSession, prompt: PromptDelegate.BeforeUnloadPrompt): GeckoResult<PromptResponse> {
        val o = Once(GeckoResult()) { prompt.dismiss() }
        dialog().setTitle("Sair desta página?")
            .setMessage("As alterações que você fez podem não ser salvas.")
            .setPositiveButton("Sair") { _, _ -> o.complete(prompt.confirm(AllowOrDeny.ALLOW)) }
            .setNegativeButton("Ficar") { _, _ -> o.complete(prompt.confirm(AllowOrDeny.DENY)) }
            .setOnDismissListener { o.complete(prompt.confirm(AllowOrDeny.DENY)) }
            .show()
        return o.r
    }

    private fun pad(v: android.view.View) = android.widget.FrameLayout(a).apply {
        setPadding(a.dp(20), a.dp(8), a.dp(20), 0)
        addView(v)
    }
}
