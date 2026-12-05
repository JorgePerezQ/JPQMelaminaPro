# ==============================================================================
# Archivo: jpq_melamina_pro/core/validation_engine.rb
# Descripción: Motor de validaciones de carpintería en runtime.
#              Aplica las reglas del proyecto para detectar errores de diseño
#              antes de la fabricación: anti-pandeo, dimensiones mínimas,
#              correderas, bisagras, zócalos, etc.
# ==============================================================================

require 'sketchup.rb'

module JPQMelaminaPro
  module ValidationEngine
    class << self
      # ========================================================================
      # Método: validar_modulo
      # Descripción: Ejecuta todas las validaciones sobre un módulo completo.
      # Retorno:
      #   - Hash con 'ok', 'errores' (críticos), 'advertencias' (warnings)
      # ========================================================================
      def validar_modulo(modulo = nil)
        model = Sketchup.active_model
        return { 'ok' => false, 'error' => 'No hay modelo activo.' } unless model

        modulo ||= obtener_modulo_objetivo(model)
        return { 'ok' => false, 'error' => 'Selecciona un módulo para validar.' } unless modulo

        dict = modulo.attribute_dictionary('DespieceMelaModulo')
        return { 'ok' => false, 'error' => 'El elemento no es un módulo JPQMelaminaPro.' } unless dict

        errores = []
        advertencias = []

        # 1. Validar dimensiones generales del módulo
        validar_dimensiones_modulo(dict, errores, advertencias)

        # 2. Validar anti-pandeo de repisas
        validar_anti_pandeo(modulo, dict, errores, advertencias)

        # 3. Validar zócalo sanitario
        validar_zocalo(dict, errores, advertencias)

        # 4. Validar cajoneras
        validar_cajoneras(modulo, dict, errores, advertencias)

        # 5. Validar puertas
        validar_puertas(modulo, dict, errores, advertencias)

        # 6. Validar fondo y ranuras
        validar_fondo(modulo, dict, errores, advertencias)

        {
          'ok' => errores.empty?,
          'modulo_id' => dict['modulo_id'],
          'errores' => errores,
          'advertencias' => advertencias,
          'total_errores' => errores.length,
          'total_advertencias' => advertencias.length,
          'cumple_norma' => errores.empty?
        }
      end

      # ========================================================================
      # Método: validar_dimensiones_modulo
      # Descripción: Verifica que las dimensiones del módulo estén dentro de
      #              los límites estructurales mínimos.
      # ========================================================================
      def validar_dimensiones_modulo(dict, errores, advertencias)
        ancho = dict['ancho_mm'].to_f
        alto = dict['alto_mm'].to_f
        prof = dict['prof_mm'].to_f

        if ancho < WorkshopConstants::MODULO_ANCHO_MIN
          errores << "Ancho de módulo (#{ancho.round(1)}mm) menor al mínimo estructural (#{WorkshopConstants::MODULO_ANCHO_MIN}mm)"
        end

        if alto < WorkshopConstants::MODULO_ALTO_MIN
          errores << "Alto de módulo (#{alto.round(1)}mm) menor al mínimo estructural (#{WorkshopConstants::MODULO_ALTO_MIN}mm)"
        end

        if prof < WorkshopConstants::PROFUNDIDAD_MIN_ESTRUCTURAL
          errores << "Profundidad (#{prof.round(1)}mm) menor a la mínima estructural (#{WorkshopConstants::PROFUNDIDAD_MIN_ESTRUCTURAL}mm)"
        elsif prof > WorkshopConstants::PROFUNDIDAD_MAX_FUNCIONAL
          advertencias << "Profundidad (#{prof.round(1)}mm) excede el máximo funcional (#{WorkshopConstants::PROFUNDIDAD_MAX_FUNCIONAL}mm)"
        end
      end

      # ========================================================================
      # Método: validar_anti_pandeo
      # Descripción: Verifica que los vanos libres de repisas no excedan
      #              los límites anti-pandeo según el espesor de melamina.
      # ========================================================================
      def validar_anti_pandeo(modulo, dict, errores, advertencias)
        espesor = dict['espesor_mm'].to_f
        alto_total = dict['alto_mm'].to_f
        ancho_total = dict['ancho_mm'].to_f
        zocalo = dict['zocalo_mm'].to_f rescue 0

        # Buscar repisas en el módulo
        modulo.entities.each do |ent|
          next unless ent.is_a?(Sketchup::Group)
          dict_pieza = ent.attribute_dictionary('DespieceMela')
          next unless dict_pieza

          nombre = dict_pieza['pieza_nombre'].to_s
          next unless nombre =~ /Repisa|Estante|Piso|Techo/i

          # Calcular vano libre
          vano_libre = case nombre
                       when /Piso|Techo/i
                         ancho_total - (2 * espesor)
                       else
                         # Para repisas, calcular vano entre apoyos
                         ancho_total - (2 * espesor)
                       end

          unless WorkshopConstants.vanos_anti_pandeo_ok?(espesor, vano_libre)
            advertencias << "Vano de #{nombre} (#{vano_libre.round(1)}mm) excede límite anti-pandeo para melamina #{espesor}mm"
          end
        end
      end

      # ========================================================================
      # Método: validar_zocalo
      # Descripción: Verifica que el zócalo cumpla con las dimensiones normadas.
      # ========================================================================
      def validar_zocalo(dict, errores, advertencias)
        zocalo_altura = dict['zocalo_mm'].to_f rescue 0
        zocalo_retranqueo = dict['retranqueo_zocalo_mm'].to_f rescue 0

        if zocalo_altura > 0
          unless WorkshopConstants.zocalo_valido?(zocalo_altura, zocalo_retranqueo)
            advertencias << "Zócalo: altura #{zocalo_altura.round(1)}mm o retranqueo #{zocalo_retranqueo.round(1)}mm fuera de rango normado"
          end
        end
      end

      # ========================================================================
      # Método: validar_cajoneras
      # Descripción: Verifica dimensiones de cajones y correderas.
      # ========================================================================
      def validar_cajoneras(modulo, dict, errores, advertencias)
        ancho_mod = dict['ancho_mm'].to_f
        espesor = dict['espesor_mm'].to_f

        modulo.entities.each do |ent|
          next unless ent.is_a?(Sketchup::Group)
          dict_pieza = ent.attribute_dictionary('DespieceMela')
          next unless dict_pieza

          nombre = dict_pieza['pieza_nombre'].to_s
          next unless nombre =~ /Frente Cajón|Cajón/i

          ancho_frente = dict_pieza['largo_bruto_mm'].to_f

          if ancho_frente < WorkshopConstants::CAJON_ANCHO_MIN
            errores << "Cajón '#{nombre}' con ancho #{ancho_frente.round(1)}mm menor al mínimo (#{WorkshopConstants::CAJON_ANCHO_MIN}mm)"
          elsif ancho_frente > WorkshopConstants::CAJON_ANCHO_REFUERZO
            advertencias << "Cajón '#{nombre}' con ancho #{ancho_frente.round(1)}mm requiere refuerzo Heavy Duty"
          end
        end
      end

      # ========================================================================
      # Método: validar_puertas
      # Descripción: Verifica dimensiones de puertas y bisagras.
      # ========================================================================
      def validar_puertas(modulo, dict, errores, advertencias)
        modulo.entities.each do |ent|
          next unless ent.is_a?(Sketchup::Group)
          dict_pieza = ent.attribute_dictionary('DespieceMela')
          next unless dict_pieza

          nombre = dict_pieza['pieza_nombre'].to_s
          next unless nombre =~ /Puerta/i

          ancho_puerta = dict_pieza['largo_bruto_mm'].to_f
          alto_puerta = dict_pieza['ancho_bruto_mm'].to_f

          unless WorkshopConstants.puerta_ancho_valido?(ancho_puerta)
            if ancho_puerta > WorkshopConstants::PUERTA_ANCHO_MAX
              advertencias << "Puerta '#{nombre}' ancha (#{ancho_puerta.round(1)}mm) - requiere división en 2 hojas"
            else
              errores << "Puerta '#{nombre}' con ancho #{ancho_puerta.round(1)}mm menor al mínimo (#{WorkshopConstants::PUERTA_ANCHO_MIN}mm)"
            end
          end

          if alto_puerta > WorkshopConstants::PUERTA_ALTURA_MAX
            advertencias << "Puerta '#{nombre}' alta (#{alto_puerta.round(1)}mm) - verificar refuerzo y bisagras"
          end

          # Verificar cantidad de bisagras
          bisagras_nec = WorkshopConstants.bisagras_requeridas(alto_puerta)
          bisagras_actuales = dict_pieza['bisagras'] ? JSON.parse(dict_pieza['bisagras'])['cantidad'] : 0
          if bisagras_actuales > 0 && bisagras_actuales < bisagras_nec
            advertencias << "Puerta '#{nombre}' necesita #{bisagras_nec} bisagras (tiene #{bisagras_actuales})"
          end
        end
      end

      # ========================================================================
      # Método: validar_fondo
      # Descripción: Verifica configuración de fondo y ranuras.
      # ========================================================================
      def validar_fondo(modulo, dict, errores, advertencias)
        # Buscar fondo en el módulo
        tiene_fondo = modulo.entities.any? do |ent|
          ent.is_a?(Sketchup::Group) &&
            ent.attribute_dictionary('DespieceMela') &&
            ent.attribute_dictionary('DespieceMela')['pieza_nombre'].to_s =~ /Fondo/i
        end

        unless tiene_fondo
          advertencias << "Módulo sin fondo configurado - considerar agregar fondo MDF ranurado"
        end
      end

      # ========================================================================
      # Método: obtener_modulo_objetivo
      # Descripción: Obtiene el módulo seleccionado o el último activo.
      # ========================================================================
      def obtener_modulo_objetivo(model)
        sel = model.selection
        modulo = sel.find { |e| e.attribute_dictionary('DespieceMelaModulo') }
        modulo ||= CabinetBuilder.ultimo_modulo_activo if defined?(CabinetBuilder) && CabinetBuilder.ultimo_modulo_activo && CabinetBuilder.ultimo_modulo_activo.valid?
        modulo
      end

      # ========================================================================
      # Método: generar_reporte_validacion
      # Descripción: Genera reporte legible de validación.
      # ========================================================================
      def generar_reporte_validacion(resultado)
        return "✅ Módulo '#{resultado['modulo_id']}' cumple con todas las normas de carpintería." if resultado['ok']

        reporte = []
        reporte << "⚠️ VALIDACIÓN DE MÓDULO '#{resultado['modulo_id']}'"
        reporte << "Resultado: #{resultado['cumple_norma'] ? 'CONFORME' : 'NO CONFORME'}"
        reporte << ""

        unless resultado['errores'].empty?
          reporte << "=== ERRORES CRÍTICOS (#{resultado['total_errores']}) ==="
          resultado['errores'].each_with_index do |err, idx|
            reporte << "#{idx + 1}. ❌ #{err}"
          end
          reporte << ""
        end

        unless resultado['advertencias'].empty?
          reporte << "=== ADVERTENCIAS (#{resultado['total_advertencias']}) ==="
          resultado['advertencias'].each_with_index do |adv, idx|
            reporte << "#{idx + 1}. ⚠️ #{adv}"
          end
          reporte << ""
        end

        reporte.join("\n")
      end
    end
  end
end
