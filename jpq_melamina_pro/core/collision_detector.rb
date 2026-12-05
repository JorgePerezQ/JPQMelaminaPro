# ==============================================================================
# Archivo: jpq_melamina_pro/core/collision_detector.rb
# Descripción: Sistema de auditoría de colisiones volumétricas AABB.
#              Detecta solapamientos prohibidos entre piezas del modelo 3D
#              usando cajas envolventes alineadas con ejes (Axis-Aligned Bounding Box).
#              Regla: Se considera colisión prohibida cualquier penetración
#              mayor a 0.5mm en cualquiera de los 3 ejes (X, Y, Z).
# ==============================================================================

require 'sketchup.rb'

module JPQMelaminaPro
  module CollisionDetector
    class << self
      # ========================================================================
      # Método: auditar_modelo
      # Descripción: Escanea todas las piezas del modelo activo y detecta
      #              colisiones volumétricas prohibidas.
      # Retorno:
      #   - Hash con 'ok', 'colisiones' (array), 'total_piezas', 'advertencias'
      # ========================================================================
      def auditar_modelo
        model = Sketchup.active_model
        return { 'ok' => false, 'error' => 'No hay modelo activo.' } unless model

        piezas = recolectar_piezas_colisionables(model)
        return { 'ok' => false, 'error' => 'No se encontraron piezas para auditar.' } if piezas.empty?

        colisiones = []
        advertencias = []

        # Comparar cada par de piezas (algoritmo O(n²) - aceptable para muebles < 100 piezas)
        piezas.combination(2) do |p1, p2|
          resultado = verificar_colision(p1, p2)
          if resultado[:colisiona]
            colisiones << {
              'pieza_1' => p1[:nombre],
              'pieza_2' => p2[:nombre],
              'penetracion_x' => resultado[:penetracion_x].round(2),
              'penetracion_y' => resultado[:penetracion_y].round(2),
              'penetracion_z' => resultado[:penetracion_z].round(2),
              'penetracion_max' => resultado[:penetracion_max].round(2),
              'severidad' => severidad_colision(resultado[:penetracion_max])
            }
          elsif resultado[:penetracion_max] > 0
            advertencias << {
              'pieza_1' => p1[:nombre],
              'pieza_2' => p2[:nombre],
              'penetracion_max' => resultado[:penetracion_max].round(2),
              'mensaje' => 'Proximidad cercana detectada'
            }
          end
        end

        {
          'ok' => colisiones.empty?,
          'total_piezas' => piezas.length,
          'total_colisiones' => colisiones.length,
          'total_advertencias' => advertencias.length,
          'colisiones' => colisiones,
          'advertencias' => advertencias,
          'cumple_norma' => colisiones.empty?
        }
      end

      # ========================================================================
      # Método: verificar_colision
      # Descripción: Compara dos piezas mediante AABB y calcula penetración.
      # Retorno:
      #   - Hash con 'colisiona' (bool) y penetraciones por eje
      # ========================================================================
      def verificar_colision(pieza1, pieza2)
        tolerancia = WorkshopConstants::TOLERANCIA_COLISION_MM

        # Calcular superposición en cada eje
        overlap_x = calcular_superposicion(
          pieza1[:min_x], pieza1[:max_x],
          pieza2[:min_x], pieza2[:max_x]
        )
        overlap_y = calcular_superposicion(
          pieza1[:min_y], pieza1[:max_y],
          pieza2[:min_y], pieza2[:max_y]
        )
        overlap_z = calcular_superposicion(
          pieza1[:min_z], pieza1[:max_z],
          pieza2[:min_z], pieza2[:max_z]
        )

        penetracion_max = [overlap_x, overlap_y, overlap_z].max

        {
          colisiona: penetracion_max > tolerancia,
          penetracion_x: overlap_x,
          penetracion_y: overlap_y,
          penetracion_z: overlap_z,
          penetracion_max: penetracion_max
        }
      end

      # ========================================================================
      # Método: calcular_superposicion
      # Descripción: Calcula la distancia de superposición entre dos intervalos.
      # ========================================================================
      def calcular_superposicion(min1, max1, min2, max2)
        # Si no hay superposición, retornar 0
        return 0.0 if max1 <= min2 || max2 <= min1

        # Calcular penetración
        [max1, max2].min - [min1, min2].max
      end

      # ========================================================================
      # Método: recolectar_piezas_colisionables
      # Descripción: Extrae todas las piezas con diccionario DespieceMela del modelo.
      # ========================================================================
      def recolectar_piezas_colisionables(model)
        piezas = []

        model.entities.each do |ent|
          recolectar_recursivo(ent, piezas)
        end

        piezas
      end

      # ========================================================================
      # Método: recolectar_recursivo
      # Descripción: Recorre el árbol de entidades recursivamente.
      # ========================================================================
      def recolectar_recursivo(entidad, acumulador)
        if entidad.is_a?(Sketchup::Group) || entidad.is_a?(Sketchup::ComponentInstance)
          dict = entidad.attribute_dictionary('DespieceMela')
          if dict && dict['pieza_nombre']
            bounds = entidad.bounds
            acumulador << {
              entidad: entidad,
              nombre: dict['pieza_nombre'],
              modulo_id: dict['modulo_id'],
              pieza_id: dict['pieza_id'],
              min_x: bounds.min.x,
              max_x: bounds.max.x,
              min_y: bounds.min.y,
              max_y: bounds.max.y,
              min_z: bounds.min.z,
              max_z: bounds.max.z,
              centro_x: bounds.center.x,
              centro_y: bounds.center.y,
              centro_z: bounds.center.z
            }
          end

          # Recorrer entidades hijas
          if entidad.respond_to?(:entities)
            entidad.entities.each do |child|
              recolectar_recursivo(child, acumulador)
            end
          end
        end
      end

      # ========================================================================
      # Método: severidad_colision
      # Descripción: Clasifica la severidad de una colisión según la penetración.
      # ========================================================================
      def severidad_colision(penetracion_mm)
        if penetracion_mm > 10.0
          'CRÍTICA'
        elsif penetracion_mm > 5.0
          'ALTA'
        elsif penetracion_mm > 2.0
          'MEDIA'
        else
          'BAJA'
        end
      end

      # ========================================================================
      # Método: generar_reporte_colisiones
      # Descripción: Genera un reporte legible de colisiones para el usuario.
      # ========================================================================
      def generar_reporte_colisiones(resultado)
        return "✅ No se detectaron colisiones. El modelo cumple con la norma AABB." if resultado['ok']

        reporte = []
        reporte << "❌ AUDITORÍA DE COLISIONES - RESULTADO: NO CONFORME"
        reporte << "Total de piezas auditadas: #{resultado['total_piezas']}"
        reporte << "Total de colisiones detectadas: #{resultado['total_colisiones']}"
        reporte << "Total de advertencias: #{resultado['total_advertencias']}"
        reporte << ""

        unless resultado['colisiones'].empty?
          reporte << "=== COLISIONES DETECTADAS ==="
          resultado['colisiones'].each_with_index do |col, idx|
            reporte << "#{idx + 1}. #{col['pieza_1']} ↔ #{col['pieza_2']}"
            reporte << "   Penetración: X=#{col['penetracion_x']}mm, Y=#{col['penetracion_y']}mm, Z=#{col['penetracion_z']}mm"
            reporte << "   Penetración máxima: #{col['penetracion_max']}mm (Severidad: #{col['severidad']})"
            reporte << ""
          end
        end

        unless resultado['advertencias'].empty?
          reporte << "=== ADVERTENCIAS DE PROXIMIDAD ==="
          resultado['advertencias'].each_with_index do |adv, idx|
            reporte << "#{idx + 1}. #{adv['pieza_1']} ↔ #{adv['pieza_2']}"
            reporte << "   Proximidad: #{adv['penetracion_max']}mm"
            reporte << ""
          end
        end

        reporte.join("\n")
      end
    end
  end
end
