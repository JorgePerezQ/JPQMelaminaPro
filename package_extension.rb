# ==============================================================================
# Archivo: package_extension.rb
# Descripción: Empaquetador nativo en Ruby para generar el instalador .rbz.
#
#   Uso:
#     ruby package_extension.rb                 # paquete LIGERO (sin texturas)
#     INCLUIR_TEXTURAS=1 ruby package_extension.rb  # paquete COMPLETO
#
#   El paquete ligero contiene todo el código (Ruby + web) y omite las carpetas
#   de texturas (jpq_melamina_pro/textures y jpq_melamina_pro/web/textures),
#   que son ~490 MB de imágenes de catálogo. Sirve para ACTUALIZAR una
#   instalación existente sin volver a copiar las texturas.
#
#   El paquete completo se genera como jpq_melamina_pro_full.rbz y es el que se
#   usa en una instalación limpia.
# ==============================================================================

require 'fileutils'

dir_raiz = File.expand_path(__dir__)
incluir_texturas = ENV['INCLUIR_TEXTURAS'].to_s == '1'

archivo_rbz = File.join(
  dir_raiz,
  incluir_texturas ? 'jpq_melamina_pro_full.rbz' : 'jpq_melamina_pro.rbz'
)

puts "Generando instalador #{incluir_texturas ? 'COMPLETO' : 'LIGERO'} en: #{archivo_rbz}"

# Exclusiones comunes: código auxiliar, temporales y artefactos de pruebas.
exclusiones = [
  '*.py', '*.pyc', '*.git*', '*Zone.Identifier*',
  '*/pruebas/*', '*/documentos/*', '*.rbz', '*.zip',
  'jpq_melamina_pro/scratch/*'
]

unless incluir_texturas
  exclusiones << 'jpq_melamina_pro/textures/*'
  exclusiones << 'jpq_melamina_pro/web/textures/*'
end

comando = [
  'cd', "'#{dir_raiz}'", '&&',
  'zip', '-r', '-q', "'#{archivo_rbz}'",
  'jpq_melamina_pro.rb', 'jpq_melamina_pro/',
  '-x', exclusiones.map { |e| "'#{e}'" }.join(' ')
].join(' ')

system(comando)

if File.exist?(archivo_rbz)
  mb = (File.size(archivo_rbz) / 1024.0 / 1024.0).round(1)
  puts "¡Éxito! #{File.basename(archivo_rbz)} generado (#{mb} MB)."
  puts 'Instalar en SketchUp: Ventana > Gestor de extensiones > Instalar extensión.'
else
  puts 'No se pudo generar el .rbz. Verifica que el comando "zip" esté disponible.'
  exit 1
end
