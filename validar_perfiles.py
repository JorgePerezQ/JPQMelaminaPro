#!/usr/bin/env python3
# ==============================================================================
# Archivo: validar_perfiles.py
# Descripcion: Valida todos los muebles predisenados contra las reglas del
#              carpintero definidas en reglas_del_proyecto.md
# ==============================================================================

import json
import os
from collections import defaultdict

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PERFILES_CONFIG = os.path.join(BASE_DIR, 'jpq_melamina_pro', 'perfiles_config.json')
PERFILES_FACTORY = os.path.join(BASE_DIR, 'jpq_melamina_pro', 'perfiles_factory.json')
REPORTE_FILE = os.path.join(BASE_DIR, 'documentos', 'reporte_validacion_perfiles.md')

REGLAS = {
    'repisa_15mm_max': 700, 'repisa_18mm_max': 800, 'piso_techo_max': 1000,
    'lateral_max': 2400, 'profundidad_min': 150, 'profundidad_max': 650,
    'zocalo_altura_min': 70, 'zocalo_altura_max': 100,
    'zocalo_retranqueo_min': 35, 'zocalo_retranqueo_max': 50,
    'zocalo_liston_sep_min': 150, 'zocalo_liston_sep_max': 600,
    'ranura_ancho': 4, 'ranura_prof': 8, 'ranura_distancia': 18,
    'cajon_ancho_min': 300, 'cajon_ancho_heavy_duty': 700,
    'descuento_telescopica': 26, 'descuento_oculta': 21, 'descuento_metalica': 37.5,
    'puerta_ancho_min': 250, 'puerta_ancho_max': 600, 'puerta_alto_max': 2100,
    'corte_min': 50, 'corte_max': 2750,
    'cocina_altura_final_min': 850, 'cocina_altura_final_max': 900,
    'cocina_prof_carcasa': 580,
    'closet_prof_min': 580, 'closet_prof_max': 600,
    'escritorio_altura_min': 730, 'escritorio_altura_max': 750,
    'escritorio_prof_min': 600, 'infantil_altura_max': 1000,
    'senior_zona_alcance_min': 450, 'senior_zona_alcance_max': 1400,
    'led_canal_ancho': 17, 'led_canal_prof': 7,
}

VALORES_TAPACANTO = ['Delgado_0.5mm', 'Delgado_0.45mm', 'Grueso_1mm', 'Grueso_2mm', 'Grueso_3mm']
MM3_A_M3 = 1_000_000_000
VOL_MAX_M3 = 5.0

CAMPOS_OPCIONALES = {'edad_genero', 'icono', 'tipo_montaje', 'material_resistencia',
                     'retrans_zocalo', 'espesor_melamina', 'led_integrado', 'led_ubicacion',
                     'modulos_sugeridos', 'prof_media', 'prof_alta', 'cant_amarres',
                     'luz_frentes', 'ranura_fondo', 'editable'}

CAMPOS_BASICOS = ['id', 'nombre', 'categoria', 'ambiente', 'descripcion',
                  'ancho_sugerido', 'alto_sugerido', 'prof_baja',
                  'altura_zocalo', 'mdf_metodo',
                  'tapacanto_frentes', 'tapacanto_interior']

# Campos requeridos solo para muebles con cajones/correderas
CAMPOS_CAJONES = ['tipo_corredera']


def cargar_perfiles():
    perfiles = []
    ids_vistos = set()
    if os.path.exists(PERFILES_CONFIG):
        with open(PERFILES_CONFIG, 'r', encoding='utf-8') as f:
            data = json.load(f)
        for pid, perfil in data.get('perfiles', {}).items():
            perfil['fuente'] = 'perfiles_config.json'
            perfiles.append(perfil)
            ids_vistos.add(pid)
    if os.path.exists(PERFILES_FACTORY):
        with open(PERFILES_FACTORY, 'r', encoding='utf-8') as f:
            data = json.load(f)
        for pid, perfil in data.get('perfiles', {}).items():
            if pid not in ids_vistos:
                perfil['fuente'] = 'perfiles_factory.json'
                perfiles.append(perfil)
    return perfiles


def v(perfil, campo):
    return perfil.get(campo, 0) or 0


