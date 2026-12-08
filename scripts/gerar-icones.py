"""Gera public/icon-192.png e public/icon-512.png sem dependências (só a biblioteca padrão).

Desenho (o mesmo de public/icon.svg): fundo ameixa, uma carta ameixa inclinada atrás,
uma carta lavanda na frente e um coração magenta no centro.
Uso:  python scripts/gerar-icones.py
"""
import math
import struct
import zlib
from pathlib import Path

FUNDO = (31, 13, 41)
VERSO = (91, 42, 112)
CARTA = (236, 226, 251)
CORACAO = (255, 46, 154)
AMOSTRAS = 4  # supersampling por eixo (antisserrilhado)


def dentro_retangulo(x, y, cx, cy, w, h, r, angulo=0.0):
    """Retângulo de cantos arredondados, centrado em (cx, cy), girado `angulo` graus."""
    a = math.radians(-angulo)
    dx, dy = x - cx, y - cy
    px = dx * math.cos(a) - dy * math.sin(a)
    py = dx * math.sin(a) + dy * math.cos(a)
    qx, qy = abs(px) - (w / 2 - r), abs(py) - (h / 2 - r)
    fora = math.hypot(max(qx, 0), max(qy, 0))
    return fora + min(max(qx, qy), 0) <= r


def dentro_coracao(x, y, cx, cy, tamanho):
    """Curva (x²+y²−1)³ − x²y³ ≤ 0, escalada e com a ponta para baixo."""
    u = (x - cx) / tamanho
    v = -(y - cy) / tamanho + 0.15
    return (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0


def cor_no_ponto(x, y):
    """Cor do ponto (x, y), em coordenadas normalizadas de 0 a 1."""
    cor = FUNDO
    if dentro_retangulo(x, y, 0.44, 0.52, 0.42, 0.62, 0.06, angulo=-14):
        cor = VERSO
    if dentro_retangulo(x, y, 0.55, 0.49, 0.42, 0.62, 0.06, angulo=6):
        cor = CARTA
    if dentro_coracao(x, y, 0.55, 0.49, 0.13):
        cor = CORACAO
    return cor


def desenhar(tamanho):
    linhas = []
    passo = 1.0 / (tamanho * AMOSTRAS)
    for py in range(tamanho):
        linha = bytearray([0])  # filtro PNG "None"
        for px in range(tamanho):
            r = g = b = 0
            for sy in range(AMOSTRAS):
                for sx in range(AMOSTRAS):
                    x = (px * AMOSTRAS + sx + 0.5) * passo
                    y = (py * AMOSTRAS + sy + 0.5) * passo
                    cr, cg, cb = cor_no_ponto(x, y)
                    r += cr; g += cg; b += cb
            n = AMOSTRAS * AMOSTRAS
            linha += bytes((r // n, g // n, b // n, 255))
        linhas.append(bytes(linha))
    return b''.join(linhas)


def salvar_png(caminho, tamanho, pixels):
    def bloco(tipo, dados):
        return struct.pack('>I', len(dados)) + tipo + dados + struct.pack('>I', zlib.crc32(tipo + dados) & 0xffffffff)
    cabecalho = struct.pack('>IIBBBBB', tamanho, tamanho, 8, 6, 0, 0, 0)  # 8 bits, RGBA
    png = b'\x89PNG\r\n\x1a\n' + bloco(b'IHDR', cabecalho) + bloco(b'IDAT', zlib.compress(pixels, 9)) + bloco(b'IEND', b'')
    Path(caminho).write_bytes(png)


if __name__ == '__main__':
    raiz = Path(__file__).resolve().parent.parent
    for tamanho in (192, 512):
        destino = raiz / 'public' / f'icon-{tamanho}.png'
        salvar_png(destino, tamanho, desenhar(tamanho))
        print('ok', destino.name)
