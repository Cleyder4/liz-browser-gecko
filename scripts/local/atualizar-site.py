# Leva o CHANGELOG.md para o site (docs/): versao atual, novidades da pagina inicial e patch notes.
# Uso: python scripts/local/atualizar-site.py 1.3.7 1.3.6 ...   (versoes com instalador publicado nas Releases)
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# versoes publicadas; "1.4.0+lin" quando a release tambem tem o pacote Linux
published = sys.argv[1:]
log = open(os.path.join(ROOT, "CHANGELOG.md"), encoding="utf-8").read()
secs = re.findall(r"^## ([0-9.]+)\n(.*?)(?=^## |\Z)", log, re.S | re.M)
cur = secs[0][0]


def items(body):
    out = []
    for line in body.splitlines():
        line = line.strip()
        if line.startswith("- "):
            out.append(line[2:])
        elif line and out:
            out[-1] += " " + line
    return [re.sub(r"`([^`]+)`", r"\1", x).replace('"', "“", 1).replace('"', "”", 1) for x in out]


def write(p, s):
    open(p, "w", encoding="utf-8", newline="").write(s)


# pagina inicial
p = os.path.join(ROOT, "docs", "index.html")
s = open(p, encoding="utf-8").read()
s = re.sub(r'const VERSION = "[0-9.]+";', f'const VERSION = "{cur}";', s)
s = re.sub(r'<span class="js-ver">[0-9.]+</span>', f'<span class="js-ver">{cur}</span>', s)
news = ",\n".join(f'  [{json.dumps(v)}, "dez 2026", {json.dumps(items(b), ensure_ascii=False)}]' for v, b in secs[:5])
s = re.sub(r" const news = \[\n.*?\n \];", lambda m: " const news = [\n" + news + "\n ];", s, flags=re.S)
write(p, s)

# patch notes
p = os.path.join(ROOT, "docs", "patchnotes.html")
s = open(p, encoding="utf-8").read()
s = re.sub(r'(<script type="text/markdown" id="changelog">\n).*?(\n</script>)', lambda m: m.group(1) + log.strip() + m.group(2), s, flags=re.S)
s = re.sub(r'<span id="cur">[0-9.]+</span>', f'<span id="cur">{cur}</span>', s)
if published:
    known = "{" + ", ".join(f'"{v.split("+")[0]}": {{win: 1' + (", lin: 1" if v.endswith("+lin") else "") + "}" for v in published) + "}"
    s = re.sub(r"const KNOWN = \{.*?\};", f"const KNOWN = {known};", s)
write(p, s)
print("site atualizado para", cur)