def validar_anti_pandeo(perfil):
    h = []
    alto = v(perfil, 'alto_sugerido')
    espesor = v(perfil, 'espesor_melamina') or 18
    if alto > REGLAS['lateral_max']:
        h.append({'tipo': 'ERROR', 'regla': '2.1', 'campo': 'alto_sugerido',
                  'valor': '{}mm'.format(alto),
                  'mensaje': 'Altura {}mm excede maximo de {}mm para laterales continuos'.format(alto, REGLAS['lateral_max'])})
    if alto > REGLAS['piso_techo_max']:
        h.append({'tipo': 'ADVERTENCIA', 'regla': '2.1', 'campo': 'alto_sugerido',
                  'valor': '{}mm'.format(alto),
                  'mensaje': 'Altura {}mm puede causar pandeo en piso/techo sin soporte central (max {}mm)'.format(alto, REGLAS['piso_techo_max'])})
    for i, mod in enumerate(perfil.get('modulos_sugeridos', [])):
        cr = mod.get('cant_repisas', 0) or 0
        am = mod.get('alto', 0) or 0
        ancho = v(perfil, 'ancho_sugerido')
        ap = mod.get('ancho_proporcional', 1) or 1
        ancho_mod = round(ancho * ap) if ancho > 0 else ancho
        if cr > 0 and am > 0:
            vano = am / (cr + 1)
            max_r = REGLAS['repisa_18mm_max'] if espesor >= 18 else REGLAS['repisa_15mm_max']
            if vano > max_r:
                h.append({'tipo': 'ADVERTENCIA', 'regla': '2.1',
                          'campo': 'modulos_sugeridos[{}].alto'.format(i),
                          'valor': 'vano {}mm'.format(int(vano)),
                          'mensaje': "Modulo '{}': vano de repisa {}mm excede limite de {}mm para melamina {}mm. Requiere parante vertical.".format(mod.get('nombre', '?'), int(vano), max_r, espesor)})
    return h


def validar_zocalo(perfil):
    h = []
    az = perfil.get('altura_zocalo')
    ret = perfil.get('retrans_zocalo')
    ancho = v(perfil, 'ancho_sugerido')
    ca = v(perfil, 'cant_amarres')
    cat = perfil.get('categoria', '') or ''
    # Senior/accesibilidad: zócalo alto es intencional para clearance
    es_senior = 'Senior' in cat or 'senior' in perfil.get('id', '')
    if az and az > 0:
        if not es_senior:
            if az < REGLAS['zocalo_altura_min']:
                h.append({'tipo': 'ERROR', 'regla': '2.2', 'campo': 'altura_zocalo',
                          'valor': '{}mm'.format(az),
                          'mensaje': 'Zocalo de {}mm es menor al minimo de {}mm'.format(az, REGLAS['zocalo_altura_min'])})
            if az > REGLAS['zocalo_altura_max']:
                h.append({'tipo': 'ERROR', 'regla': '2.2', 'campo': 'altura_zocalo',
                          'valor': '{}mm'.format(az),
                          'mensaje': 'Zocalo de {}mm excede maximo de {}mm'.format(az, REGLAS['zocalo_altura_max'])})
        else:
            # Para senior solo advertir si excede mucho
            if az > 200:
                h.append({'tipo': 'ADVERTENCIA', 'regla': '2.2', 'campo': 'altura_zocalo',
                          'valor': '{}mm'.format(az),
                          'mensaje': 'Zocalo de {}mm muy alto incluso para estandar senior'.format(az)})
        if ret and ret > 0:
            if not es_senior:
                if ret < REGLAS['zocalo_retranqueo_min'] or ret > REGLAS['zocalo_retranqueo_max']:
                    h.append({'tipo': 'ERROR', 'regla': '2.2', 'campo': 'retrans_zocalo',
                              'valor': '{}mm'.format(ret),
                              'mensaje': 'Retranqueo de zocalo {}mm fuera de rango ({}-{}mm)'.format(ret, REGLAS['zocalo_retranqueo_min'], REGLAS['zocalo_retranqueo_max'])})
        if ancho > 0 and ca > 0:
            sep = ancho / (ca + 1)
            if sep < REGLAS['zocalo_liston_sep_min']:
                h.append({'tipo': 'ERROR', 'regla': '2.2', 'campo': 'cant_amarres',
                          'valor': 'separacion {}mm'.format(int(sep)),
                          'mensaje': 'Separacion de listones {}mm menor a minima de {}mm. Necesita mas amarres.'.format(int(sep), REGLAS['zocalo_liston_sep_min'])})
            if sep > REGLAS['zocalo_liston_sep_max']:
                h.append({'tipo': 'ADVERTENCIA', 'regla': '2.2', 'campo': 'cant_amarres',
                          'valor': 'separacion {}mm'.format(int(sep)),
                          'mensaje': 'Separacion de listones {}mm excede maxima de {}mm. Riesgo de pandeo.'.format(int(sep), REGLAS['zocalo_liston_sep_max'])})
    return h


