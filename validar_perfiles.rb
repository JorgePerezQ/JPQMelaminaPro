#!/usr/bin/env ruby
# ==============================================================================
# Archivo: validar_perfiles.rb
# Descripción: Valida todos los muebles prediseñados contra las reglas del
#              carpintero definidas en reglas_del_proyecto.md
# ==============================================================================

require 'json'
require 'fileutils'
require 'set'

# Rutas
PERFILES_CONFIG = File.join(__dir__, 'jpq_melamina_pro', 'perfiles_config.json')
PERFILES_FACTORY = File.join(__dir__, 'jpq_melamina_pro', 'perfiles_factory.json')
REPORTE_FILE = File.join(__dir__, 'documentos', 'reporte_validacion_perfiles.md')

# ==============================================================================
# CLASE: ValidadorDePerfiles
# ==============================================================================
class ValidadorDePerfiles
  REGLAS = {
    repisa_15mm_max: 700,
    repisa_18mm_max: 800,
    piso_techo_max: 1000,
    lateral_max: 2400,
    profundidad_min: 150,
    profundidad_max: 650,
    zocalo_altura_min: 70,
    zocalo_altura_max: 100,
    zocalo_retranqueo_min: 35,
    zocalo_retranqueo_max: 50,
    zocalo_liston_sep_min: 150,
    zocalo_liston_sep_max: 600,
    ranura_ancho: 4,
    ranura_prof: 8,
    ranura_distancia: 18,
    cajon_ancho_min: 300,
    cajon_ancho_heavy_duty: 700,
    descuento_telescopica: 26,
    descuento_oculta: 21,
    descuento_metalica: 37.5,
    puerta_ancho_min: 250,
    puerta_ancho_max: 600,
    puerta_alto_max: 2100,
    corte_min: 50,
    corte_max: 2750,
    cocina_altura_final_min: 850,
    cocina_altura_final_max: 900,
    cocina_prof_carcasa: 580,
    closet_prof_min: 580,
    closet_prof_max: 600,
    escritorio_altura_min: 730,
    escritorio_altura_max: 750,
    escritorio_prof_min: 600,
    infantil_altura_max: 1000,
    senior_zona_alcance_min: 450,
    senior_zona_alcance_max: 1400,
    led_canal_ancho: 17,
    led_canal_prof: 7
  }.freeze

  def initialize
    @hallazgos = []
    @perfiles = []
    @estadisticas = { total: 0, conformes: 0, con_errores: 0, con_advertencias: 0 }
  end

  def cargar_perfiles
    if File.exist?(PERFILES_CONFIG)
      data = JSON.parse(File.read(PERFILES_CONFIG, encoding: 'UTF-8'))
      data['perfiles']&.each do |id, perfil|
        @perfiles << perfil.merge('fuente' => 'perfiles_config.json')
      end
    end

    if File.exist?(PERFILES_FACTORY)
      data = JSON.parse(File.read(PERFILES_FACTORY, encoding: 'UTF-8'))
      ids_existentes = @perfiles.map { |p| p['id'] }.to_set
      data['perfiles']&.each do |id, perfil|
        unless ids_existentes.include?(id)
          @perfiles << perfil.merge('fuente' => 'perfiles_factory.json')
        end
      end
    end

    @estadisticas[:total] = @perfiles.length
    puts "✓ Cargados #{@perfiles.length} perfiles únicos"
  end

  def validar_todos
    puts "\n=== Iniciando validación de #{@perfiles.length} perfiles ===\n"

    @perfiles.each_with_index do |perfil, idx|
      id = perfil['id'] || 'sin_id'
      nombre = perfil['nombre'] || 'Sin nombre'
      categoria = perfil['categoria'] || 'Sin categoría'
      puts "[#{idx + 1}/#{@perfiles.length}] Validando: #{nombre} (#{id})"

      hallazgos_perfil = []
      hallazgos_perfil.concat(validar_anti_pandeo(perfil))
      hallazgos_perfil.concat(validar_zocalo(perfil))
      hallazgos_perfil.concat(validar_fondos(perfil))
      hallazgos_perfil.concat(validar_profundidad(perfil))
      hallazgos_perfil.concat(validar_dimensiones_totales(perfil))
      hallazgos_perfil.concat(validar_tapacantos(perfil))
      hallazgos_perfil.concat(validar_proporciones_ergonomicas(perfil))
      hallazgos_perfil.concat(validar_integracion_luminica(perfil))
      hallazgos_perfil.concat(validar_completitud(perfil))
      hallazgos_perfil.concat(validar_no_absurdo(perfil))

      errores = hallazgos_perfil.select { |h| h[:tipo] == 'ERROR' }
      advertencias = hallazgos_perfil.select { |h| h[:tipo] == 'ADVERTENCIA' }

      if errores.empty? && advertencias.empty?
        @estadisticas[:conformes] += 1
      else
        @estadisticas[:con_errores] += 1 if errores.any?
        @estadisticas[:con_advertencias] += 1 if advertencias.any?
      end

      @hallazgos << {
        id: id,
        nombre: nombre,
        categoria: categoria,
        errores: errores,
        advertencias: advertencias,
        fuente: perfil['fuente']
      }
    end

    puts "\n✓ Validación completada"
  end

  def validar_anti_pandeo(perfil)
    hallazgos = []
    ancho = perfil['ancho_sugerido'] || 0
    alto = perfil['alto_sugerido'] || 0
    espesor = perfil['espesor_melamina'] || 18

    if alto > REGLAS[:lateral_max]
      hallazgos << {
        tipo: 'ERROR', regla: '2.1', campo: 'alto_sugerido',
        valor: "#{alto}mm",
        mensaje: "Altura #{alto}mm excede máximo de #{REGLAS[:lateral_max]}mm para laterales continuos"
      }
    end

    if alto > REGLAS[:piso_techo_max]
      hallazgos << {
        tipo: 'ADVERTENCIA', regla: '2.1', campo: 'alto_sugerido',
        valor: "#{alto}mm",
        mensaje: "Altura #{alto}mm puede causar pandeo en piso/techo sin soporte central (máx #{REGLAS[:piso_techo_max]}mm)"
      }
    end

    modulos = perfil['modulos_sugeridos'] || []
    modulos.each_with_index do |mod, mod_idx|
      cant_repisas = mod['cant_repisas'] || 0
      alto_mod = mod['alto'] || 0
      ancho_mod = mod['ancho_proporcional'] ? (ancho * mod['ancho_proporcional']).round : ancho

      if cant_repisas > 0 && alto_mod > 0
        vano_repisa = alto_mod / (cant_repisas + 1)
        max_repisa = espesor >= 18 ? REGLAS[:repisa_18mm_max] : REGLAS[:repisa_15mm_max]

        if vano_repisa > max_repisa
          hallazgos << {
            tipo: 'ADVERTENCIA', regla: '2.1',
            campo: "modulos_sugeridos[#{mod_idx}].alto",
            valor: "vano #{vano_repisa.round}mm",
            mensaje: "Módulo '#{mod['nombre']}': vano de repisa #{vano_repisa.round}mm excede límite de #{max_repisa}mm para melamina #{espesor}mm. Requiere parante vertical."
          }
        end
      end
    end

    hallazgos
  end

  def validar_zocalo(perfil)
    hallazgos = []
    altura_zocalo = perfil['altura_zocalo']
    retranqueo = perfil['retrans_zocalo']
    ancho = perfil['ancho_sugerido'] || 0
    cant_amarres = perfil['cant_amarres'] || 0

    if altura_zocalo && altura_zocalo > 0
      if altura_zocalo < REGLAS[:zocalo_altura_min]
        hallazgos << {
          tipo: 'ERROR', regla: '2.2', campo: 'altura_zocalo',
          valor: "#{altura_zocalo}mm",
          mensaje: "Zócalo de #{altura_zocalo}mm es menor al mínimo de #{REGLAS[:zocalo_altura_min]}mm"
        }
      end

      if altura_zocalo > REGLAS[:zocalo_altura_max]
        hallazgos << {
          tipo: 'ERROR', regla: '2.2', campo: 'altura_zocalo',
          valor: "#{altura_zocalo}mm",
          mensaje: "Zócalo de #{altura_zocalo}mm excede máximo de #{REGLAS[:zocalo_altura_max]}mm"
        }
      end

      if retranqueo && retranqueo > 0
        if retranqueo < REGLAS[:zocalo_retranqueo_min] || retranqueo > REGLAS[:zocalo_retranqueo_max]
          hallazgos << {
            tipo: 'ERROR', regla: '2.2', campo: 'retrans_zocalo',
            valor: "#{retranqueo}mm",
            mensaje: "Retranqueo de zócalo #{retranqueo}mm fuera de rango (#{REGLAS[:zocalo_retranqueo_min]}-#{REGLAS[:zocalo_retranqueo_max]}mm)"
          }
        end
      end

      if ancho > 0 && cant_amarres > 0
        separacion = ancho / (cant_amarres + 1)
        if separacion < REGLAS[:zocalo_liston_sep_min]
          hallazgos << {
            tipo: 'ERROR', regla: '2.2', campo: 'cant_amarres',
            valor: "separación #{separacion.round}mm",
            mensaje: "Separación de listones #{separacion.round}mm menor a mínima de #{REGLAS[:zocalo_liston_sep_min]}mm. Necesita más amarres."
          }
        end
        if separacion > REGLAS[:zocalo_liston_sep_max]
          hallazgos << {
            tipo: 'ADVERTENCIA', regla: '2.2', campo: 'cant_amarres',
            valor: "separación #{separacion.round}mm",
            mensaje: "Separación de listones #{separacion.round}mm excede máxima de #{REGLAS[:zocalo_liston_sep_max]}mm. Riesgo de pandeo."
          }
        end
      end
    end

    hallazgos
  end

  def validar_fondos(perfil)
    hallazgos = []
    mdf_metodo = perfil['mdf_metodo']
    dist_ranura = perfil['distancia_ranura']

    if mdf_metodo == 'ranura'
      if dist_ranura && dist_ranura != REGLAS[:ranura_distancia]
        hallazgos << {
          tipo: 'ERROR', regla: '2.3', campo: 'distancia_ranura',
          valor: "#{dist_ranura}mm",
          mensaje: "Distancia de ranura #{dist_ranura}mm debe ser #{REGLAS[:ranura_distancia]}mm según norma"
        }
      end
    end

    modulos = perfil['modulos_sugeridos'] || []
    modulos.each_with_index do |mod, mod_idx|
      if mod['tiene_fondo']
        unless mod['tipo_fondo']
          hallazgos << {
            tipo: 'ERROR', regla: '2.3',
            campo: "modulos_sugeridos[#{mod_idx}].tipo_fondo",
            valor: 'nil',
            mensaje: "Módulo '#{mod['nombre']}' tiene fondo pero no especifica tipo_fondo"
          }
        end

        if mod['tipo_fondo'] == 'mdf'
          unless mod['grosor_mdf'] && mod['grosor_mdf'] == 3
            hallazgos << {
              tipo: 'ADVERTENCIA', regla: '2.3',
              campo: "modulos_sugeridos[#{mod_idx}].grosor_mdf",
              valor: mod['grosor_mdf'] ? "#{mod['grosor_mdf']}mm" : 'nil',
              mensaje: "Módulo '#{mod['nombre']}': fondo MDF debería ser de 3mm"
            }
          end

          if mod['ancho_ranura_mdf'] && mod['ancho_ranura_mdf'] != REGLAS[:ranura_ancho]
            hallazgos << {
              tipo: 'ERROR', regla: '2.3',
              campo: "modulos_sugeridos[#{mod_idx}].ancho_ranura_mdf",
              valor: "#{mod['ancho_ranura_mdf']}mm",
              mensaje: "Módulo '#{mod['nombre']}': ancho de ranura debe ser #{REGLAS[:ranura_ancho]}mm"
            }
          end

          if mod['prof_ranura_mdf'] && mod['prof_ranura_mdf'] != REGLAS[:ranura_prof]
            hallazgos << {
              tipo: 'ERROR', regla: '2.3',
              campo: "modulos_sugeridos[#{mod_idx}].prof_ranura_mdf",
              valor: "#{mod['prof_ranura_mdf']}mm",
              mensaje: "Módulo '#{mod['nombre']}': profundidad de ranura debe ser #{REGLAS[:ranura_prof]}mm"
            }
          end
        end
      end
    end

    hallazgos
  end

  def validar_profundidad(perfil)
    hallazgos = []
    profs = [perfil['prof_baja'], perfil['prof_media'], perfil['prof_alta']].compact

    profs.each do |prof|
      next if prof.nil? || prof == 0
      if prof < REGLAS[:profundidad_min]
        hallazgos << {
          tipo: 'ERROR', regla: '2.1', campo: 'profundidad',
          valor: "#{prof}mm",
          mensaje: "Profundidad #{prof}mm menor a mínima estructural de #{REGLAS[:profundidad_min]}mm"
        }
      end
      if prof > REGLAS[:profundidad_max]
        hallazgos << {
          tipo: 'ADVERTENCIA', regla: '2.1', campo: 'profundidad',
          valor: "#{prof}mm",
          mensaje: "Profundidad #{prof}mm excede máxima funcional de #{REGLAS[:profundidad_max]}mm"
        }
      end
    end

    hallazgos
  end

  def validar_dimensiones_totales(perfil)
    hallazgos = []
    ancho = perfil['ancho_sugerido'] || 0
    alto = perfil['alto_sugerido'] || 0

    if ancho > 0 && ancho < REGLAS[:corte_min]
      hallazgos << {
        tipo: 'ERROR', regla: '2.7', campo: 'ancho_sugerido',
        valor: "#{ancho}mm",
        mensaje: "Ancho #{ancho}mm menor a mínimo de corte de #{REGLAS[:corte_min]}mm"
      }
    end

    if ancho > REGLAS[:corte_max]
      hallazgos << {
        tipo: 'ERROR', regla: '2.7', campo: 'ancho_sugerido',
        valor: "#{ancho}mm",
        mensaje: "Ancho #{ancho}mm excede máximo comercial de #{REGLAS[:corte_max]}mm"
      }
    end

    if alto > REGLAS[:corte_max]
      hallazgos << {
        tipo: 'ERROR', regla: '2.7', campo: 'alto_sugerido',
        valor: "#{alto}mm",
        mensaje: "Alto #{alto}mm excede máximo comercial de #{REGLAS[:corte_max]}mm"
      }
    end

    hallazgos
  end

  def validar_tapacantos(perfil)
    hallazgos = []
    tapacanto_frentes = perfil['tapacanto_frentes']
    tapacanto_interior = perfil['tapacanto_interior']
    valores_validos = ['Delgado_0.5mm', 'Delgado_0.45mm', 'Grueso_1mm', 'Grueso_2mm', 'Grueso_3mm']

    if tapacanto_frentes && !valores_validos.include?(tapacanto_frentes)
      hallazgos << {
        tipo: 'ERROR', regla: '2.6', campo: 'tapacanto_frentes',
        valor: tapacanto_frentes,
        mensaje: "Valor de tapacanto_frentes '#{tapacanto_frentes}' no reconocido"
      }
    end

    if tapacanto_interior && !valores_validos.include?(tapacanto_interior)
      hallazgos << {
        tipo: 'ERROR', regla: '2.6', campo: 'tapacanto_interior',
        valor: tapacanto_interior,
        mensaje: "Valor de tapacanto_interior '#{tapacanto_interior}' no reconocido"
      }
    end

    if tapacanto_frentes && !tapacanto_frentes.include?('Grueso')
      hallazgos << {
        tipo: 'ADVERTENCIA', regla: '2.6', campo: 'tapacanto_frentes',
        valor: tapacanto_frentes,
        mensaje: "Frentes deberían usar tapacanto grueso (1-3mm) para resistencia a impactos"
      }
    end

    hallazgos
  end

  def validar_proporciones_ergonomicas(perfil)
    hallazgos = []
    categoria = perfil['categoria'] || ''
    ancho = perfil['ancho_sugerido'] || 0
    alto = perfil['alto_sugerido'] || 0
    prof_baja = perfil['prof_baja'] || 0
    prof_media = perfil['prof_media'] || 0
    prof_alta = perfil['prof_alta'] || 0
    altura_zocalo = perfil['altura_zocalo'] || 0

    if categoria.include?('Cocina')
      altura_final = alto + altura_zocalo
      if altura_final < REGLAS[:cocina_altura_final_min] || altura_final > REGLAS[:cocina_altura_final_max]
        hallazgos << {
          tipo: 'ADVERTENCIA', regla: '3.1.A', campo: 'alto_sugerido',
          valor: "#{altura_final}mm",
          mensaje: "Cocina: altura final #{altura_final}mm fuera de rango ergonómico (#{REGLAS[:cocina_altura_final_min]}-#{REGLAS[:cocina_altura_final_max]}mm)"
        }
      end

      if prof_baja != REGLAS[:cocina_prof_carcasa]
        hallazgos << {
          tipo: 'ADVERTENCIA', regla: '3.1.A', campo: 'prof_baja',
          valor: "#{prof_baja}mm",
          mensaje: "Cocina: profundidad de carcasa recomendada es #{REGLAS[:cocina_prof_carcasa]}mm para mesón de 600mm"
        }
      end
    end

    if categoria.include?('Baño')
      if prof_baja > 0 && prof_baja < REGLAS[:bano_despeje_min]
        hallazgos << {
          tipo: 'ERROR', regla: '3.1.B', campo: 'prof_baja',
          valor: "#{prof_baja}mm",
          mensaje: "Baño: profundidad debe dejar despeje mínimo de #{REGLAS[:bano_despeje_min]}mm del piso"
        }
      end
    end

    if categoria.include?('Clóset') || categoria.include?('Dormitorio')
      if prof_baja > 0 && (prof_baja < REGLAS[:closet_prof_min] || prof_baja > REGLAS[:closet_prof_max])
        hallazgos << {
          tipo: 'ADVERTENCIA', regla: '3.1.C', campo: 'prof_baja',
          valor: "#{prof_baja}mm",
          mensaje: "Clóset/Dormitorio: profundidad #{prof_baja}mm fuera de rango (#{REGLAS[:closet_prof_min]}-#{REGLAS[:closet_prof_max]}mm) para colgado sin rozar"
        }
      end
    end

    if categoria.include?('Estudio') || categoria.include?('Gaming')
      altura_final = alto + altura_zocalo
      if altura_final > 0 && (altura_final < REGLAS[:escritorio_altura_min] || altura_final > REGLAS[:escritorio_altura_max])
        hallazgos << {
          tipo: 'ADVERTENCIA', regla: '3.1.D', campo: 'alto_sugerido',
          valor: "#{altura_final}mm",
          mensaje: "Escritorio: altura #{altura_final}mm fuera de rango ergonómico (#{REGLAS[:escritorio_altura_min]}-#{REGLAS[:escritorio_altura_max]}mm)"
        }
      end

      if prof_baja > 0 && prof_baja < REGLAS[:escritorio_prof_min]
        hallazgos << {
          tipo: 'ADVERTENCIA', regla: '3.1.D', campo: 'prof_baja',
          valor: "#{prof_baja}mm",
          mensaje: "Escritorio: profundidad #{prof_baja}mm menor a mínima recomendada de #{REGLAS[:escritorio_prof_min]}mm"
        }
      end
    end

    if categoria.include?('Infantil')
      if alto > REGLAS[:infantil_altura_max]
        hallazgos << {
          tipo: 'ERROR', regla: '3.1.F', campo: 'alto_sugerido',
          valor: "#{alto}mm",
          mensaje: "Infantil: altura #{alto}mm excede máximo de #{REGLAS[:infantil_altura_max]}mm para autonomía total"
        }
      end
    end

    hallazgos
  end

  def validar_integracion_luminica(perfil)
    hallazgos = []
    led_integrado = perfil['led_integrado']
    led_ubicacion = perfil['led_ubicacion']

    if led_integrado
      unless led_ubicacion && !led_ubicacion.empty? && led_ubicacion != 'ninguno'
        hallazgos << {
          tipo: 'ERROR', regla: '3.2', campo: 'led_ubicacion',
          valor: led_ubicacion,
          mensaje: "LED integrado pero sin ubicación especificada"
        }
      end
    end

    modulos = perfil['modulos_sugeridos'] || []
    modulos.each_with_index do |mod, mod_idx|
      if mod['tiene_fondo'] && mod['tipo_fondo'] == 'mdf'
        if mod['ancho_ranura_mdf'] && mod['ancho_ranura_mdf'] != REGLAS[:led_canal_ancho]
          hallazgos << {
            tipo: 'ADVERTENCIA', regla: '3.2',
            campo: "modulos_sugeridos[#{mod_idx}]",
            valor: "ranura #{mod['ancho_ranura_mdf']}x#{mod['prof_ranura_mdf']}mm",
            mensaje: "Módulo '#{mod['nombre']}': ranura LED debería ser #{REGLAS[:led_canal_ancho]}x#{REGLAS[:led_canal_prof]}mm"
          }
        end
      end
    end

    hallazgos
  end

  def validar_completitud(perfil)
    hallazgos = []
    campos_requeridos = %w[
      id nombre categoria ambiente edad_genero icono descripcion
      ancho_sugerido alto_sugerido prof_baja
      altura_zocalo tipo_montaje tipo_corredera mdf_metodo
      material_resistencia tapacanto_frentes tapacanto_interior
    ]

    campos_requeridos.each do |campo|
      unless perfil.key?(campo) && !perfil[campo].to_s.strip.empty?
        hallazgos << {
          tipo: 'ERROR', regla: 'COMPLETITUD', campo: campo,
          valor: perfil[campo],
          mensaje: "Campo requerido '#{campo}' faltante o vacío"
        }
      end
    end

    tiene_modulos = perfil['modulos_sugeridos']&.any? { |m| m['alto'] && m['alto'] > 0 }
    tiene_zonas = [perfil['prof_baja'], perfil['prof_media'], perfil['prof_alta']].compact.any? { |p| p > 0 }

    unless tiene_modulos || tiene_zonas
      hallazgos << {
        tipo: 'ERROR', regla: 'COMPLETITUD', campo: 'modulos_sugeridos/prof_*',
        valor: 'nil',
        mensaje: "Perfil sin módulos sugeridos ni zonas definidas - mueble incompleto"
      }
    end

    hallazgos
  end

  def validar_no_absurdo(perfil)
    hallazgos = []
    ancho = perfil['ancho_sugerido'] || 0
    alto = perfil['alto_sugerido'] || 0
    prof_baja = perfil['prof_baja'] || 0
    prof_media = perfil['prof_media'] || 0
    prof_alta = perfil['prof_alta'] || 0

    if ancho > 0 && alto > 0 && prof_baja > 0
      volumen = ancho * alto * prof_baja

      if volumen > 10_000_000
        hallazgos << {
          tipo: 'ERROR', regla: 'ABSURDO', campo: 'dimensiones',
          valor: "#{ancho}x{alto}x{prof_baja}mm",
          mensaje: "Volumen #{volumen / 1_000_000.round(1)}m³ es absurdamente grande para un mueble de melamina"
        }
      end

      if ancho < 200 || alto < 200 || prof_baja < 100
        hallazgos << {
          tipo: 'ERROR', regla: 'ABSURDO', campo: 'dimensiones',
          valor: "#{ancho}x{alto}x{prof_baja}mm",
          mensaje: "Dimensiones demasiado pequeñas para ser un mueble funcional"
        }
      end

      # Relación ancho/alto absurda (muy alto y muy angosto)
      if alto > 0 && ancho > 0
        ratio = alto.to_f / ancho
        if ratio > 5
          hallazgos << {
            tipo: 'ADVERTENCIA', regla: 'ABSURDO', campo: 'dimensiones',
            valor: "ratio H/W = #{ratio.round(1)}",
            mensaje: "Mueble muy alto y angosto (ratio #{ratio.round(1)}:1), riesgo de vuelco"
          }
        end
      end
    end

    # Validar coherencia de zonas
    if prof_media > 0 && prof_alta > 0
      zonas_definidas = [prof_baja, prof_media, prof_alta].count { |p| p > 0 }
      if zonas_definidas == 3
        altura_total_zonas = prof_baja + prof_media + prof_alta
        if (altura_total_zonas - alto).abs > 100
          hallazgos << {
            tipo: 'ADVERTENCIA', regla: 'COHERENCIA', campo: 'prof_*',
            valor: "suma zonas=#{altura_total_zonas}mm vs alto=#{alto}mm",
            mensaje: "Suma de zonas (#{altura_total_zonas}mm) difiere significativamente del alto total (#{alto}mm)"
          }
        end
      end
    end

    hallazgos
  end

  def generar_reporte
    File.write(REPORTE_FILE, generar_markdown, encoding: 'UTF-8')
    puts "\n✓ Reporte guardado en: #{REPORTE_FILE}"
  end

  def generar_markdown
    contenido = []
    contenido << "# Reporte de Validación de Muebles Prediseñados"
    contenido << "# ================================================"
    contenido << ""
    contenido << "**Fecha**: #{Time.now.strftime('%Y-%m-%d %H:%M')}"
    contenido << "**Total de perfiles validados**: #{@estadisticas[:total]}"
    contenido << "**Fuentes**: perfiles_config.json, perfiles_factory.json, profile_manager.rb"
    contenido << ""
    contenido << "## Resumen Ejecutivo"
    contenido << ""
    contenido << "| Métrica | Cantidad |"
    contenido << "|---------|----------|"
    contenido << "| Total de perfiles | #{@estadisticas[:total]} |"
    contenido << "| ✅ Conformes | #{@estadisticas[:conformes]} |"
    contenido << "| ❌ Con errores | #{@estadisticas[:con_errores]} |"
    contenido << "| ⚠️ Con advertencias | #{@estadisticas[:con_advertencias]} |"
    contenido << ""

    # Perfiles con errores
    con_problemas = @hallazgos.select { |h| h[:errores].any? }
    if con_problemas.any?
      contenido << "## Perfiles con Errores (#{con_problemas.length})"
      contenido << ""
      con_problemas.each do |h|
        contenido << "### ❌ #{h[:nombre]} (`#{h[:id}`})"
        contenido << "- **Categoría**: #{h[:categoria]}"
        contenido << "- **Fuente**: #{h[:fuente]}"
        contenido << ""
        h[:errores].each do |e|
          contenido << "- **Regla #{e[:regla]}** [#{e[:campo]}]: #{e[:mensaje]}"
        end
        contenido << ""
      end
    end

    # Perfiles con advertencias
    con_advertencias = @hallazgos.select { |h| h[:advertencias].any? && h[:errores].empty? }
    if con_advertencias.any?
      contenido << "## Perfiles con Advertencias (#{con_advertencias.length})"
      contenido << ""
      con_advertencias.each do |h|
        contenido << "### ⚠️ #{h[:nombre]} (`#{h[:id}`})"
        contenido << "- **Categoría**: #{h[:categoria]}"
        contenido << "- **Fuente**: #{h[:fuente]}"
        contenido << ""
        h[:advertencias].each do |a|
          contenido << "- **Regla #{a[:regla]}** [#{a[:campo]}]: #{a[:mensaje]}"
        end
        contenido << ""
      end
    end

    # Perfiles conformes
    conformes = @hallazgos.select { |h| h[:errores].empty? && h[:advertencias].empty? }
    if conformes.any?
      contenido << "## Perfiles Conformes (#{conformes.length})"
      contenido << ""
      conformes.each do |h|
        contenido << "- ✅ #{h[:nombre]} (`#{h[:id]}`) - #{h[:categoria]}"
      end
      contenido << ""
    end

    # Resumen por regla
    contenido << "## Resumen por Regla"
    contenido << ""
    reglas_count = Hash.new(0)
    @hallazgos.each do |h|
      (h[:errores] + h[:advertencias]).each do |hallazgo|
        reglas_count[hallazgo[:regla]] += 1
      end
    end

    contenido << "| Regla | Total Hallazgos |"
    contenido << "|-------|-----------------|"
    reglas_count.sort_by { |_, v| -v }.each do |regla, count|
      contenido << "| #{regla} | #{count} |"
    end
    contenido << ""

    contenido.join("\n")
  end
end

# ==============================================================================
# EJECUCIÓN
# ==============================================================================
validador = ValidadorDePerfiles.new
validador.cargar_perfiles
validador.validar_todos
validador.generar_reporte

puts "\n=== ESTADÍSTICAS ==="
stats = validador.instance_variable_get(:@estadisticas)
puts "Total: #{stats[:total]}"
puts "Conformes: #{stats[:conformes]}"
puts "Con errores: #{stats[:con_errores]}"
puts "Con advertencias: #{stats[:con_advertencias]}"
