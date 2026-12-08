# Tira prints so da pagina (sem a interface) numa instancia do Liz aberta com -marionette.
# Uso: ./mach python print-pagina.py <url> <saida.png> [rolagem_px] [espera_s]
import sys
import time

from marionette_driver.marionette import Marionette

url, out = sys.argv[1], sys.argv[2]
scroll = int(sys.argv[3]) if len(sys.argv) > 3 else 0
wait = float(sys.argv[4]) if len(sys.argv) > 4 else 4
m = Marionette(host="127.0.0.1", port=2828)
m.start_session()
m.set_context(m.CONTEXT_CONTENT)
m.navigate(url)
time.sleep(wait)
if scroll:
    m.execute_script(f"window.scrollTo(0, {scroll});")
    time.sleep(wait)
open(out, "wb").write(m.screenshot(format="binary", full=False))
print(m.execute_script("return document.documentElement.scrollHeight + ' ' + innerWidth + 'x' + innerHeight;"))
m.delete_session()
