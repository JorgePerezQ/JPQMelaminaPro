#!/usr/bin/env ruby
# ==============================================================================
# Archivo: pruebas/guillotine_ruby.rb
# Descripcion: Ejecuta el packer REAL de Ruby (optimizer/guillotine_packer.rb)
#              sobre el fixture compartido e imprime el resultado en JSON.
#              Las advertencias del packer ("Advertencia: La pieza ... excede")
#              se desvian a stderr para que stdout sea JSON puro.
#
#              Uso: ruby pruebas/guillotine_ruby.rb
# ==============================================================================

require 'json'
require 'stringio'
require_relative '../jpq_melamina_pro/optimizer/guillotine_packer'

fixture = File.join(__dir__, 'fixture_guillotine.json')
datos = JSON.parse(File.read(fixture))
params = datos['params'] || {}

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

puts JSON.pretty_generate(resultado)