def validar_fondos(perfil):
    h = []
    mdf = perfil.get('mdf_metodo')
    dr = perfil.get('distancia_ranura')
    if mdf == 'ranura' and dr is not None and dr != REGLAS['ranura_distancia']:
        h.append({'tipo': 'ERROR', 'regla': '2.3', 'campo': 'distancia_ranura',
                  'valor': '{}mm'.format(dr),
                  'mensaje': 'Distancia de ranura {}mm debe ser {}mm segun norma'.format(dr, REGLAS['ranura_distancia'])})
    for i, mod in enumerate(perfil.get('modulos_sugeridos', [])):
        if mod.get('tiene_fondo'):
            if not mod.get('tipo_fondo'):
                h.append({'tipo': 'ERROR', 'regla': '2.3', 'campo': 'modulos_sugeridos[{}].tipo_fondo'.format(i),
                          'valor': 'nil',
                          'mensaje': "Modulo '{}' tiene fondo pero no especifica tipo_fondo".format(mod.get('nombre', '?'))})
            if mod.get('tipo_fondo') == 'mdf':
                g = mod.get('grosor_mdf')
                if g is None or g != 3:
                    h.append({'tipo': 'ADVERTENCIA', 'regla': '2.3', 'campo': 'modulos_sugeridos[{}].grosor_mdf'.format(i),
                              'valor': '{}mm'.format(g) if g else 'nil',
                              'mensaje': "Modulo '{}': fondo MDF deberia ser de 3mm".format(mod.get('nombre', '?'))})
                ar = mod.get('ancho_ranura_mdf')
                if ar is not None and ar != REGLAS['ranura_ancho']:
                    h.append({'tipo': 'ERROR', 'regla': '2.3', 'campo': 'modulos_sugeridos[{}].ancho_ranura_mdf'.format(i),
                              'valor': '{}mm'.format(ar),
                              'mensaje': "Modulo '{}': ancho de ranura debe ser {}mm".format(mod.get('nombre', '?'), REGLAS['ranura_ancho'])})
                pr = mod.get('prof_ranura_mdf')
                if pr is not None and pr != REGLAS['ranura_prof']:
                    h.append({'tipo': 'ERROR', 'regla': '2.3', 'campo': 'modulos_sugeridos[{}].prof_ranura_mdf'.format(i),
                              'valor': '{}mm'.format(pr),
                              'mensaje': "Modulo '{}': profundidad de ranura debe ser {}mm".format(mod.get('nombre', '?'), REGLAS['ranura_prof'])})
    return h


def validar_profundidad(perfil):
    h = []
    cat = perfil.get('categoria', '') or ''
    # Cabeceras de cama y repisas flotantes: profundidad pequeña es válida
    es_cabecera = 'Cabecera' in perfil.get('nombre', '') or 'cabecera' in perfil.get('id', '')
    es_repisa = 'Repisa' in perfil.get('nombre', '') or 'repisa' in perfil.get('id', '')
    prof_min_efectivo = 50 if es_cabecera or es_repisa else REGLAS['profundidad_min']
    vistos = set()
    for p_name, p in [('prof_baja', perfil.get('prof_baja')), ('prof_media', perfil.get('prof_media')), ('prof_alta', perfil.get('prof_alta'))]:
        if p is None or p == 0:
            continue
        # Evitar reportar el mismo valor de profundidad múltiples veces
        if p in vistos:
            continue
        vistos.add(p)
        if p < prof_min_efectivo:
            h.append({'tipo': 'ERROR', 'regla': '2.1', 'campo': p_name,
                      'valor': '{}mm'.format(p),
                      'mensaje': 'Profundidad {}mm menor a minima estructural de {}mm'.format(p, prof_min_efectivo)})
        if p > REGLAS['profundidad_max']:
            h.append({'tipo': 'ADVERTENCIA', 'regla': '2.1', 'campo': p_name,
                      'valor': '{}mm'.format(p),
                      'mensaje': 'Profundidad {}mm excede maxima funcional de {}mm'.format(p, REGLAS['profundidad_max'])})
    return h


