#!/usr/bin/env ruby
# ==============================================================================
# Archivo: pruebas/export_ruby_smoke.rb
# Descripcion: Prueba de la exportacion CSV/Excel de optimizacion (Fase 5) con
#              el packer REAL de Ruby y comparacion de PARIDAD contra los CSV
#              generados por el modulo JS (pruebas/salida_export/).
#
#              Uso: ruby pruebas/export_ruby_smoke.rb
# ==============================================================================

require 'json'
require 'stringio'
require_relative '../jpq_melamina_pro/optimizer/guillotine_packer'
require_relative '../jpq_melamina_pro/optimizer/optimizacion_exporter'

Exporter = JPQMelaminaPro::OptimizacionExporter

fixture = File.join(__dir__, 'fixture_guillotine.json')
datos = JSON.parse(File.read(fixture))
params = datos['params'] || {}

# El packer imprime advertencias por stdout; se desvian a stderr.
advertencias = StringIO.new
stdout_backup = $stdout
resultado = nil
begin
  $stdout = advertencias
  resultado = JPQMelaminaPro::GuillotinePacker.pack(params)
ensure
  $stdout = stdout_backup
end
$stderr.puts(advertencias.string) unless advertencias.string.empty?

def check(condicion, mensaje)
  raise "FALLO: #{mensaje}" unless condicion
end

tableros = resultado['tableros'] || []
check(!tableros.empty?, 'El packer debe devolver planchas')
total_piezas = tableros.sum { |t| (t['piezas'] || []).length }

# ------------------------------- CSV planchas --------------------------------
csv_planchas = Exporter.construir_csv_planchas(resultado, ';')
filas = csv_planchas.split(/\r?\n/).reject(&:empty?)
check(filas.length == total_piezas + 1, "CSV planchas: #{filas.length} lineas, esperadas #{total_piezas + 1}")
check(filas.first.start_with?('Plancha;Material;Espesor (mm)'), 'Cabecera de planchas incorrecta')
check(filas.first.split(';').length == 20, 'Se esperaban 20 columnas en planchas')
check(filas.first.include?(';Herraje;'), 'Falta la columna Herraje')
check(csv_planchas.include?('Cazoletas 35'), 'Debe incluir el mecanizado de puerta')
check(csv_planchas.include?('Luz LED'), 'Debe incluir el mecanizado LED')
check(csv_planchas.include?('Ranura:'), 'Debe incluir la ranura de fondo')

# -------------------------------- CSV resumen --------------------------------
csv_resumen = Exporter.construir_csv_resumen(resultado, ';')
filas_r = csv_resumen.split(/\r?\n/).reject(&:empty?)
check(filas_r.first == 'Material;Espesor (mm);Planchas;Piezas;m2 util;m2 bruta;Merma (%)', 'Cabecera de resumen incorrecta')
total = filas_r.last.split(';')
check(total[0] == 'TOTAL', 'La ultima fila debe ser TOTAL')
check(total[2].to_i == tableros.length, "Total de planchas #{total[2]} != #{tableros.length}")
check(total[3].to_i == total_piezas, "Total de piezas #{total[3]} != #{total_piezas}")

# --------------------------------- Excel XML ---------------------------------
excel = Exporter.construir_excel(resultado)
check(excel.start_with?('<?xml version="1.0" encoding="UTF-8"?>'), 'Declaracion XML ausente')
check(excel.include?('<Workbook ') && excel.include?('</Workbook>'), 'Libro XML incompleto')
check(excel.scan('<Worksheet ').length == 2, 'Se esperaban dos hojas')
check(excel.include?('ss:Name="Planchas"'), 'Falta la hoja Planchas')
check(excel.include?('ss:Name="Resumen"'), 'Falta la hoja Resumen')
check(excel.include?('TOTAL'), 'Falta la fila TOTAL')
check(!excel.match?(/&(?!amp;|lt;|gt;|quot;|apos;)/), 'Hay ampersands sin escapar')

# ------------------------------ Persistencia ---------------------------------
destino = File.join(__dir__, 'salida_export')
Dir.mkdir(destino) unless Dir.exist?(destino)
File.write(File.join(destino, 'planchas_ruby.csv'), csv_planchas, encoding: 'UTF-8')
File.write(File.join(destino, 'resumen_ruby.csv'), csv_resumen, encoding: 'UTF-8')
File.write(File.join(destino, 'optimizacion_ruby.xls'), excel, encoding: 'UTF-8')
File.write(File.join(destino, 'resultado_ruby.json'), JSON.generate(resultado), encoding: 'UTF-8')

# ------------------------- Paridad con la salida JS --------------------------
# Se alimenta el exportador JS con EL MISMO resultado del packer Ruby, de modo
# que la comparacion aisla el contrato de exportacion (no el motor de corte).
paridad = 'no comparada (node no disponible)'
script_js = File.join(__dir__, 'export_desde_json.js')
if system('node', script_js, File.join(destino, 'resultado_ruby.json'), destino)
  js_planchas = File.read(File.join(destino, 'planchas_js.csv'), encoding: 'UTF-8').sub(/\A\uFEFF/, '')
  js_resumen = File.read(File.join(destino, 'resumen_js.csv'), encoding: 'UTF-8').sub(/\A\uFEFF/, '')

  check(js_planchas == csv_planchas, 'PARIDAD: el CSV de planchas Ruby y JS difiere')
  check(js_resumen == csv_resumen, 'PARIDAD: el CSV de resumen Ruby y JS difiere')
  paridad = 'identica byte a byte (planchas y resumen)'
end

puts "EXPORT RUBY OK: #{tableros.length} planchas, #{total_piezas} piezas colocadas."
puts "CSV planchas: #{filas.length} lineas | CSV resumen: #{filas_r.length} lineas | Excel: #{excel.bytesize} bytes."
puts "Paridad Ruby/JS: #{paridad}."
