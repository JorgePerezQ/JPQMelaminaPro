# Maquetas de rediseño UI — JPQ Melamina Pro

> **Estado:** prototipos de diseño (solo para validar la interfaz antes de implementar).
> **No están conectados** a la lógica real (perfiles JSON, despiece, optimizador, motores Ruby).
> **Ningún archivo de la aplicación fue modificado** para crear estas maquetas.

## Cómo abrirlas

Doble clic en `index.html` (comparador) o directamente en cada maqueta:

| Maqueta | Archivo | Idea central |
| :--- | :--- | :--- |
| **A · Lienzo total** | `maqueta-a-lienzo.html` | El 3D ocupa toda la pantalla; dock inferior de 6 iconos; cada icono abre un panel corto; las cotas se arrastran sobre el modelo. |
| **B · Asistente** | `maqueta-b-asistente.html` | 5 pasos guiados, una sola decisión por pantalla, vista previa viva y divisor de módulos arrastrable. |
| **C · Inspector contextual** | `maqueta-c-inspector.html` | Tocas una pieza y aparecen solo sus opciones; riel de iconos + paleta de comandos (`Ctrl/⌘ + K`). |

## Qué se puede probar en cada una

- **Arrastrar los puntos azules** del modelo para cambiar ancho / alto / profundidad.
- **Tocar una pieza** (puerta, cajón, repisa, zócalo, lateral) para seleccionarla.
- **Cambiar material** desde muestras de color (sin desplegables).
- **Aplicar plantillas** desde tarjetas con miniatura.
- **Repartir módulos** arrastrando divisores (maqueta B).
- **Paleta de comandos** con `Ctrl/⌘ + K` (maqueta C).
- **Tema claro/oscuro** con el botón de luna.

## Archivos

- `mock.css` — hoja de estilos compartida (tokens, dock, popover, chips, muestras, inspector).
- `mock-cabinet.js` — sprite de iconos + renderizador isométrico interactivo del mueble (arrastre y selección).
- `index.html` — comparador de las 3 propuestas.

## Relación con las reglas del proyecto

- Las maquetas **no sustituyen** ninguna funcionalidad: son una exploración visual previa.
- La implementación real deberá respetar lo indicado en `documentos/reglas_del_proyecto.md`
  (evolución aditiva sin pérdida funcional, 3 temas conmutables, tokens CSS centralizados,
  experiencia en 3 fases, semáforo técnico y control cinemático).
