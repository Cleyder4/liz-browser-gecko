# Mede a memoria do Liz (WebView2) e do Liz Gecko com as mesmas abas.
# Cada navegador abre as mesmas paginas numa instancia separada (o Liz atual numa janela privada,
# o Liz Gecko num perfil temporario), para nao mexer nas abas e dados do dia a dia.
param(
  [string]$GeckoExe = "$env:ProgramFiles\Liz Browser Gecko\liz.exe",
  [string]$LizExe = "$env:LOCALAPPDATA\Programs\Liz\liz.exe",
  [int]$WaitSeconds = 75,
  [string]$Out = "$PSScriptRoot\..\memoria.md"
)
$urls = @(
  'https://www.google.com/search?q=liz+browser',
  'https://github.com/mozilla-firefox/firefox',
  'https://pt.wikipedia.org/wiki/Brasil',
  'https://www.youtube.com/',
  'https://discord.com/'
)

function Get-Tree([int]$rootId) {
  $all = Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId, Name
  $ids = New-Object System.Collections.Generic.HashSet[int]
  [void]$ids.Add($rootId)
  do {
    $added = 0
    foreach ($p in $all) {
      if ($ids.Contains([int]$p.ParentProcessId) -and -not $ids.Contains([int]$p.ProcessId)) { [void]$ids.Add([int]$p.ProcessId); $added++ }
    }
  } while ($added)
  return $ids
}
function Measure-Tree([int]$rootId) {
  $ids = Get-Tree $rootId
  $procs = foreach ($i in $ids) { Get-Process -Id $i -ErrorAction SilentlyContinue }
  [pscustomobject]@{
    Processos = @($procs).Count
    PrivadaMB = [math]::Round((($procs | Measure-Object PrivateMemorySize64 -Sum).Sum) / 1MB)
    WorkingSetMB = [math]::Round((($procs | Measure-Object WorkingSet64 -Sum).Sum) / 1MB)
  }
}
function Run-One($name, $exe, $argList) {
  Write-Host "== $name"
  $p = Start-Process -FilePath $exe -ArgumentList $argList -PassThru
  Start-Sleep -Seconds $WaitSeconds
  $samples = 1..3 | ForEach-Object { Start-Sleep 5; Measure-Tree $p.Id }
  $r = [pscustomobject]@{
    Navegador = $name
    Processos = ($samples | Measure-Object Processos -Maximum).Maximum
    PrivadaMB = [math]::Round(($samples | Measure-Object PrivadaMB -Average).Average)
    WorkingSetMB = [math]::Round(($samples | Measure-Object WorkingSetMB -Average).Average)
  }
  # fecha a instancia de teste (e so ela)
  foreach ($i in (Get-Tree $p.Id)) { Stop-Process -Id $i -Force -ErrorAction SilentlyContinue }
  Start-Sleep 3
  $r
}

$tmpProfile = Join-Path $env:TEMP ("liz-gecko-medicao-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory $tmpProfile | Out-Null
$results = @()
$results += Run-One 'Liz Gecko (Firefox 161)' $GeckoExe (@('-no-remote', '-profile', "`"$tmpProfile`"") + $urls)
$results += Run-One 'Liz (WebView2)' $LizExe (@('--private') + $urls)
Remove-Item -Recurse -Force $tmpProfile -ErrorAction SilentlyContinue

$md = @("# Memória: Liz Gecko x Liz (WebView2)", "", "Medido em $(Get-Date -Format 'dd/MM/yyyy HH:mm'), com as mesmas $($urls.Count) abas abertas e $WaitSeconds s de espera, média de 3 leituras.", "", "Abas: " + ($urls -join ', '), "", "| Navegador | Processos | Memória privada (MB) | Working set (MB) |", "|---|---|---|---|")
foreach ($r in $results) { $md += "| $($r.Navegador) | $($r.Processos) | $($r.PrivadaMB) | $($r.WorkingSetMB) |" }
$md += ""
$md += "Memória privada é a que o navegador usa só para ele; working set inclui partes compartilhadas com o Windows, então somar processos conta algumas coisas duas vezes."
[IO.File]::WriteAllLines($Out, $md, (New-Object Text.UTF8Encoding $false))
$results | Format-Table -AutoSize
