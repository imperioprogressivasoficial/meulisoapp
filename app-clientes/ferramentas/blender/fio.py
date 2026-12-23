"""Retrato do fio em 3D (Blender/Cycles) para o card "Retrato do seu fio".

Camadas com fundo transparente, mesma câmera e mesma luz, que o app combina pelos registros do diário:
  fio-{fechado,medio,aberto}-{opaco,brilho}.png  -> escamas da cutícula (maciez) x reflexo (brilho)
  frizz.png                                      -> fios arrepiados (frizz), com o fio principal como recorte

Uso: blender-venv/bin/python fio.py <pasta-de-saida> [amostras]
"""
import math
import random
import sys

import bpy
from mathutils import Vector

SAIDA = sys.argv[1] if len(sys.argv) > 1 else '/tmp/fio'
AMOSTRAS = int(sys.argv[2]) if len(sys.argv) > 2 else 96
LARG, ALT = 1400, 700

ABERTURA = {'fechado': 2.0, 'medio': 9.0, 'aberto': 20.0}  # graus que a borda da escama levanta


def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(nome, cor, rugosidade, verniz=0.0, brilho_sat=0.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Roughness'].default_value = rugosidade
    b.inputs['Coat Weight'].default_value = verniz
    b.inputs['Coat Roughness'].default_value = 0.08
    b.inputs['Sheen Weight'].default_value = brilho_sat
    b.inputs['Sheen Tint'].default_value = (1.0, 0.86, 0.6, 1)
    b.inputs['Subsurface Weight'].default_value = 0.08
    b.inputs['Subsurface Radius'].default_value = (0.4, 0.22, 0.12)
    return m


def curva_fio(t):
    """Eixo do fio: entra pela esquerda e sai pela direita, com uma curva suave (t de 0 a 1)."""
    x = -7.2 + 14.4 * t
    y = 0.55 * math.sin(t * math.pi * 1.1 - 0.4)
    z = 0.35 * math.sin(t * math.pi * 0.9)
    return Vector((x, y, z))


def base_local(t):
    p0, p1 = curva_fio(max(0, t - 0.002)), curva_fio(min(1, t + 0.002))
    eixo = (p1 - p0).normalized()
    lado = eixo.cross(Vector((0, 0, 1))).normalized()
    cima = lado.cross(eixo).normalized()
    return eixo, lado, cima


def malha_escamas(abertura_graus, semente=7):
    """Vértices e faces de todas as escamas para uma abertura. Mesma semente = mesma topologia."""
    rnd = random.Random(semente)
    R = 0.5
    verts, faces = [], []
    passos = 46
    for k in range(passos):
        t = 0.015 + k * (0.97 / passos)
        comp = 14.4 * 0.97 / passos * 1.6  # comprimento da escama no espaço da cena (sobrepõe a seguinte)
        eixo, lado, cima = base_local(t)
        origem = curva_fio(t)
        setores = rnd.choice((4, 5, 5, 6))
        for s in range(setores):
            a0 = (s / setores) * 2 * math.pi + rnd.uniform(-0.25, 0.25) + k * 1.37
            largura = 2 * math.pi / setores * rnd.uniform(1.15, 1.45)
            fator = rnd.uniform(0.6, 1.35)
            lev = math.radians(abertura_graus * fator)
            nu, nv = 9, 4
            base = len(verts)
            fase_borda = rnd.uniform(0, 6)
            for iu in range(nu + 1):
                a = a0 + largura * iu / nu
                dirr = (lado * math.cos(a) + cima * math.sin(a))
                borda = 1.0 + 0.11 * math.sin(iu * 1.7 + fase_borda)  # borda irregular, como a cutícula de verdade
                for iv in range(nv + 1):
                    f = iv / nv
                    L = comp * f * borda
                    raio = R + 0.01 + 0.012 * f + math.sin(lev) * L * 0.9
                    verts.append(tuple(origem + eixo * (L * math.cos(lev)) + dirr * raio))
            for iu in range(nu):
                for iv in range(nv):
                    q = base + iu * (nv + 1) + iv
                    faces.append((q, q + 1, q + nv + 2, q + nv + 1))
    return verts, faces


def criar_fio(abertura_graus, mat_cortex, mat_escama, semente=7, fechar_para=None):
    """Córtex + escamas. Com `fechar_para`, a malha ganha a forma 'fechada' (shape key) para animar."""
    R = 0.5
    curva = bpy.data.curves.new('cortex', 'CURVE')
    curva.dimensions = '3D'
    curva.bevel_depth = R * 0.94
    curva.bevel_resolution = 10
    sp = curva.splines.new('BEZIER')
    n = 24
    sp.bezier_points.add(n - 1)
    for i, bp in enumerate(sp.bezier_points):
        bp.co = curva_fio(i / (n - 1))
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    cortex = bpy.data.objects.new('cortex', curva)
    bpy.context.collection.objects.link(cortex)
    cortex.data.materials.append(mat_cortex)

    verts, faces = malha_escamas(abertura_graus, semente)
    me = bpy.data.meshes.new('escamas')
    me.from_pydata(verts, [], faces)
    me.update()
    esc = bpy.data.objects.new('escamas', me)
    bpy.context.collection.objects.link(esc)
    esc.data.materials.append(mat_escama)
    if fechar_para is not None:
        esc.shape_key_add(name='aberta')
        k = esc.shape_key_add(name='fechada')
        v2, _ = malha_escamas(fechar_para, semente)
        for i, co in enumerate(v2):
            k.data[i].co = co
    sol = esc.modifiers.new('espessura', 'SOLIDIFY')
    sol.thickness = 0.018
    sub = esc.modifiers.new('suave', 'SUBSURF')
    sub.levels = sub.render_levels = 1
    for pol in me.polygons:
        pol.use_smooth = True
    return cortex, esc


def criar_frizz(mat, semente=3):
    """Fios finos e arrepiados que saem do fio principal."""
    rnd = random.Random(semente)
    objs = []
    for i in range(16):
        t = rnd.uniform(0.08, 0.92)
        eixo, lado, cima = base_local(t)
        a = rnd.uniform(-0.3, 1.3) * math.pi  # mais para cima e para os lados
        dirr = (lado * math.cos(a) + cima * abs(math.sin(a)) * 1.2).normalized()
        p = curva_fio(t) + dirr * 0.45
        curva = bpy.data.curves.new('frizz', 'CURVE')
        curva.dimensions = '3D'
        curva.bevel_depth = rnd.uniform(0.016, 0.026)
        curva.bevel_resolution = 3
        sp = curva.splines.new('NURBS')
        pts = 7
        sp.points.add(pts - 1)
        comp = rnd.uniform(1.6, 3.4)
        torcao = rnd.uniform(1.8, 3.4)
        for j in range(pts):
            f = j / (pts - 1)
            onda = Vector((math.sin(f * torcao * math.pi), math.cos(f * torcao * math.pi), 0)) * 0.22 * f
            q = p + dirr * (comp * f) + eixo * (rnd.uniform(-0.4, 0.8) * f) + onda
            sp.points[j].co = (*q, 1)
        sp.use_endpoint_u = True
        sp.order_u = 4
        ob = bpy.data.objects.new('frizz', curva)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(mat)
        objs.append(ob)
    return objs


def luz_area(nome, local, alvo, energia, tamanho, cor=(1, 0.96, 0.9)):
    d = bpy.data.lights.new(nome, 'AREA')
    d.energy = energia
    d.size = tamanho
    d.color = cor
    o = bpy.data.objects.new(nome, d)
    o.location = local
    bpy.context.collection.objects.link(o)
    direcao = Vector(alvo) - Vector(local)
    o.rotation_euler = direcao.to_track_quat('-Z', 'Y').to_euler()
    return o


def cena():
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = AMOSTRAS
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = LARG, ALT
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    mundo = bpy.data.worlds.new('mundo')
    mundo.use_nodes = True
    mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0.98, 0.95, 0.9, 1)
    mundo.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.55
    sc.world = mundo

    cam = bpy.data.cameras.new('cam')
    cam.lens = 52
    cam.dof.use_dof = True
    cam.dof.aperture_fstop = 3.2
    co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co)
    co.location = (2.6, -13.5, 5.0)
    alvo = Vector((0.4, 0.2, 0.2))
    from mathutils import Quaternion
    q = (alvo - co.location).to_track_quat('-Z', 'Y')
    co.rotation_euler = (q @ Quaternion((0, 0, 1), math.radians(-12))).to_euler()  # fio na diagonal
    cam.dof.focus_distance = (alvo - co.location).length
    sc.camera = co

    luz_area('chave', (-5, -6, 7), (0, 0, 0), 900, 5)
    luz_area('recorte', (4, 7, 3), (0, 0, 0), 1000, 3, (1, 0.8, 0.52))  # contorno dourado
    luz_area('preenche', (6, -5, -2), (0, 0, 0), 180, 6, (0.95, 0.97, 1))
    luz_area('faixa', (0, -3, 8), (0, 0, 0), 500, 1.2, (1, 0.93, 0.8))  # faixa de brilho no alto do fio