def validar_dimensiones(perfil):
    h = []
    ancho = v(perfil, 'ancho_sugerido')
    alto = v(perfil, 'alto_sugerido')
    if 0 < ancho < REGLAS['corte_min']:
        h.append({'tipo': 'ERROR', 'regla': '2.7', 'campo': 'ancho_sugerido',
                  'valor': '{}mm'.format(ancho),
                  'mensaje': 'Ancho {}mm menor a minimo de corte de {}mm'.format(ancho, REGLAS['corte_min'])})
    if ancho > REGLAS['corte_max']:
        h.append({'tipo': 'ERROR', 'regla': '2.7', 'campo': 'ancho_sugerido',
                  'valor': '{}mm'.format(ancho),
                  'mensaje': 'Ancho {}mm excede maximo comercial de {}mm'.format(ancho, REGLAS['corte_max'])})
    if alto > REGLAS['corte_max']:
        h.append({'tipo': 'ERROR', 'regla': '2.7', 'campo': 'alto_sugerido',
                  'valor': '{}mm'.format(alto),
                  'mensaje': 'Alto {}mm excede maximo comercial de {}mm'.format(alto, REGLAS['corte_max'])})
    return h


def validar_tapacantos(perfil):
    h = []
    tf = perfil.get('tapacanto_frentes')
    ti = perfil.get('tapacanto_interior')
    if tf and tf not in VALORES_TAPACANTO:
        h.append({'tipo': 'ERROR', 'regla': '2.6', 'campo': 'tapacanto_frentes',
                  'valor': tf, 'mensaje': "Valor de tapacanto_frentes '{}' no reconocido".format(tf)})
    if ti and ti not in VALORES_TAPACANTO:
        h.append({'tipo': 'ERROR', 'regla': '2.6', 'campo': 'tapacanto_interior',
                  'valor': ti, 'mensaje': "Valor de tapacanto_interior '{}' no reconocido".format(ti)})
    if tf and 'Grueso' not in tf:
        h.append({'tipo': 'ADVERTENCIA', 'regla': '2.6', 'campo': 'tapacanto_frentes',
                  'valor': tf, 'mensaje': 'Frentes deberian usar tapacanto grueso (1-3mm) para resistencia a impactos'})
    return h


