# Compara a memoria do Liz Gecko e do Zen com as mesmas paginas, cada um num perfil temporario novo.
# Nao toca nas janelas abertas do dia a dia (usa -no-remote e mede so os processos do perfil de teste).
param(
  [string]$LizExe = "$env:LOCALAPPDATA\Programs\Liz Browser Gecko\liz.exe",
  [string]$ZenExe = "$env:ProgramFiles\Zen Browser\zen.exe",
  [int]$WaitSeconds = 75,
  [string]$Out = "$env:TEMP\comparar-zen.json"
)
$urls5 = @(
  'https://www.google.com/search?q=liz+browser',
  'https://github.com/mozilla-firefox/firefox',
  'https://pt.wikipedia.org/wiki/Brasil',
  'https://www.youtube.com/',
  'https://discord.com/'
)
function Get-TestTree([string]$profile) {
  $all = Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId, Name, CommandLine
  $ids = New-Object System.Collections.Generic.HashSet[int]
  foreach ($p in $all) { if ($p.CommandLine -and $p.CommandLine.Contains($profile)) { [void]$ids.Add([int]$p.ProcessId) } }
  do {
    $added = 0
    foreach ($p in $all) {
      if ($ids.Contains([int]$p.ParentProcessId) -and -not $ids.Contains([int]$p.ProcessId)) { [void]$ids.Add([int]$p.ProcessId); $added++ }
    }
  } while ($added)
  return $ids
}
function Measure-Test([string]$profile) {
  $procs = foreach ($i in (Get-TestTree $profile)) { Get-Process -Id $i -ErrorAction SilentlyContinue }
  [pscustomobject]@{
    Processos = @($procs).Count
    PrivadaMB = [math]::Round((($procs | Measure-Object PrivateMemorySize64 -Sum).Sum) / 1MB)
    WorkingSetMB = [math]::Round((($procs | Measure-Object WorkingSet64 -Sum).Sum) / 1MB)
    CpuS = [math]::Round((($procs | Measure-Object CPU -Sum).Sum), 1)
  }
}
function Run-One($name, $exe, $urls) {
  $prof = Join-Path $env:TEMP ("cmp-" + $name.Split(' ')[0].ToLower() + "-" + [guid]::NewGuid().ToString('N').Substring(0, 6))
  New-Item -ItemType Directory $prof | Out-Null
  Start-Process -FilePath $exe -ArgumentList (@('-no-remote', '-profile', "`"$prof`"") + $urls) | Out-Null
  Start-Sleep -Seconds $WaitSeconds
  $s = 1..3 | ForEach-Object { Start-Sleep 5; Measure-Test $prof }
  $r = [pscustomobject]@{
    Navegador = $name; Abas = @($urls).Count
    Processos = ($s | Measure-Object Processos -Maximum).Maximum
    PrivadaMB = [math]::Round(($s | Measure-Object PrivadaMB -Average).Average)
    WorkingSetMB = [math]::Round(($s | Measure-Object WorkingSetMB -Average).Average)
    CpuS = ($s | Measure-Object CpuS -Maximum).Maximum
  }
  foreach ($i in (Get-TestTree $prof)) { Stop-Process -Id $i -Force -ErrorAction SilentlyContinue }
  Start-Sleep 4
  Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
  $r
}
$res = @()
foreach ($round in 1..2) {
  $res += Run-One 'Liz Gecko' $LizExe @('https://pt.wikipedia.org/wiki/Brasil')
  $res += Run-One 'Zen' $ZenExe @('https://pt.wikipedia.org/wiki/Brasil')
  $res += Run-One 'Liz Gecko' $LizExe $urls5
  $res += Run-One 'Zen' $ZenExe $urls5
}
$res | ConvertTo-Json | Set-Content -Encoding utf8 $Out
$res | Format-Table -AutoSize | Out-String -Width 200
