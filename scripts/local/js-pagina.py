# Roda JS numa pagina (contexto de conteudo) numa instancia do Liz aberta com -marionette.
# Uso: ./mach python js-pagina.py <url> <arquivo.js>
import sys, time
from marionette_driver.marionette import Marionette
m = Marionette(host="127.0.0.1", port=2828)
m.start_session()
m.set_context(m.CONTEXT_CONTENT)
m.navigate(sys.argv[1])
time.sleep(1)
print(m.execute_async_script("let done = arguments[arguments.length - 1];(async () => {" + open(sys.argv[2], encoding="utf-8").read() + "})().then(done, e => done('ERRO ' + e));", script_timeout=60000))
m.delete_session()
