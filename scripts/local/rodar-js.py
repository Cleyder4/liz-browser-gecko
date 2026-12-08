# Roda um arquivo .js em contexto de chrome numa instancia com -marionette (porta 2828), sem print.
# Uso: ./mach python <este arquivo> <arquivo.js> [timeout_s]
import sys
from marionette_driver.marionette import Marionette
code = open(sys.argv[1], encoding="utf-8").read()
t = int(sys.argv[2]) if len(sys.argv) > 2 else 600
m = Marionette(host="127.0.0.1", port=2828)
m.start_session()
m.set_context(m.CONTEXT_CHROME)
print(m.execute_async_script(
    "let done = arguments[arguments.length - 1];"
    "(async () => { " + code + " })().then(r => done(r), e => done('ERRO: ' + e + '\\n' + e.stack));",
    script_timeout=t * 1000))
m.delete_session()
