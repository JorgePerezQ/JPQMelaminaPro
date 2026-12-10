#!/usr/bin/env bash
# ==============================================================================
# Archivo: actualizar_sketchup.sh
# Descripción: Sincroniza el código del repositorio con la instalación de
#              SketchUp (WSL) SIN reinstalar el .rbz y SIN tocar las texturas.
#
#   Uso:
#     ./actualizar_sketchup.sh
#     SKETCHUP_PLUGINS="/ruta/a/Plugins" ./actualizar_sketchup.sh
#
#   Qué hace:
#     1. Localiza la carpeta Plugins de SketchUp 2026 (o usa SKETCHUP_PLUGINS).
#     2. Crea un backup del código actual en ~/backup_jpq_<fecha>.
#     3. rsync del código Ruby + web, excluyendo textures/ y scratch/.
#     4. Verifica versión, constantes y archivos críticos.
#
#   Después de ejecutarlo: reiniciar SketchUp o Extensiones > Recargar.
# ==============================================================================

set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$RAIZ/jpq_melamina_pro"

# Ruta por defecto (WSL -> Windows). Se puede sobrescribir con SKETCHUP_PLUGINS.
PLUGINS="${SKETCHUP_PLUGINS:-/mnt/c/Users/jorge/AppData/Roaming/SketchUp/SketchUp 2026/SketchUp/Plugins}"

if [ ! -d "$PLUGINS" ]; then
  echo "ERROR: no existe la carpeta de Plugins: $PLUGINS"
  echo "Indica la ruta con: SKETCHUP_PLUGINS=\"/ruta/a/Plugins\" $0"
  exit 1
fi

if [ ! -d "$SRC" ]; then
  echo "ERROR: no existe el código fuente: $SRC"
  exit 1
fi

DESTINO="$PLUGINS/jpq_melamina_pro"
BK="$HOME/backup_jpq_$(date +%Y%m%d_%H%M%S)"

echo "Origen : $SRC"
echo "Destino: $DESTINO"
echo "Backup : $BK"

# 1) Backup del código instalado (sin texturas para que sea rápido).
mkdir -p "$BK"
if [ -d "$DESTINO" ]; then
  rsync -a --exclude 'textures/' --exclude 'scratch/' "$DESTINO/" "$BK/jpq_melamina_pro/"
fi
[ -f "$PLUGINS/jpq_melamina_pro.rb" ] && cp "$PLUGINS/jpq_melamina_pro.rb" "$BK/"

# 2) Sincronizar código (preserva texturas y archivos locales no versionados).
rsync -a \
  --exclude 'textures/' \
  --exclude 'scratch/' \
  --exclude '*.py' \
  --exclude '*.pyc' \
  --exclude '.git*' \
  "$SRC/" "$DESTINO/"

cp "$RAIZ/jpq_melamina_pro.rb" "$PLUGINS/jpq_melamina_pro.rb"

# 3) Verificación.
echo "--- VERIFICACION ---"
grep -h "PLUGIN_VERSION =" "$PLUGINS/jpq_melamina_pro.rb" "$DESTINO/main.rb" | head -2
echo "MODULO_PROF_MIN_MM : $(grep -c 'MODULO_PROF_MIN_MM' "$DESTINO/core/constants.rb")"
echo "exporter           : $([ -f "$DESTINO/optimizer/optimizacion_exporter.rb" ] && echo OK || echo FALTA)"
echo "index v2.5.10      : $(grep -c 'v=2.5.10' "$DESTINO/web/index.html")"
echo "texturas           : $(du -sh "$DESTINO/textures" 2>/dev/null | cut -f1 || echo 'no instaladas')"

# 4) Chequeo de constantes WorkshopConstants referenciadas y no definidas.
DEFS="$(mktemp)"; REFS="$(mktemp)"
grep -oE '^[[:space:]]*[A-Z][A-Z0-9_]+[[:space:]]*=' "$DESTINO/core/constants.rb" \
  | sed -E 's/^[[:space:]]*//; s/[[:space:]]*=$//' | sort -u > "$DEFS"
grep -rhoE 'WorkshopConstants::[A-Z0-9_]+' "$DESTINO" --include='*.rb' \
  | sed 's/WorkshopConstants:://' | sort -u > "$REFS"
FALTAN="$(comm -13 "$DEFS" "$REFS" | wc -l)"
echo "constantes faltantes: $FALTAN"
if [ "$FALTAN" -gt 0 ]; then
  comm -13 "$DEFS" "$REFS" | sed 's/^/  FALTA /'
fi
rm -f "$DEFS" "$REFS"

echo "OK. Reinicia SketchUp (o Extensiones > Recargar extensiones) para aplicar los cambios."