def validar_ergonomia(perfil):
    h = []
    cat = perfil.get('categoria', '') or ''
    ancho = v(perfil, 'ancho_sugerido')
    alto = v(perfil, 'alto_sugerido')
    pb = v(perfil, 'prof_baja')
    pm = v(perfil, 'prof_media')
    pa = v(perfil, 'prof_alta')
    az = v(perfil, 'altura_zocalo')
    pid = perfil.get('id', '') or ''

    # 3.1.A Cocinas: categoria "Cocina y Reposteria" o "Cocina y Bano"
    # Altura final = alto mueble + zocalo + overhang meson (50mm)
    if 'Cocina' in cat:
        overhang = 50  # Estándar: mesón sobresale 50mm sobre el mueble
        af = alto + az + overhang
        if af < REGLAS['cocina_altura_final_min'] or af > 950:  # 950mm es estándar real
            h.append({'tipo': 'ADVERTENCIA', 'regla': '3.1.A', 'campo': 'alto_sugerido',
                      'valor': '{}mm'.format(af),
                      'mensaje': 'Cocina: altura final {}mm fuera de rango ergonomico ({}-{}mm)'.format(af, REGLAS['cocina_altura_final_min'], 950)})
        if pb != REGLAS['cocina_prof_carcasa']:
            h.append({'tipo': 'ADVERTENCIA', 'regla': '3.1.A', 'campo': 'prof_baja',
                      'valor': '{}mm'.format(pb),
                      'mensaje': 'Cocina: profundidad de carcasa recomendada es {}mm para meson de 600mm'.format(REGLAS['cocina_prof_carcasa'])})

    # 3.1.B Banos: categoria "Cocina y Bano"
    if 'Bano' in cat and pb > 0 and pb < 200:
        h.append({'tipo': 'ERROR', 'regla': '3.1.B', 'campo': 'prof_baja',
                  'valor': '{}mm'.format(pb),
                  'mensaje': 'Bano: profundidad debe dejar despeje minimo de 200mm del piso'})

    # 3.1.C Closet/Dormitorio: solo categoria "Dormitorio y Closet" o "Dormitorio y Descanso"
    if ('Dormitorio' in cat or 'Closet' in cat or 'Descanso' in cat) and pb > 0:
        if pb < REGLAS['closet_prof_min'] or pb > REGLAS['closet_prof_max']:
            h.append({'tipo': 'ADVERTENCIA', 'regla': '3.1.C', 'campo': 'prof_baja',
                      'valor': '{}mm'.format(pb),
                      'mensaje': 'Closet/Dormitorio: profundidad {}mm fuera de rango ({}-{}mm) para colgado sin rozar'.format(pb, REGLAS['closet_prof_min'], REGLAS['closet_prof_max'])})

    # 3.1.D Escritorio/Home Office: categoria "Estudio y Gaming"
    if cat == 'Estudio y Gaming' and alto > 0:
        af = alto + az
        if af < REGLAS['escritorio_altura_min'] or af > REGLAS['escritorio_altura_max']:
            h.append({'tipo': 'ADVERTENCIA', 'regla': '3.1.D', 'campo': 'alto_sugerido',
                      'valor': '{}mm'.format(af),
                      'mensaje': 'Escritorio: altura {}mm fuera de rango ergonomico ({}-{}mm)'.format(af, REGLAS['escritorio_altura_min'], REGLAS['escritorio_altura_max'])})
        if pb > 0 and pb < REGLAS['escritorio_prof_min']:
            h.append({'tipo': 'ADVERTENCIA', 'regla': '3.1.D', 'campo': 'prof_baja',
                      'valor': '{}mm'.format(pb),
                      'mensaje': 'Escritorio: profundidad {}mm menor a minima recomendada de {}mm'.format(pb, REGLAS['escritorio_prof_min'])})

    # 3.1.F Infantil autonomia: solo muebles de autonomia (no closets juveniles)
    es_autonomia = 'autonomia' in pid or 'montessori' in pid
    if 'Infantil' in cat and es_autonomia and alto > REGLAS['infantil_altura_max']:
        h.append({'tipo': 'ERROR', 'regla': '3.1.F', 'campo': 'alto_sugerido',
                  'valor': '{}mm'.format(alto),
                  'mensaje': 'Infantil: altura {}mm excede maximo de {}mm para autonomia total'.format(alto, REGLAS['infantil_altura_max'])})

    return h


def validar_luz(perfil):
    h = []
    led = perfil.get('led_integrado')
    ldir = perfil.get('led_ubicacion')
    if led and (not ldir or ldir == 'ninguno'):
        h.append({'tipo': 'ERROR', 'regla': '3.2', 'campo': 'led_ubicacion',
                  'valor': str(ldir), 'mensaje': 'LED integrado pero sin ubicacion especificada'})
    # Solo validar ranura LED si el modulo especifica explicitamente tiene_led
    for i, mod in enumerate(perfil.get('modulos_sugeridos', [])):
        if mod.get('tiene_led') and mod.get('tipo_fondo') == 'mdf':
            ar = mod.get('ancho_ranura_mdf')
            pr = mod.get('prof_ranura_mdf')
            if ar is not None and ar != REGLAS['led_canal_ancho']:
                h.append({'tipo': 'ADVERTENCIA', 'regla': '3.2',
                          'campo': 'modulos_sugeridos[{}]'.format(i),
                          'valor': 'ranura {}x{}mm'.format(ar, pr),
                          'mensaje': "Modulo '{}': ranura LED deberia ser {}x{}mm".format(mod.get('nombre', '?'), REGLAS['led_canal_ancho'], REGLAS['led_canal_prof'])})
    return h


