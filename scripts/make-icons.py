#!/usr/bin/env python3
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Gera os icones alternativos do Liz (Windows) em icons/*.ico, sem dependencias.

    python3 scripts/make-icons.py

Sao os mesmos desenhos do menu "Icone do navegador" do liz.js (cubo LGBTQIAPN+,
sapinho, gatinho e cachorrinho). O apply.py copia os .ico para o codigo do Firefox,
que os embute no liz.exe e mostra em Configuracoes > Aparencia > Mais icones.
"""
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZES = (16, 24, 32, 48, 64, 128, 256)

PRIDE = ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982", "#5bcefa", "#f5a9b8", "#ffffff"]
PIXEL = {
    "sapinho": (
        {"g": "#4ade80", "l": "#bbf7d0", "w": "#ffffff", "k": "#111827", "p": "#f9a8d4"},
        ["................", "..gggg....gggg..", ".gwwwkg..gkwwwg.", ".gwwwkg..gkwwwg.", ".gggggggggggggg.", "gggggggggggggggg", "ggpggggggggggpgg", "ggggkkkkkkkkgggg", ".gggggggggggggg.", "..gggggggggggg..", "..gllllllllllg..", ".ggllllllllllgg.", ".gggggggggggggg.", "gg.gg......gg.gg", "................", "................"],
    ),
    "gatinho": (
        {"o": "#fb923c", "d": "#c2410c", "p": "#f9a8d4", "w": "#fff7ed", "k": "#111827"},
        ["................", ".o............o.", ".oo..........oo.", ".opo........opo.", ".oppooooooooppo.", ".oooodoooodoooo.", "oooooooooooooooo", "ooowkoooooowkooo", "ooowkoooooowkooo", "oooooooppooooooo", "wwoooookkoooooww", "ooooowwwwwwooooo", ".oooowwwwwwoooo.", "..oooooooooooo..", "................", "................"],
    ),
    "cachorrinho": (
        {"b": "#c2803c", "d": "#78350f", "w": "#fef3c7", "k": "#111827", "p": "#f472b6"},
        ["................", "..dd........dd..", ".dddbbbbbbbbddd.", ".ddbbbbbbbbbbdd.", ".ddbbbbbbbbbbdd.", ".ddbkbbbbbbkbdd.", ".ddbbbbbbbbbbdd.", ".dd.bbwwwwbb.dd.", ".dd.bwwkkwwb.dd.", "....bwwwwwwb....", "....bbwppwbb....", ".....bbppbb.....", "......bbbb......", "................", "................", "................"],
    ),
}


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def pixel_rows(colors, px, n):
    """Desenho 16x16 ampliado sem suavizar; o desenho e centralizado na vertical."""
    used = [y for y, row in enumerate(px) if row.strip(".")]
    shift = (16 - (used[-1] - used[0] + 1)) // 2 - used[0]
    out = []
    for y in range(n):
        gy = y * 16 // n - shift
        row = []
        for x in range(n):
            ch = px[gy][x * 16 // n] if 0 <= gy < 16 else "."
            row.append(rgb(colors[ch]) + (255,) if ch in colors else (0, 0, 0, 0))
        out.append(row)
    return out


def cube_rows(colors, n, ss=4):
    """Cubo 3x3 de quadrados arredondados (mesma geometria do cubeSvg do liz.js, em 64 unidades)."""
    def inside(px, py):
        for k, c in enumerate(colors):
            x0, y0 = 2 + (k % 3) * 21, 2 + (k // 3) * 21
            if x0 <= px <= x0 + 18 and y0 <= py <= y0 + 18:
                cx = min(max(px, x0 + 4), x0 + 14)
                cy = min(max(py, y0 + 4), y0 + 14)
                if (px - cx) ** 2 + (py - cy) ** 2 <= 16:
                    return c
        return None
    out = []
    for y in range(n):
        row = []
        for x in range(n):
            acc = [0, 0, 0]
            hits = 0
            for sy in range(ss):
                for sx in range(ss):
                    c = inside((x + (sx + 0.5) / ss) * 64 / n, (y + (sy + 0.5) / ss) * 64 / n)
                    if c:
                        r, g, b = rgb(c)
                        acc[0] += r; acc[1] += g; acc[2] += b
                        hits += 1
            if hits:
                row.append((acc[0] // hits, acc[1] // hits, acc[2] // hits, 255 * hits // (ss * ss)))
            else:
                row.append((0, 0, 0, 0))
        out.append(row)
    return out


def png(rows):
    n = len(rows)
    raw = b"".join(b"\0" + bytes(v for p in r for v in p) for r in rows)
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", n, n, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


def dib(rows):
    """Imagem BMP de 32 bits (com mascara AND), o formato mais compativel para tamanhos pequenos."""
    n = len(rows)
    head = struct.pack("<IiiHHIIiiII", 40, n, n * 2, 1, 32, 0, 0, 0, 0, 0, 0)
    pix = b"".join(bytes(v for (r, g, b, a) in rows[y] for v in (b, g, r, a)) for y in range(n - 1, -1, -1))
    stride = ((n + 31) // 32) * 4
    mask = bytearray()
    for y in range(n - 1, -1, -1):
        bits = bytearray(stride)
        for x in range(n):
            if rows[y][x][3] == 0:
                bits[x // 8] |= 0x80 >> (x % 8)
        mask += bits
    return head + pix + bytes(mask)


def ico(render):
    imgs = [(n, png(render(n)) if n >= 256 else dib(render(n))) for n in SIZES]
    out = struct.pack("<HHH", 0, 1, len(imgs))
    off = 6 + 16 * len(imgs)
    data = b""
    for n, d in imgs:
        out += struct.pack("<BBBBHHII", n % 256, n % 256, 0, 0, 1, 32, len(d), off + len(data))
        data += d
    return out + data


def main():
    dst = os.path.join(ROOT, "icons")
    os.makedirs(dst, exist_ok=True)
    jobs = {"cubo-lgbt": lambda n: cube_rows(PRIDE, n)}
    for name, (colors, px) in PIXEL.items():
        jobs[name] = lambda n, c=colors, p=px: pixel_rows(c, p, n)
    for name, render in jobs.items():
        path = os.path.join(dst, name + ".ico")
        with open(path, "wb") as f:
            f.write(ico(render))
        print("  ", path)


if __name__ == "__main__":
    main()
