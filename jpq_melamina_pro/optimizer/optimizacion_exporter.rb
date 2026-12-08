# ==============================================================================
# Archivo: jpq_melamina_pro/optimizer/optimizacion_exporter.rb
# Descripción: Exportador SEPARADO del resultado de optimización de corte
#              (Fase 5 del plan). No exporta el despiece: exporta las planchas
#              ya calculadas, con la posición real de cada pieza, el orden de
#              corte y todos los cortes especiales disponibles.
#
#              Salidas:
#                - CSV de planchas  (una fila por pieza colocada).
#                - CSV de resumen   (planchas y m² por material + totales).
#                - Excel XML Spreadsheet 2003 con dos hojas ("Planchas" y
#                  "Resumen"), abrible en Excel/LibreOffice sin gemas externas.
#
#              El módulo es autónomo: no requiere SketchUp para construir el
#              contenido (solo para pedir la ruta si no se suministra), de modo
#              que puede probarse con Ruby puro.
#
#              Módulo ADITIVO (Regla 3.5): no modifica exportadores existentes.
# ==============================================================================

require 'csv'
require 'json'

module JPQMelaminaPro
  class OptimizacionExporter
    # Cabeceras del CSV/Excel de planchas (una fila por pieza colocada).
    CABECERAS_PLANCHAS = [
      'Plancha', 'Material', 'Espesor (mm)', 'Largo plancha (mm)', 'Ancho plancha (mm)',
      'Orden corte', 'Pieza', 'ID', 'X (mm)', 'Y (mm)', 'Largo pieza (mm)', 'Ancho pieza (mm)',
      'Girada', 'Ranura', 'Herraje', 'Mecanizados', 'Luz LED', 'Puerta',
      'Aprovechamiento (%)', 'Merma (%)'
    ].freeze

    # Cabeceras del CSV/Excel de resumen.
    CABECERAS_RESUMEN = [
      'Material', 'Espesor (mm)', 'Planchas', 'Piezas', 'm2 util', 'm2 bruta', 'Merma (%)'
    ].freeze

    class << self
      # ========================================================================
      # Método: exportar_csv_planchas
      # Descripción: Construye y guarda el CSV de planchas.
      # ========================================================================
      def exportar_csv_planchas(resultado, ruta = nil, separador = ';')
        contenido = construir_csv_planchas(resultado, separador)
        guardar(contenido, ruta, 'Optimizacion_Planchas', 'csv', 'Guardar planchas CSV')
      end

      # ========================================================================
      # Método: exportar_csv_resumen
      # Descripción: Construye y guarda el CSV de resumen por material.
      # ========================================================================
      def exportar_csv_resumen(resultado, ruta = nil, separador = ';')
        contenido = construir_csv_resumen(resultado, separador)
        guardar(contenido, ruta, 'Optimizacion_Resumen', 'csv', 'Guardar resumen CSV')
      end

      # ========================================================================
      # Método: exportar_excel
      # Descripción: Construye y guarda el libro Excel XML (dos hojas).
      # ========================================================================
      def exportar_excel(resultado, ruta = nil)
        contenido = construir_excel(resultado)
        guardar(contenido, ruta, 'Optimizacion_Corte', 'xls', 'Guardar optimizacion Excel')
      end

      # ========================================================================
      # Método: construir_csv_planchas
      # Descripción: Devuelve el CSV de planchas como String (sin escribir disco).
      # ========================================================================
      def construir_csv_planchas(resultado, separador = ';')
        lineas = []
        lineas << CSV.generate_line(CABECERAS_PLANCHAS, col_sep: separador, row_sep: "\r\n")

        tableros(resultado).each_with_index do |t, i|
          numero = numero_plancha(t, i)
          material = texto(t, 'material')
          espesor = espesor_tablero(t)
          largo = numero_de(t, 'largo')
          ancho = numero_de(t, 'ancho')
          aprov = numero_de(t, 'aprovechamiento')
          merma = numero_de(t, 'desperdicio_pct')

          piezas(t).each do |p|
            lineas << CSV.generate_line([
              fmt(numero),
              material,
              fmt(espesor),
              fmt(largo),
              fmt(ancho),
              fmt(numero_de(p, 'orden_corte')),
              texto(p, 'nombre'),
              texto(p, 'id'),
              fmt(numero_de(p, 'x')),
              fmt(numero_de(p, 'y')),
              fmt(numero_de(p, 'w')),
              fmt(numero_de(p, 'h')),
              verdadero?(p, 'rotada') ? 'SI' : 'NO',
              texto(p, 'ranura'),
              texto_herraje(p),
              etiqueta_mecanizados(p),
              verdadero?(p, 'mecanizado_led') ? 'SI' : 'NO',
              verdadero?(p, 'es_puerta') ? 'SI' : 'NO',
              fmt(aprov),
              fmt(merma)
            ], col_sep: separador, row_sep: "\r\n")
          end
        end

        lineas.join
      end

      # ========================================================================
      # Método: construir_csv_resumen
      # Descripción: Devuelve el CSV de resumen como String (sin escribir disco).
      # ========================================================================
      def construir_csv_resumen(resultado, separador = ';')
        filas = resumen_por_material(resultado)
        lineas = []
        lineas << CSV.generate_line(CABECERAS_RESUMEN, col_sep: separador, row_sep: "\r\n")

        filas[:detalle].each do |f|
          lineas << CSV.generate_line([
            f[:material], fmt(f[:espesor]), fmt(f[:planchas]), fmt(f[:piezas]),
            fmt(f[:m2_util]), fmt(f[:m2_bruta]), fmt(f[:merma_pct])
          ], col_sep: separador, row_sep: "\r\n")
        end

        total = filas[:total]
        lineas << CSV.generate_line([
          'TOTAL', '', fmt(total[:planchas]), fmt(total[:piezas]),
          fmt(total[:m2_util]), fmt(total[:m2_bruta]), fmt(total[:merma_pct])
        ], col_sep: separador, row_sep: "\r\n")

        lineas.join
      end

      # ========================================================================
      # Método: construir_excel
      # Descripción: Devuelve el libro Excel XML (Spreadsheet 2003) como String.
      # ========================================================================
      def construir_excel(resultado)
        resumen = resumen_por_material(resultado)
        <<~XML
          <?xml version="1.0" encoding="UTF-8"?>
          <?mso-application progid="Excel.Sheet"?>
          <Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
           xmlns:o="urn:schemas-microsoft-com:office:office"
           xmlns:x="urn:schemas-microsoft-com:office:excel"
           xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
           xmlns:html="http://www.w3.org/TR/REC-html40">
           <Styles>
            <Style ss:ID="Default" ss:Name="Normal">
             <Alignment ss:Vertical="Center"/>
             <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#000000"/>
            </Style>
            <Style ss:ID="Titulo">
             <Font ss:FontName="Calibri" ss:Size="15" ss:Bold="1" ss:Color="#1E3A8A"/>
            </Style>
            <Style ss:ID="Subtitulo">
             <Font ss:FontName="Calibri" ss:Size="10" ss:Italic="1" ss:Color="#475569"/>
            </Style>
            <Style ss:ID="HeaderTabla">
             <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
             <Interior ss:Color="#2563EB" ss:Pattern="Solid"/>
             <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
             <Borders>
              <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
             </Borders>
            </Style>
            <Style ss:ID="DatoCentro">
             <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
             <Borders>
              <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
             </Borders>
            </Style>
            <Style ss:ID="DatoNumero">
             <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
             <NumberFormat ss:Format="#,##0.00"/>
             <Borders>
              <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
             </Borders>
            </Style>
            <Style ss:ID="TotalFila">
             <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#1E293B"/>
             <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>
            </Style>
           </Styles>
           <Worksheet ss:Name="Planchas">
            <Table>
             <Column ss:Width="55"/>
             <Column ss:Width="170"/>
             <Column ss:Width="60"/>
             <Column ss:Width="80"/>
             <Column ss:Width="80"/>
             <Column ss:Width="55"/>
             <Column ss:Width="150"/>
             <Column ss:Width="70"/>
             <Column ss:Width="55"/>
             <Column ss:Width="55"/>
             <Column ss:Width="70"/>
             <Column ss:Width="70"/>
             <Column ss:Width="50"/>
             <Column ss:Width="90"/>
             <Column ss:Width="120"/>
             <Column ss:Width="150"/>
             <Column ss:Width="55"/>
             <Column ss:Width="55"/>
             <Column ss:Width="80"/>
             <Column ss:Width="60"/>
             <Row ss:Height="24">
              <Cell ss:MergeAcross="19" ss:StyleID="Titulo"><Data ss:Type="String">JPQMelaminaPro - Optimizacion de corte por plancha</Data></Cell>
             </Row>
             <Row ss:Height="16">
              <Cell ss:MergeAcross="19" ss:StyleID="Subtitulo"><Data ss:Type="String">#{xml_esc(fecha_local)} | Planchas: #{tableros(resultado).length} | m2 utiles: #{fmt(resumen[:total][:m2_util])} | Merma: #{fmt(resumen[:total][:merma_pct])} %</Data></Cell>
             </Row>
             <Row ss:Height="8"/>
             <Row ss:Height="20">
              #{CABECERAS_PLANCHAS.map { |c| "<Cell ss:StyleID=\"HeaderTabla\"><Data ss:Type=\"String\">#{xml_esc(c)}</Data></Cell>" }.join("\n      ")}
             </Row>
             #{filas_excel_planchas(resultado)}
            </Table>
           </Worksheet>
           <Worksheet ss:Name="Resumen">
            <Table>
             <Column ss:Width="190"/>
             <Column ss:Width="70"/>
             <Column ss:Width="70"/>
             <Column ss:Width="70"/>
             <Column ss:Width="80"/>
             <Column ss:Width="80"/>
             <Column ss:Width="70"/>
             <Row ss:Height="24">
              <Cell ss:MergeAcross="6" ss:StyleID="Titulo"><Data ss:Type="String">JPQMelaminaPro - Resumen de material</Data></Cell>
             </Row>
             <Row ss:Height="16">
              <Cell ss:MergeAcross="6" ss:StyleID="Subtitulo"><Data ss:Type="String">#{xml_esc(fecha_local)}</Data></Cell>
             </Row>
             <Row ss:Height="8"/>
             <Row ss:Height="20">
              #{CABECERAS_RESUMEN.map { |c| "<Cell ss:StyleID=\"HeaderTabla\"><Data ss:Type=\"String\">#{xml_esc(c)}</Data></Cell>" }.join("\n      ")}
             </Row>
             #{filas_excel_resumen(resumen)}
            </Table>
           </Worksheet>
          </Workbook>
        XML
      end

      private

      # ----------------------------------------------------------------------
      # Acceso tolerante a Hash con claves String o Symbol.
      # ----------------------------------------------------------------------
      def valor(hash, clave)
        return nil unless hash.respond_to?(:[])
        return hash[clave] if hash.key?(clave)
        return hash[clave.to_sym] if hash.key?(clave.to_sym)
        nil
      end

      def texto(hash, clave)
        v = valor(hash, clave)
        v.nil? ? '' : v.to_s
      end

      def numero_de(hash, clave)
        v = valor(hash, clave)
        n = v.to_f
        n.finite? ? n : 0.0
      end

      def verdadero?(hash, clave)
        v = valor(hash, clave)
        v == true || v.to_s.downcase == 'true' || v.to_s == '1'
      end

      def tableros(resultado)
        lista = valor(resultado, 'tableros')
        lista.is_a?(Array) ? lista : []
      end

      def piezas(tablero)
        lista = valor(tablero, 'piezas')
        lista.is_a?(Array) ? lista : []
      end

      def numero_plancha(tablero, indice)
        v = valor(tablero, 'numero_global')
        v = valor(tablero, 'numero') if v.nil?
        v.nil? ? (indice + 1) : v
      end

      # El packer Ruby no propaga el espesor en el tablero: se toma de la
      # primera pieza para que el CSV coincida con el del motor JS.
      def espesor_tablero(tablero)
        v = valor(tablero, 'espesor')
        return v.to_f unless v.nil?
        primera = piezas(tablero).first
        primera ? numero_de(primera, 'espesor') : 0.0
      end

      # ----------------------------------------------------------------------
      # Traduce el codigo de herraje del despiece a texto de taller.
      # ----------------------------------------------------------------------
      def texto_herraje(pieza)
        codigo = texto(pieza, 'tipo_herraje').downcase
        return '' if codigo.empty?
        mapa = {
          'puerta_corrediza' => 'Puerta corrediza (riel doble)',
          'riel_corrediza_superior' => 'Riel corrediza superior',
          'riel_corrediza_inferior' => 'Riel corrediza inferior',
          'bisagra_batiente' => 'Bisagra batiente',
          'piston_gas_superior' => 'Piston a gas superior',
          'piston_gas_inverso' => 'Piston a gas inverso',
          'corredera_telescopica' => 'Corredera telescopica',
          'cajon_interno' => 'Cajon interno'
        }
        mapa[codigo] || texto(pieza, 'tipo_herraje')
      end

      # ----------------------------------------------------------------------
      # Etiqueta legible de los mecanizados de una pieza.
      # ----------------------------------------------------------------------
      def etiqueta_mecanizados(pieza)
        lista = []
        ranura = texto(pieza, 'ranura')
        lista << "Ranura: #{ranura}" if !ranura.empty? && ranura != 'Ninguna'

        bruto = valor(pieza, 'mecanizados')
        arreglo = []
        if bruto.is_a?(Array)
          arreglo = bruto
        elsif bruto.is_a?(String) && !bruto.strip.empty?
          begin
            parseado = JSON.parse(bruto)
            arreglo = parseado if parseado.is_a?(Array)
          rescue StandardError
            arreglo = []
          end
        end

        arreglo.each do |m|
          next unless m.is_a?(Hash)
          tipo = texto(m, 'tipo')
          next if tipo.empty?
          diam = valor(m, 'diametro')
          lista << (diam ? "#{tipo} #{diam}" : tipo)
        end

        lista << 'Luz LED' if verdadero?(pieza, 'mecanizado_led')
        lista << 'Cazoletas 35' if verdadero?(pieza, 'es_puerta')
        lista << 'Girada (veta libre)' if verdadero?(pieza, 'rotada')
        lista.join(' | ')
      end

      # ----------------------------------------------------------------------
      # Agrupación de planchas por material + espesor con totales.
      # ----------------------------------------------------------------------
      def resumen_por_material(resultado)
        mapa = {}
        orden = []

        tableros(resultado).each do |t|
          material = texto(t, 'material')
          espesor = espesor_tablero(t)
          clave = "#{material}|#{espesor}"
          unless mapa[clave]
            mapa[clave] = {
              material: material, espesor: espesor, planchas: 0, piezas: 0,
              m2_util: 0.0, m2_bruta: 0.0
            }
            orden << clave
          end
          fila = mapa[clave]
          fila[:planchas] += 1
          fila[:piezas] += piezas(t).length
          fila[:m2_util] += numero_de(t, 'area_piezas_m2')
          fila[:m2_bruta] += (numero_de(t, 'largo') * numero_de(t, 'ancho')) / 1_000_000.0
        end

        detalle = orden.map do |k|
          f = mapa[k]
          f[:m2_util] = redondear(f[:m2_util], 2)
          f[:m2_bruta] = redondear(f[:m2_bruta], 2)
          f[:merma_pct] = f[:m2_bruta] > 0 ? redondear(((f[:m2_bruta] - f[:m2_util]) / f[:m2_bruta]) * 100.0, 1) : 0.0
          f
        end

        total = {
          planchas: detalle.sum { |f| f[:planchas] },
          piezas: detalle.sum { |f| f[:piezas] },
          m2_util: redondear(detalle.sum { |f| f[:m2_util] }, 2),
          m2_bruta: redondear(detalle.sum { |f| f[:m2_bruta] }, 2)
        }
        total[:merma_pct] = total[:m2_bruta] > 0 ? redondear(((total[:m2_bruta] - total[:m2_util]) / total[:m2_bruta]) * 100.0, 1) : 0.0

        { detalle: detalle, total: total }
      end

      def filas_excel_planchas(resultado)
        filas = []
        tableros(resultado).each_with_index do |t, i|
          numero = numero_plancha(t, i)
          material = texto(t, 'material')
          espesor = espesor_tablero(t)
          largo = numero_de(t, 'largo')
          ancho = numero_de(t, 'ancho')
          aprov = numero_de(t, 'aprovechamiento')
          merma = numero_de(t, 'desperdicio_pct')

          piezas(t).each do |p|
            filas << '<Row ss:Height="18">' +
              celda_numero(numero) +
              celda_texto(material) +
              celda_numero(espesor) +
              celda_numero(largo) +
              celda_numero(ancho) +
              celda_numero(numero_de(p, 'orden_corte')) +
              celda_texto(texto(p, 'nombre')) +
              celda_texto(texto(p, 'id')) +
              celda_numero(numero_de(p, 'x')) +
              celda_numero(numero_de(p, 'y')) +
              celda_numero(numero_de(p, 'w')) +
              celda_numero(numero_de(p, 'h')) +
              celda_texto(verdadero?(p, 'rotada') ? 'SI' : 'NO') +
              celda_texto(texto(p, 'ranura')) +
              celda_texto(texto_herraje(p)) +
              celda_texto(etiqueta_mecanizados(p)) +
              celda_texto(verdadero?(p, 'mecanizado_led') ? 'SI' : 'NO') +
              celda_texto(verdadero?(p, 'es_puerta') ? 'SI' : 'NO') +
              celda_numero(aprov) +
              celda_numero(merma) +
              '</Row>'
          end
        end
        filas.join("\n      ")
      end

      def filas_excel_resumen(resumen)
        filas = resumen[:detalle].map do |f|
          '<Row ss:Height="18">' +
            celda_texto(f[:material]) +
            celda_numero(f[:espesor]) +
            celda_numero(f[:planchas]) +
            celda_numero(f[:piezas]) +
            celda_numero(f[:m2_util]) +
            celda_numero(f[:m2_bruta]) +
            celda_numero(f[:merma_pct]) +
            '</Row>'
        end

        t = resumen[:total]
        filas << '<Row ss:Height="20">' +
          '<Cell ss:StyleID="TotalFila"><Data ss:Type="String">TOTAL</Data></Cell>' +
          '<Cell ss:StyleID="TotalFila"/>' +
          celda_numero(t[:planchas], 'TotalFila') +
          celda_numero(t[:piezas], 'TotalFila') +
          celda_numero(t[:m2_util], 'TotalFila') +
          celda_numero(t[:m2_bruta], 'TotalFila') +
          celda_numero(t[:merma_pct], 'TotalFila') +
          '</Row>'
        filas.join("\n      ")
      end

      def celda_texto(valor)
        "<Cell ss:StyleID=\"DatoCentro\"><Data ss:Type=\"String\">#{xml_esc(valor)}</Data></Cell>"
      end

      def celda_numero(valor, estilo = 'DatoNumero')
        n = valor.to_f
        n = 0.0 unless n.finite?
        "<Cell ss:StyleID=\"#{estilo}\"><Data ss:Type=\"Number\">#{fmt(n)}</Data></Cell>"
      end

      def xml_esc(valor)
        # Las entidades se construyen con el codigo del ampersand para no
        # depender de entidades literales en el codigo fuente.
        amp = 38.chr(Encoding::UTF_8)
        valor.to_s
             .gsub('&', amp + 'amp;')
             .gsub('<', amp + 'lt;')
             .gsub('>', amp + 'gt;')
             .gsub('"', amp + 'quot;')
             .gsub("'", amp + 'apos;')
      end

      def fmt(valor)
        n = valor.to_f
        n = 0.0 unless n.finite?
        redondeado = (n * 100).round / 100.0
        redondeado == redondeado.to_i ? redondeado.to_i.to_s : format('%.2f', redondeado)
      end

      def redondear(valor, decimales)
        factor = 10.0**decimales
        (valor * factor).round / factor
      end

      def fecha_local
        Time.now.strftime('%d/%m/%Y %H:%M')
      end

      # ----------------------------------------------------------------------
      # Guardado en disco (pide ruta solo si hay UI de SketchUp).
      # ----------------------------------------------------------------------
      def guardar(contenido, ruta, prefijo, extension, titulo)
        destino = ruta
        if (destino.nil? || destino.to_s.empty?) && defined?(UI) && UI.respond_to?(:savepanel)
          nombre = "#{prefijo}_#{Time.now.strftime('%Y%m%d_%H%M%S')}.#{extension}"
          destino = UI.savepanel(titulo, Dir.home, nombre)
        end
        return nil if destino.nil? || destino.to_s.empty?

        File.open(destino, 'w:UTF-8') { |f| f.write(contenido) }
        UI.messagebox("Archivo exportado:\n#{destino}") if defined?(UI) && UI.respond_to?(:messagebox)
        destino
      end
    end
  end
end