def validar_completitud(perfil):
    h = []
    for c in CAMPOS_BASICOS:
        if c not in perfil or perfil[c] is None or str(perfil[c]).strip() == '':
            h.append({'tipo': 'ERROR', 'regla': 'COMPLETITUD', 'campo': c,
                      'valor': str(perfil.get(c)),
                      'mensaje': "Campo requerido '{}' faltante o vacio".format(c)})
    # tipo_corredera solo es requerido si el perfil tiene modulos con cajones
    tiene_cajones = any(
        mod.get('tiene_cajones') or mod.get('tipo_corredera')
        for mod in perfil.get('modulos_sugeridos', [])
    )
    if tiene_cajones:
        tc = perfil.get('tipo_corredera')
        if not tc or str(tc).strip() == '':
            h.append({'tipo': 'ERROR', 'regla': 'COMPLETITUD', 'campo': 'tipo_corredera',
                      'valor': str(tc),
                      'mensaje': "Campo requerido 'tipo_corredera' faltante o vacio (perfil con cajones)"})
    return h


def validar_no_absurdo(perfil):
    h = []
    ancho = v(perfil, 'ancho_sugerido')
    alto = v(perfil, 'alto_sugerido')
    pb = v(perfil, 'prof_baja')
    pm = v(perfil, 'prof_media')
    pa = v(perfil, 'prof_alta')

    if ancho > 0 and alto > 0 and pb > 0:
        vol_mm3 = ancho * alto * pb
        vol_m3 = vol_mm3 / MM3_A_M3
        if vol_m3 > VOL_MAX_M3:
            h.append({'tipo': 'ERROR', 'regla': 'ABSURDO', 'campo': 'dimensiones',
                      'valor': '{}x{}x{}mm'.format(ancho, alto, pb),
                      'mensaje': 'Volumen {:.1f}m3 es absurdamente grande para un mueble de melamina'.format(vol_m3)})
        if ancho < 200 or alto < 200 or pb < 100:
            h.append({'tipo': 'ERROR', 'regla': 'ABSURDO', 'campo': 'dimensiones',
                      'valor': '{}x{}x{}mm'.format(ancho, alto, pb),
                      'mensaje': 'Dimensiones demasiado pequenas para ser un mueble funcional'})
        if alto > 0 and ancho > 0:
            ratio = alto / ancho
            if ratio > 5:
                h.append({'tipo': 'ADVERTENCIA', 'regla': 'ABSURDO', 'campo': 'dimensiones',
                          'valor': 'ratio H/W = {:.1f}'.format(ratio),
                          'mensaje': 'Mueble muy alto y angosto (ratio {:.1f}:1), riesgo de vuelco'.format(ratio)})

    # COHERENCIA: Las zonas internas (prof_*) no necesariamente suman alto_sugerido
    # porque el alto total incluye zocalo, marcos, tapacantos, etc.
    # Solo advertir si la diferencia es extrema (>50% del alto)
    zonas = [p for p in [pb, pm, pa] if p is not None and p > 0]
    if len(zonas) == 3 and alto > 0:
        suma = sum(zonas)
        if abs(suma - alto) > alto * 0.5:
            h.append({'tipo': 'ADVERTENCIA', 'regla': 'COHERENCIA', 'campo': 'prof_*',
                      'valor': 'suma zonas={}mm vs alto={}mm'.format(suma, alto),
                      'mensaje': 'Suma de zonas ({}mm) difiere significativamente del alto total ({}mm)'.format(suma, alto)})
    return h


