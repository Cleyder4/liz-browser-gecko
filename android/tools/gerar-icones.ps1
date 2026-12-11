# Gera os ícones adaptáveis do app (um por escolha, como no Liz do PC) em app\src\main\res.
# Os desenhos são os mesmos de branding\liz\content\liz.js (CUBE, PRIDE e ICONS).
# Uso: powershell -ExecutionPolicy Bypass -File tools\gerar-icones.ps1   (rode de novo se mudar algum desenho)
$ErrorActionPreference = "Stop"
$res = Join-Path $PSScriptRoot "..\app\src\main\res"

$CUBE = "#c48cff", "#a971ec", "#8f56da", "#a971ec", "#8f56da", "#753bc8", "#8f56da", "#753bc8", "#5b21b6"
$PRIDE = "#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982", "#5bcefa", "#f5a9b8", "#ffffff"
$ICONS = [ordered]@{
    frog = @{ c = @{ g = "#4ade80"; l = "#bbf7d0"; w = "#ffffff"; k = "#111827"; p = "#f9a8d4" }
        px = "................", "..gggg....gggg..", ".gwwwkg..gkwwwg.", ".gwwwkg..gkwwwg.", ".gggggggggggggg.", "gggggggggggggggg", "ggpggggggggggpgg", "ggggkkkkkkkkgggg", ".gggggggggggggg.", "..gggggggggggg..", "..gllllllllllg..", ".ggllllllllllgg.", ".gggggggggggggg.", "gg.gg......gg.gg", "................", "................" }
    cat = @{ c = @{ o = "#fb923c"; d = "#c2410c"; p = "#f9a8d4"; w = "#fff7ed"; k = "#111827" }
        px = "................", ".o............o.", ".oo..........oo.", ".opo........opo.", ".oppooooooooppo.", ".oooodoooodoooo.", "oooooooooooooooo", "ooowkoooooowkooo", "ooowkoooooowkooo", "oooooooppooooooo", "wwoooookkoooooww", "ooooowwwwwwooooo", ".oooowwwwwwoooo.", "..oooooooooooo..", "................", "................" }
    dog = @{ c = @{ b = "#c2803c"; d = "#78350f"; w = "#fef3c7"; k = "#111827"; p = "#f472b6" }
        px = "................", "..dd........dd..", ".dddbbbbbbbbddd.", ".ddbbbbbbbbbbdd.", ".ddbbbbbbbbbbdd.", ".ddbkbbbbbbkbdd.", ".ddbbbbbbbbbbdd.", ".dd.bbwwwwbb.dd.", ".dd.bwwkkwwb.dd.", "....bwwwwwwb....", "....bbwppwbb....", ".....bbppbb.....", "......bbbb......", "................", "................", "................" }
}

$head = "<?xml version=`"1.0`" encoding=`"utf-8`"?>`n<!-- Gerado por tools/gerar-icones.ps1 -->`n" +
    "<vector xmlns:android=`"http://schemas.android.com/apk/res/android`"`n" +
    "    android:width=`"108dp`" android:height=`"108dp`"`n" +
    "    android:viewportWidth=`"108`" android:viewportHeight=`"108`">`n"

function RoundRect($x, $y) {
    # quadrado 18x18 com cantos de raio 4
    "M$($x + 4),$y h10 a4,4 0 0 1 4,4 v10 a4,4 0 0 1 -4,4 h-10 a4,4 0 0 1 -4,-4 v-10 a4,4 0 0 1 4,-4 z"
}

function CubeXml($colors, $mono) {
    # cubo de 64 unidades reduzido para caber na zona segura do ícone adaptável
    $s = $head + "    <group android:translateX=`"30`" android:translateY=`"30`" android:scaleX=`"0.75`" android:scaleY=`"0.75`">`n"
    for ($k = 0; $k -lt 9; $k++) {
        $fill = if ($mono) { "#FFFFFFFF" } else { $colors[$k] }
        $s += "        <path android:fillColor=`"$fill`" android:pathData=`"$(RoundRect (2 + ($k % 3) * 21) (2 + [math]::Floor($k / 3) * 21))`"/>`n"
    }
    $s + "    </group>`n</vector>`n"
}

function PixelXml($icon, $mono) {
    # grade 16x16 com 3dp por pixel, centralizada; um path por cor
    $s = $head + "    <group android:translateX=`"30`" android:translateY=`"30`" android:scaleX=`"3`" android:scaleY=`"3`">`n"
    $by = [ordered]@{}
    for ($y = 0; $y -lt $icon.px.Count; $y++) {
        $row = $icon.px[$y]
        for ($x = 0; $x -lt $row.Length; $x++) {
            $ch = [string]$row[$x]
            if ($icon.c.ContainsKey($ch)) {
                if (-not $by.Contains($ch)) { $by[$ch] = New-Object System.Text.StringBuilder }
                [void]$by[$ch].Append("M$x,$($y)h1v1h-1z")
            }
        }
    }
    if ($mono) {
        # monocromático (ícones temáticos do Android): tudo branco, menos os olhos e detalhes pretos
        $d = ($by.Keys | Where-Object { $_ -ne "k" } | ForEach-Object { $by[$_].ToString() }) -join ""
        $s += "        <path android:fillColor=`"#FFFFFFFF`" android:pathData=`"$d`"/>`n"
    } else {
        foreach ($ch in $by.Keys) { $s += "        <path android:fillColor=`"$($icon.c[$ch])`" android:pathData=`"$($by[$ch].ToString())`"/>`n" }
    }
    $s + "    </group>`n</vector>`n"
}

function Save($path, $text) {
    New-Item -ItemType Directory -Force -Path (Split-Path $path) | Out-Null
    [IO.File]::WriteAllText($path, $text, (New-Object System.Text.UTF8Encoding $false))
}

$drawings = [ordered]@{
    cube = @((CubeXml $CUBE $false), (CubeXml $CUBE $true))
    pride = @((CubeXml $PRIDE $false), (CubeXml $PRIDE $true))
}
foreach ($key in $ICONS.Keys) { $drawings[$key] = @((PixelXml $ICONS[$key] $false), (PixelXml $ICONS[$key] $true)) }

foreach ($key in $drawings.Keys) {
    Save (Join-Path $res "drawable\ic_fg_$key.xml") $drawings[$key][0]
    Save (Join-Path $res "drawable\ic_mono_$key.xml") $drawings[$key][1]
    Save (Join-Path $res "mipmap-anydpi-v26\ic_$key.xml") ("<?xml version=`"1.0`" encoding=`"utf-8`"?>`n" +
        "<adaptive-icon xmlns:android=`"http://schemas.android.com/apk/res/android`">`n" +
        "    <background android:drawable=`"@color/liz_bg`" />`n" +
        "    <foreground android:drawable=`"@drawable/ic_fg_$key`" />`n" +
        "    <monochrome android:drawable=`"@drawable/ic_mono_$key`" />`n</adaptive-icon>`n")
}
Write-Host "Ícones gerados: $($drawings.Keys -join ', ')"
