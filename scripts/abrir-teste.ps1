# Abre o Liz Gecko compilado num perfil de teste, com Marionette (porta 2828) para inspecao.
# So fecha processos do Liz Gecko de teste; o Liz atual (WebView2) nunca e tocado.
param([string]$Exe = 'C:\mozilla-source\firefox\obj-liz\dist\liz\liz.exe', [switch]$Fresh, [string[]]$Urls = @('https://pt.wikipedia.org/wiki/Brasil'))
$pr = 'C:\mozilla-source\testprofile'
# Nunca fecha o Liz instalado do usuario (ele usa o navegador enquanto testamos)
Get-Process liz -ErrorAction SilentlyContinue | Where-Object { $_.Path -like 'C:\mozilla-source\*' } | Stop-Process -Force
Start-Sleep 4
if ($Fresh -or -not (Test-Path $pr)) {
  Remove-Item -Recurse -Force $pr -ErrorAction SilentlyContinue
  New-Item -ItemType Directory -Force $pr | Out-Null
  Set-Content "$pr\user.js" -Encoding ascii -Value @(
    'user_pref("devtools.console.stdout.chrome", true);',
    'user_pref("browser.dom.window.dump.enabled", true);',
    'user_pref("marionette.port", 2828);'
  )
}
$env:MOZ_REMOTE_ALLOW_SYSTEM_ACCESS = '1'
Start-Process $Exe -ArgumentList (@('-no-remote', '-purgecaches', '-profile', $pr, '-marionette', '-attach-console') + $Urls) -RedirectStandardOutput C:\mozilla-source\run-out.txt -RedirectStandardError C:\mozilla-source\run-err.txt
Start-Sleep 15
