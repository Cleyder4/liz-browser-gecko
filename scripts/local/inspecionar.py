# Testa a interface do Liz numa instancia aberta com -marionette (porta 2828).
# Uso: ./mach python <este arquivo> <saida.png> [arquivo.js com codigo de chrome]
import base64
import sys

from marionette_driver.marionette import Marionette

out = sys.argv[1]
code = open(sys.argv[2], encoding="utf-8").read() if len(sys.argv) > 2 else "return 'ok';"
m = Marionette(host="127.0.0.1", port=2828)
m.start_session()
m.set_context(m.CONTEXT_CHROME)
res = m.execute_async_script(
    "let done = arguments[arguments.length - 1];"
    "(async () => { " + code + " })().then(r => done(r), e => done('ERRO: ' + e + '\\n' + e.stack));",
    script_timeout=60000,
)
print(res)
png = m.screenshot(format="binary", full=False)
open(out, "wb").write(png)
m.delete_session()
