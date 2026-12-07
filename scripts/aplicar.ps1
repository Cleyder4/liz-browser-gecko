# Build local no Windows (PC do mantenedor): aplica o Liz em C:\mozilla-source\firefox.
# E so um atalho para scripts/apply.py com o mozconfig local. Pode rodar varias vezes.
#   powershell -ExecutionPolicy Bypass -File scripts\aplicar.ps1
$ErrorActionPreference = 'Stop'
$Liz = Split-Path -Parent $PSScriptRoot
$Py = 'C:\mozilla-build\python3\python.exe'
if (-not (Test-Path $Py)) { $Py = 'python' }
& $Py (Join-Path $Liz 'scripts\apply.py') --src 'C:\mozilla-source\firefox' --platform windows --l10n-base 'C:\mozilla-source\l10n' --mozconfig (Join-Path $Liz 'scripts\local\mozconfig.windows-local')
if ($LASTEXITCODE -ne 0) { throw "apply.py falhou ($LASTEXITCODE)" }