def render(caminho):
    bpy.context.scene.render.filepath = caminho
    bpy.ops.render.render(write_still=True)
    print('ok', caminho, flush=True)


CASTANHO = (0.20, 0.11, 0.055)
CORTEX = (0.16, 0.085, 0.04)

if __name__ == '__main__':
    so = sys.argv[3] if len(sys.argv) > 3 else None  # um nome para render só de teste
    for abertura, graus in ABERTURA.items():
        for acabamento in ('opaco', 'brilho'):
            nome = f'fio-{abertura}-{acabamento}'
            if so and so != nome:
                continue
            limpar(); cena()
            if acabamento == 'brilho':
                m_esc = material('escama', CASTANHO, 0.16, verniz=0.7, brilho_sat=0.25)
            else:
                m_esc = material('escama', (0.21, 0.13, 0.08), 0.62, verniz=0.0, brilho_sat=0.05)
            m_cor = material('cortex', CORTEX, 0.5)
            criar_fio(graus, m_cor, m_esc)
            render(f'{SAIDA}/{nome}.png')
    if not so or so == 'frizz':
        limpar(); cena()
        m_cor = material('cortex', CORTEX, 0.5)
        m_esc = material('escama', CASTANHO, 0.4)
        cortex, esc = criar_fio(ABERTURA['medio'], m_cor, m_esc)
        cortex.is_holdout = True
        esc.is_holdout = True
        criar_frizz(material('frizz', (0.24, 0.14, 0.075), 0.45, verniz=0.2))
        render(f'{SAIDA}/frizz.png')