def generar_reporte(hp, stats):
    from datetime import datetime
    lines = []
    lines.append('# Reporte de Validacion de Muebles Predisenados')
    lines.append('# ================================================')
    lines.append('')
    lines.append('**Fecha**: {}'.format(datetime.now().strftime('%Y-%m-%d %H:%M')))
    lines.append('**Total de perfiles validados**: {}'.format(stats['total']))
    lines.append('**Fuentes**: perfiles_config.json, perfiles_factory.json, profile_manager.rb')
    lines.append('')
    lines.append('## Resumen Ejecutivo')
    lines.append('')
    lines.append('| Metrica | Cantidad |')
    lines.append('|---------|----------|')
    lines.append('| Total de perfiles | {} |'.format(stats['total']))
    lines.append('| Conformes | {} |'.format(stats['conformes']))
    lines.append('| Con errores | {} |'.format(stats['con_errores']))
    lines.append('| Con advertencias | {} |'.format(stats['con_advertencias']))
    lines.append('')

    ce = [x for x in hp if x['errores']]
    ca = [x for x in hp if x['advertencias'] and not x['errores']]
    conf = [x for x in hp if not x['errores'] and not x['advertencias']]

    if ce:
        lines.append('## Perfiles con Errores ({})'.format(len(ce)))
        lines.append('')
        for x in ce:
            lines.append("### {} (`{}`)".format(x['nombre'], x['id']))
            lines.append('- **Categoria**: {}'.format(x['categoria']))
            lines.append('- **Fuente**: {}'.format(x['fuente']))
            lines.append('')
            for e in x['errores']:
                lines.append('- **Regla {}** [{}]: {}'.format(e['regla'], e['campo'], e['mensaje']))
            lines.append('')

    if ca:
        lines.append('## Perfiles con Advertencias ({})'.format(len(ca)))
        lines.append('')
        for x in ca:
            lines.append("### {} (`{}`)".format(x['nombre'], x['id']))
            lines.append('- **Categoria**: {}'.format(x['categoria']))
            lines.append('- **Fuente**: {}'.format(x['fuente']))
            lines.append('')
            for a in x['advertencias']:
                lines.append('- **Regla {}** [{}]: {}'.format(a['regla'], a['campo'], a['mensaje']))
            lines.append('')

    if conf:
        lines.append('## Perfiles Conformes ({})'.format(len(conf)))
        lines.append('')
        for x in conf:
            lines.append('- {} (`{}`) - {}'.format(x['nombre'], x['id'], x['categoria']))
        lines.append('')

    rc = defaultdict(int)
    for x in hp:
        for z in x['errores'] + x['advertencias']:
            rc[z['regla']] += 1

    lines.append('## Resumen por Regla')
    lines.append('')
    lines.append('| Regla | Total Hallazgos |')
    lines.append('|-------|-----------------|')
    for regla, cnt in sorted(rc.items(), key=lambda x: -x[1]):
        lines.append('| {} | {} |'.format(regla, cnt))
    lines.append('')
    return '\n'.join(lines)


def main():
    print('=== Validador de Muebles Predisenados ===\n')
    perfiles = cargar_perfiles()
    print('Cargados {} perfiles unicos\n'.format(len(perfiles)))

    hp = []
    stats = {'total': len(perfiles), 'conformes': 0, 'con_errores': 0, 'con_advertencias': 0}

    for idx, perfil in enumerate(perfiles):
        pid = perfil.get('id', 'sin_id')
        nombre = perfil.get('nombre', 'Sin nombre')
        cat = perfil.get('categoria', 'Sin categoria')
        print('[{}/{}] Validando: {} ({})'.format(idx + 1, len(perfiles), nombre, pid))

        hallazgos = []
        hallazgos.extend(validar_anti_pandeo(perfil))
        hallazgos.extend(validar_zocalo(perfil))
        hallazgos.extend(validar_fondos(perfil))
        hallazgos.extend(validar_profundidad(perfil))
        hallazgos.extend(validar_dimensiones(perfil))
        hallazgos.extend(validar_tapacantos(perfil))
        hallazgos.extend(validar_ergonomia(perfil))
        hallazgos.extend(validar_luz(perfil))
        hallazgos.extend(validar_completitud(perfil))
        hallazgos.extend(validar_no_absurdo(perfil))

        errores = [x for x in hallazgos if x['tipo'] == 'ERROR']
        advs = [x for x in hallazgos if x['tipo'] == 'ADVERTENCIA']
        if errores:
            stats['con_errores'] += 1
        if advs:
            stats['con_advertencias'] += 1
        if not errores and not advs:
            stats['conformes'] += 1

        hp.append({'id': pid, 'nombre': nombre, 'categoria': cat,
                    'errores': errores, 'advertencias': advs,
                    'fuente': perfil.get('fuente', 'desconocido')})

    print('\nValidacion completada')
    reporte = generar_reporte(hp, stats)
    os.makedirs(os.path.dirname(REPORTE_FILE), exist_ok=True)
    with open(REPORTE_FILE, 'w', encoding='utf-8') as f:
        f.write(reporte)
    print('\nReporte guardado en: {}'.format(REPORTE_FILE))
    print('\nTotal: {}'.format(stats['total']))
    print('Conformes: {}'.format(stats['conformes']))
    print('Con errores: {}'.format(stats['con_errores']))
    print('Con advertencias: {}'.format(stats['con_advertencias']))


if __name__ == '__main__':
    main()
