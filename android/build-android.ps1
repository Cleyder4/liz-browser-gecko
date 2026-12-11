# Compila o Liz para Android no Windows e deixa os APKs em android\dist\
# Uso:  powershell -ExecutionPolicy Bypass -File build-android.ps1
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"  # a barra de progresso deixa o Invoke-WebRequest do PowerShell 5.1 muito lento
Set-Location $PSScriptRoot

# 1. Java 17 ou mais novo
$java = Get-Command java -ErrorAction SilentlyContinue
if (-not $java) {
    Write-Host "Instalando o Java 17 (Microsoft OpenJDK)..."
    winget install --id Microsoft.OpenJDK.17 -e --accept-source-agreements --accept-package-agreements
    $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
    $java = Get-Command java -ErrorAction SilentlyContinue
    if (-not $java) {
        # O PATH novo nem sempre aparece na mesma janela: procura a pasta do JDK direto
        $jdk = Get-ChildItem "$env:ProgramFiles\Microsoft\jdk-17*" -Directory -ErrorAction SilentlyContinue | Sort-Object Name | Select-Object -Last 1
        if (-not $jdk) { throw "Não achei o Java 17 depois de instalar. Abra um novo PowerShell e rode de novo." }
        $env:Path = (Join-Path $jdk.FullName "bin") + ";" + $env:Path
        $java = Get-Command java
    }
}
# O Gradle e o sdkmanager usam JAVA_HOME; deriva da pasta do java.exe
if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe"))) {
    $env:JAVA_HOME = Split-Path (Split-Path $java.Source -Parent) -Parent
}
$env:Path = (Join-Path $env:JAVA_HOME "bin") + ";" + $env:Path

# 2. Android SDK (só a linha de comando, sem Android Studio)
$sdk = $env:ANDROID_HOME
if (-not $sdk) { $sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk" }
$sdkmanager = Join-Path $sdk "cmdline-tools\latest\bin\sdkmanager.bat"
if (-not (Test-Path $sdkmanager)) {
    Write-Host "Baixando as ferramentas do Android SDK para $sdk ..."
    New-Item -ItemType Directory -Force -Path $sdk | Out-Null
    $zip = Join-Path $env:TEMP "cmdline-tools.zip"
    Invoke-WebRequest "https://dl.google.com/android/repository/commandlinetools-win-13114758_latest.zip" -OutFile $zip
    $tmp = Join-Path $env:TEMP "cmdline-tools-x"
    if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
    Expand-Archive $zip -DestinationPath $tmp
    New-Item -ItemType Directory -Force -Path (Join-Path $sdk "cmdline-tools") | Out-Null
    Move-Item (Join-Path $tmp "cmdline-tools") (Join-Path $sdk "cmdline-tools\latest")
}
$env:ANDROID_HOME = $sdk
if (-not (Test-Path (Join-Path $sdk "licenses\android-sdk-license"))) {
    Write-Host "Leia e aceite as licenças do Android SDK (responda y):"
    & $sdkmanager --licenses
    if (-not (Test-Path (Join-Path $sdk "licenses\android-sdk-license"))) { throw "As licenças do Android SDK não foram aceitas" }
}
# compileSdk 37 (exigido pelo GeckoView 161). O build-tools certo o próprio Gradle baixa se faltar.
& $sdkmanager "platforms;android-37" "platform-tools"
if ($LASTEXITCODE -ne 0) { throw "O sdkmanager falhou ao instalar os pacotes" }
"sdk.dir=$($sdk -replace '\\','\\')" | Set-Content -Encoding ASCII local.properties

# 3. Chave de assinatura (criada uma vez; guarde liz-release.jks: sem ela não dá para atualizar o app instalado)
if (-not (Test-Path keystore.properties)) {
    $pass = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 24 | ForEach-Object { [char]$_ })
    & keytool -genkeypair -v -keystore liz-release.jks -alias liz -keyalg RSA -keysize 4096 -validity 10000 `
        -storepass $pass -keypass $pass -dname "CN=Liz Browser, O=Liz, C=BR"
    @("storeFile=liz-release.jks", "storePassword=$pass", "keyAlias=liz", "keyPassword=$pass") | Set-Content -Encoding ASCII keystore.properties
}

# 4. Compilar
& .\gradlew.bat --no-daemon assembleRelease bundleRelease
if ($LASTEXITCODE -ne 0) { throw "A compilação falhou" }

$version = (Select-String -Path app\build.gradle.kts -Pattern 'versionName = "(.+)"').Matches[0].Groups[1].Value
New-Item -ItemType Directory -Force -Path dist | Out-Null
Get-ChildItem app\build\outputs\apk\release\*.apk | ForEach-Object {
    $abi = ($_.BaseName -replace '^app-', '' -replace '-release$', '')
    Copy-Item $_.FullName (Join-Path dist "liz-android-$version-$abi.apk") -Force
}
Write-Host ""
Write-Host "Pronto. APKs em $(Join-Path $PSScriptRoot 'dist'):"
Get-ChildItem dist\*.apk | ForEach-Object { Write-Host "  $($_.Name)  ($([math]::Round($_.Length/1MB)) MB)" }
Copy-Item app\build\outputs\bundle\release\app-release.aab (Join-Path dist "liz-android-$version.aab") -Force
Write-Host "  liz-android-$version.aab  (para a Play Store)"
Write-Host "Para a maioria dos celulares, use o arm64-v8a."
