"""Animação do "Retrato do seu fio" (Blender/Cycles): o fio começa com as escamas abertas e opaco
e, ao longo de 3 s, as escamas se fecham e ele ganha brilho (uma luz passa pelo comprimento).
O app toca a animação até o quadro que corresponde aos registros da cliente e para ali.

Uso: blender-venv/bin/python anima.py <pasta-dos-quadros> [amostras] [quadro-único]
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import fio  # noqa: E402

SAIDA = sys.argv[1]
AMOSTRAS = int(sys.argv[2]) if len(sys.argv) > 2 else 32
UNICO = int(sys.argv[3]) if len(sys.argv) > 3 else None
QUADROS = 120
fio.LARG, fio.ALT = 960, 480
fio.AMOSTRAS = AMOSTRAS

OPACO = dict(cor=(0.30, 0.22, 0.16, 1), rug=0.8, verniz=0.0, sheen=0.0)
BRILHO = dict(cor=(0.22, 0.105, 0.04, 1), rug=0.22, verniz=0.9, sheen=0.4)


def chave(sock, valor, quadro):
    sock.default_value = valor
    sock.keyframe_insert('default_value', frame=quadro)


fio.limpar()
fio.cena()
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 1, QUADROS
sc.render.fps = 24

m_esc = fio.material('escama', OPACO['cor'][:3], OPACO['rug'])
m_cor = fio.material('cortex', fio.CORTEX, 0.5)
_, esc = fio.criar_fio(fio.ABERTURA['aberto'], m_cor, m_esc, fechar_para=fio.ABERTURA['fechado'])

# escamas fechando (curva suave nos dois extremos)
kb = esc.data.shape_keys.key_blocks['fechada']
kb.value = 0.0
kb.keyframe_insert('value', frame=1)
kb.value = 1.0
kb.keyframe_insert('value', frame=QUADROS - 6)

# opaco -> brilho, acompanhando o fechamento
b = m_esc.node_tree.nodes['Principled BSDF']
for estado, q in ((OPACO, 12), (BRILHO, QUADROS - 4)):
    chave(b.inputs['Base Color'], estado['cor'], q)
    chave(b.inputs['Roughness'], estado['rug'], q)
    chave(b.inputs['Coat Weight'], estado['verniz'], q)
    chave(b.inputs['Sheen Weight'], estado['sheen'], q)

# a faixa de luz passa pelo fio, da raiz à ponta
faixa = bpy.data.objects['faixa']
faixa.location.x = -7
faixa.keyframe_insert('location', index=0, frame=24)
faixa.location.x = 6
faixa.keyframe_insert('location', index=0, frame=QUADROS)

# câmera se aproxima um pouco
cam = sc.camera
loc0 = cam.location.copy()
cam.keyframe_insert('location', frame=1)
cam.location = loc0.lerp((0.4, 0.2, 0.2), 0.08)
cam.keyframe_insert('location', frame=QUADROS)

for q in range(1, QUADROS + 1):
    if UNICO and q != UNICO:
        continue
    sc.frame_set(q)
    sc.render.filepath = f'{SAIDA}/q{q:03d}.png'
    bpy.ops.render.render(write_still=True)
    print('quadro', q, flush=True)
