# ==============================================================================
# Archivo: jpq_melamina_pro/core/constants.rb
# Descripción: Constantes maestras de taller normalizadas según reglas del proyecto.
#              Centraliza todos los valores numéricos para eliminar "números mágicos"
#              y garantizar consistencia en cálculos milimétricos.
# ==============================================================================

module JPQMelaminaPro
  module WorkshopConstants
    # ==========================================================================
    # ESPESORES DE MATERIAL
    # ==========================================================================
    ESPESOR_MELAMINA_15MM   = 15.0
    ESPESOR_MELAMINA_18MM   = 18.0
    ESPESOR_MELAMINA_36MM   = 36.0
    ESPESOR_MDF_FONDO_3MM   = 3.0
    ESPESOR_MDF_FONDO_5MM   = 5.5

    # ==========================================================================
    # FONDOS DE MUEBLE Y RANURADO
    # ==========================================================================
    RANURA_ANCHO_MM         = 4.0      # Ancho del canal de ranura
    RANURA_PROFUNDIDAD_MM   = 8.0      # Profundidad estándar de ranura
    RANURA_DISTANCIA_BORDE  = 18.0     # Distancia desde borde posterior a ranura
    FONDO_HOLGURA_TERMICA   = 2.0      # Holgura total (1mm por lado) para dilatación
    FONDO_HOLGURA_POR_LADO  = 1.0      # Holgura por cada lado dentro de la ranura
    LISTON_AMARRE_ALTO_MM   = 80.0     # Alto de listones de amarre posterior

    # ==========================================================================
    # CORREDERAS Y CAJONERAS
    # ==========================================================================
    DESCUENTO_CORREDERA_TELESCOPICA = 26.0   # 13mm por cada lateral
    DESCUENTO_CORREDERA_OCULTA      = 21.0   # Undermount / Blumotion
    DESCUENTO_CORREDERA_METALICA    = 37.5   # Slim Box / Tandembox
    ELEVACION_FONDO_CORREDERA_OCULTA = 14.0  # Elevación del fondo en corredera oculta
    LARGO_CORREDERA_MIN             = 250.0  # Largo mínimo comercial
    LARGO_CORREDERA_MAX             = 550.0  # Largo máximo comercial
    CAJON_ANCHO_MIN                 = 300.0  # Ancho mínimo útil de cajón
    CAJON_ANCHO_REFUERZO            = 700.0  # Ancho que requiere refuerzo Heavy Duty
    CAJON_ALTURA_MIN                = 70.0   # Altura mínima de caja interior
    CAJON_ALTURA_MAX                = 240.0  # Altura máxima de caja interior
    CAJON_ALTURA_REDUCCION          = 40.0   # Reducción: Altura Caja = Frente - 40mm
    LUZ_ENTRE_FRENTES_MIN           = 2.0     # Luz mínima entre frentes
    LUZ_ENTRE_FRENTES_MAX           = 3.0     # Luz máxima entre frentes

    # ==========================================================================
    # PUERTAS BATIENTES Y BISAGRAS
    # ==========================================================================
    PUERTA_ANCHO_MIN                = 250.0  # Ancho mínimo por hoja
    PUERTA_ANCHO_MAX                = 600.0  # Ancho máximo por hoja (mayor = 2 hojas)
    PUERTA_ALTURA_MAX               = 2100.0 # Altura máxima recomendada
    PUERTA_BISAGRA_ALTURA_BAJA      = 900.0  # Hasta 900mm: 2 bisagras
    PUERTA_BISAGRA_ALTURA_MEDIA     = 1600.0 # Hasta 1600mm: 3 bisagras
    # > 1600mm: 4 bisagras
    BISAGRA_CAZOLETA_DIAMETRO       = 35.0   # Diámetro de fresado
    BISAGRA_CAZOLETA_PROF_MIN       = 11.5   # Profundidad mínima de cazoleta
    BISAGRA_CAZOLETA_PROF_MAX       = 12.0   # Profundidad máxima de cazoleta
    BISAGRA_CAZOLETA_DIST_BORDE     = 5.0    # Distancia al borde del tablero (K)
    BISAGRA_CODO_0MM                = 0.0    # Montaje exterior
    BISAGRA_CODO_9MM                = 9.0    # Montaje medio (semicurva)
    BISAGRA_CODO_18MM               = 18.0   # Montaje interior (embutido)

    # ==========================================================================
    # TAPACANTOS
    # ==========================================================================
    TAPACANTO_GRUESO_1MM            = 1.0    # Grueso 1mm (repisas, interiores)
    TAPACANTO_DELGADO               = 0.5    # Delgado (0.45-0.5mm)
    TAPACANTO_GRUESO_2MM            = 2.0    # Grueso 2mm (frentes, puertas)
    TAPACANTO_GRUESO_3MM            = 3.0    # Grueso 3mm (cubiertas)

    # ==========================================================================
    # ZÓCALO SANITARIO
    # ==========================================================================
    ZOCALO_ALTURA_MIN               = 70.0   # Altura mínima
    ZOCALO_ALTURA_MAX               = 100.0  # Altura máxima
    ZOCALO_ALTURA_COMODA_MM         = 80.0   # Altura estándar cómoda
    ZOCALO_ALTURA_ROPERO_MM         = 80.0   # Altura estándar ropero
    ZOCALO_ALTURA_BAJO_COCINA_MM    = 100.0  # Altura estándar bajo cocina
    ZOCALO_RETRANQUEO_MIN           = 35.0   # Retranqueo frontal mínimo
    ZOCALO_RETRANQUEO_MAX           = 50.0   # Retranqueo frontal máximo
    ZOCALO_LISTON_SEPARACION_MIN    = 150.0  # Separación mínima entre listones
    ZOCALO_LISTON_SEPARACION_MAX    = 600.0  # Separación máxima (anti-pandeo)

    # ==========================================================================
    # LÍMITES ESTRUCTURALES Y ANTI-PANDEO
    # ==========================================================================
    PROFUNDIDAD_MIN_ESTRUCTURAL     = 150.0  # Profundidad mínima estructural
    PROFUNDIDAD_MAX_FUNCIONAL       = 650.0  # Profundidad máxima funcional
    VANO_PANDEO_MELAMINA_15MM       = 700.0  # Vano máximo para melamina 15mm
    VANO_PANDEO_MELAMINA_18MM       = 800.0  # Vano máximo para melamina 18mm
    PISO_TECHO_VANO_MAX             = 1000.0 # Vano máximo para piso/techo
    COSTADO_ALTURA_MAX              = 2400.0 # Altura máxima de costado continuo

    # ==========================================================================
    # DIMENSIONES DE CORTE Y OPTIMIZACIÓN
    # ==========================================================================
    DIM_MIN_CORTE_MM                = 50.0   # Dimensión mínima segura de corte
    DIM_MAX_TABLERO_MM              = 2750.0 # Largo máximo de plancha comercial
    KERF_SIERRA_MM                  = 4.0    # Espesor de corte del disco
    REFILADO_PERIMETRAL_MM          = 10.0   # Refilado por borde de plancha (Regla 2.7)

    # ==========================================================================
    # FORMATOS COMERCIALES DE PLANCHA (varían por proveedor / marca)
    # El optimizador recibe el formato elegido desde la UI; estos valores son el
    # respaldo oficial cuando no se envía uno explícito.
    # ==========================================================================
    TABLERO_LARGO_MELAMINA_MM       = 2750.0 # Melamina estándar (largo)
    TABLERO_ANCHO_MELAMINA_MM       = 1830.0 # Melamina estándar (ancho)
    TABLERO_LARGO_MDF_MM            = 2440.0 # MDF estándar (largo)
    TABLERO_ANCHO_MDF_MM            = 1220.0 # MDF estándar (ancho)
    TABLERO_LARGO_MM                = TABLERO_LARGO_MELAMINA_MM # Respaldo genérico
    TABLERO_ANCHO_MM                = TABLERO_ANCHO_MELAMINA_MM # Respaldo genérico

    # ==========================================================================
    # DIMENSIONES DE MÓDULO Y MUEBLE
    # Valores de norma usados por el editor paramétrico, la matriz modular y
    # las validaciones. Se centralizan aquí para evitar NameError en SketchUp.
    # ==========================================================================
    MODULO_ANCHO_MIN_MM             = 200.0  # Ancho mínimo de módulo
    MODULO_ANCHO_DEFAULT_MM         = 600.0  # Ancho estándar de módulo
    MODULO_ALTO_MIN_MM              = 300.0  # Alto mínimo de módulo
    MODULO_ALTO_DEFAULT_MM          = 720.0  # Alto estándar de carcasa
    MODULO_PROF_MIN_MM              = 300.0  # Profundidad mínima de módulo
    MODULO_PROF_DEFAULT_MM          = 560.0  # Profundidad estándar de mueble
    MUEBLE_ANCHO_MAX_MM             = 3000.0 # Ancho máximo de mueble
    MUEBLE_ALTO_MAX_MM              = 2400.0 # Alto máximo de mueble

    # ==========================================================================
    # PESOS ESPECÍFICOS DE TABLERO (kg/m²)
    # ==========================================================================
    PESO_MELAMINA_KG_M2             = 12.6   # Melamina 18 mm (≈700 kg/m³)
    PESO_MDF_FONDO_KG_M2            = 2.4    # MDF 3 mm (≈800 kg/m³)

    # ==========================================================================
    # HERRAJES: MINIFIX Y TARUGO (perforaciones de taller)
    # ==========================================================================
    DISTANCIA_BORDE_PERFORACION_MM  = 8.0    # Distancia mínima al borde
    PERFORACION_MINIFIX_DIAMETRO_MM = 5.0    # Perno minifix (Ø5)
    PERFORACION_MINIFIX_PROFUNDIDAD_MM = 13.0 # Profundidad del perno
    PERFORACION_MINIFIX_DISTANCIA_CANTO_MM = 34.0 # Centro de caja al canto
    PERFORACION_MINIFIX_OFFSET_MM   = 0.0    # Offset del tarugo respecto al perno
    CAJA_MINIFIX_DIAMETRO_MM        = 15.0   # Caja minifix (Ø15)
    CAJA_MINIFIX_PROFUNDIDAD_MM     = 12.5   # Profundidad de caja
    TARUGO_DIAMETRO_MM              = 8.0    # Tarugo de madera (Ø8)
    TARUGO_PROFUNDIDAD_MM           = 30.0   # Profundidad del tarugo

    # ==========================================================================
    # MECANIZADOS ELÉCTRICOS (BIM)
    # ==========================================================================
    LED_CANAL_ANCHO_MM              = 17.0   # Ancho de ranura LED
    LED_CANAL_PROFUNDIDAD_MM        = 7.0    # Profundidad de ranura LED
    LED_DISTANCIA_FRENTE_MM         = 50.0   # Distancia estándar desde frente
    DIROICO_DIAMETRO_60MM           = 60.0   # Perforación estándar
    DIROICO_DIAMETRO_75MM           = 75.0   # Perforación grande
    CAJA_ELECTRICA_ANCHO_MM         = 100.0  # Ancho de caja 4x2
    CAJA_ELECTRICA_ALTO_MM          = 55.0   # Alto de caja 4x2
    PASACABLES_CIRCULAR_MM          = 60.0   # Diámetro pasacables circular
    PASACABLES_RECTANGULAR_ANCHO    = 200.0  # Ancho pasacables horizontal
    PASACABLES_RECTANGULAR_ALTO     = 30.0   # Alto pasacables horizontal

    # ==========================================================================
    # PESOS Y DENSIDADES
    # ==========================================================================
    PESO_MELAMINA_18MM_KG_M2        = 12.5   # kg/m²
    PESO_MELAMINA_15MM_KG_M2        = 10.5   # kg/m²
    PESO_MDF_3MM_KG_M2              = 2.5    # kg/m²
    PESO_MDF_5MM_KG_M2              = 4.2    # kg/m² (estimado)

    # ==========================================================================
    # FIJACIONES Y TORNILLERÍA
    # ==========================================================================
    TORNILLOS_POR_PIEZA_ESTRUCTURAL = 4      # Tornillos soberbios por pieza
    TORNILLOS_POR_CORREDERA         = 12     # Tornillos por cajón (correderas)
    TORNILLOS_POR_BISAGRA           = 4      # Tornillos por bisagra
    CHAZOS_PESO_DIVISOR             = 20.0   # kg por chazo
    CHAZOS_MINIMOS                  = 4      # Mínimo de chazos a muro

    # ==========================================================================
    # CINEMÁTICA DE SIMULACIÓN
    # ==========================================================================
    APERTURA_CAJON_PORCENTAJE       = 0.8    # 80% de apertura de cajón
    APERTURA_PUERTA_GRADOS          = 90.0   # Grados de rotación de puerta
    APERTURA_PISTON_GRADOS          = 85.0   # Grados de pistón a gas

    # ==========================================================================
    # TOLERANCIAS GENERALES
    # ==========================================================================
    TOLERANCIA_COLISION_MM          = 0.5    # Tolerancia para detección de colisión AABB
    TOLERANCIA_CARPINTERIA_MM       = 1.0    # Tolerancia general de taller

    # ==========================================================================
    # VALIDACIONES DE SEGURIDAD
    # ==========================================================================
    MODULO_ANCHO_MIN                = 150.0  # Ancho mínimo de módulo
    MODULO_ALTO_MIN                 = 200.0  # Alto mínimo de módulo
    MODULO_PROF_MIN                 = 150.0  # Profundidad mínima de módulo

    # ==========================================================================
    # PLANTILLAS NORMALIZADAS (Fichas Técnicas)
    # ==========================================================================
    PLANTILLAS = {
      # Cocina
      'bajo_cocina'         => { ancho: 1800, alto: 850,  prof: 600,  zocalo: 100, retranqueo: 40 },
      'aereo_cocina'        => { ancho: 1800, alto: 700,  prof: 320,  zocalo: 0,   retranqueo: 0 },
      'alacena'             => { ancho: 600,  alto: 2100, prof: 600,  zocalo: 100, retranqueo: 40 },
      'isla_cocina'         => { ancho: 1400, alto: 900,  prof: 800,  zocalo: 100, retranqueo: 40 },

      # Baño
      'vanitorio'           => { ancho: 800,  alto: 550,  prof: 480,  zocalo: 0,   retranqueo: 0 },
      'columna_bano'        => { ancho: 400,  alto: 1500, prof: 320,  zocalo: 0,   retranqueo: 0 },
      'botiquin'            => { ancho: 600,  alto: 700,  prof: 150,  zocalo: 0,   retranqueo: 0 },

      # Sala / TV
      'centro_tv'           => { ancho: 2000, alto: 1800, prof: 400,  zocalo: 70,  retranqueo: 35 },
      'rack_tv_bajo'        => { ancho: 1600, alto: 500,  prof: 400,  zocalo: 70,  retranqueo: 35 },
      'repisa'              => { ancho: 1000, alto: 300,  prof: 250,  zocalo: 0,   retranqueo: 0 },
      'estanteria'          => { ancho: 800,  alto: 1800, prof: 300,  zocalo: 70,  retranqueo: 35 },
      'mesa_centro'         => { ancho: 900,  alto: 420,  prof: 500,  zocalo: 0,   retranqueo: 0 },

      # Comedor
      'aparador'            => { ancho: 1500, alto: 850,  prof: 450,  zocalo: 80,  retranqueo: 35 },
      'vitrina'             => { ancho: 900,  alto: 1800, prof: 400,  zocalo: 80,  retranqueo: 35 },
      'bar_mural'           => { ancho: 1000, alto: 900,  prof: 350,  zocalo: 0,   retranqueo: 0 },

      # Dormitorio
      'ropero'              => { ancho: 2400, alto: 2200, prof: 600,  zocalo: 80,  retranqueo: 35 },
      'comoda'              => { ancho: 900,  alto: 900,  prof: 480,  zocalo: 80,  retranqueo: 35 },
      'comoda_doble'        => { ancho: 1400, alto: 850,  prof: 500,  zocalo: 80,  retranqueo: 35 },
      'velador'             => { ancho: 500,  alto: 550,  prof: 400,  zocalo: 60,  retranqueo: 30 },
      'zapatera'            => { ancho: 800,  alto: 1000, prof: 350,  zocalo: 70,  retranqueo: 35 },
      'cabecero'            => { ancho: 1600, alto: 1100, prof: 150,  zocalo: 0,   retranqueo: 0 },

      # Biblioteca
      'librero'             => { ancho: 1200, alto: 1800, prof: 300,  zocalo: 60,  retranqueo: 30 },
      'estanteria_libros'   => { ancho: 800,  alto: 2100, prof: 300,  zocalo: 80,  retranqueo: 35 },
      'repisero_cubos'      => { ancho: 1000, alto: 1000, prof: 280,  zocalo: 0,   retranqueo: 0 },

      # Oficina
      'escritorio'          => { ancho: 1200, alto: 750,  prof: 600,  zocalo: 0,   retranqueo: 0 },
      'escritorio_gamer'    => { ancho: 1600, alto: 750,  prof: 700,  zocalo: 0,   retranqueo: 0 },
      'credencia'           => { ancho: 1400, alto: 750,  prof: 450,  zocalo: 70,  retranqueo: 35 },
      'cajonera_movil'      => { ancho: 400,  alto: 600,  prof: 480,  zocalo: 0,   retranqueo: 0 },

      # Tienda
      'mostrador_caja'      => { ancho: 1400, alto: 950,  prof: 600,  zocalo: 100, retranqueo: 40 },
      'gondola_exhibidora'  => { ancho: 1200, alto: 1200, prof: 500,  zocalo: 80,  retranqueo: 35 },
      'estante_exhibidor'   => { ancho: 900,  alto: 1900, prof: 400,  zocalo: 80,  retranqueo: 35 }
    }.freeze

    # ==========================================================================
    # DIMENSIONES DE COMPONENTES ESPECÍFICOS
    # ==========================================================================

    # Vuelo frontal de cubierta de escritorio (confort de muñecas)
    VUELO_FRONTAL_CUBIERTA_MM = 20.0

    # Retroceso de repisas para no chocar con puertas
    RETROCESO_FRENTE_PUERTA_MM = 10.0

    # Escritorio - Faldón estructural
    ALTO_FALDON_MAX_MM = 350.0
    RETRANQUEO_FALDON_MM = 50.0

    # Cajonera integrada en escritorio
    CAJONERA_ANCHO_MM = 380.0
    ZOCALO_CAJONERA_MM = 60.0
    LUZ_ENTRE_TAPAS_MM = 3.0
    FRENTE_CAJON_DESCUENTO_MM = 2.0

    # Nicho PC
    ANCHO_NICHO_PC_MM = 240.0
    RETROCESO_BASE_PC_MM = 20.0
    PROFUNDIDAD_REDUCCION_PC_MM = 40.0

    # Repisa alzada monitor/impresora
    REPISA_ALZADA_ALTURA_MM = 140.0
    REPISA_ALZADA_PROF_MAX_MM = 280.0
    REPISA_ALZADA_PROF_RATIO = 0.42

    # Cómoda
    ZOCALO_RETRANQUEO_COMODA_MM = 25.0

    # Ropero
    DIST_MALETERO_MM = 400.0
    RETROCESO_MALETERO_MM = 10.0
    ZOCALO_RETRANQUEO_ROPERO_MM = 30.0
    RETROCESO_REPISA_ROPERO_MM = 15.0

    # Módulo bajo cocina
    ZOCALO_RETRANQUEO_BAJO_MM = 40.0
    ANCHO_AMARRE_MM = 100.0
    RETROCESO_REPISA_BAJO_MM = 15.0

    # Librero
    ZOCALO_RETRANQUEO_LIBRERO_MM = 20.0
    RETROCESO_REPISA_LIBRERO_MM = 10.0

    # ==========================================================================
    # DIMENSIONES DE MÓDULO AÉREO Y ALACENA
    # ==========================================================================
    AMARRE_COLADO_ALTO_MM      = 100.0  # Alto del amarre de colgado a pared
    AMARRE_COLADO_ANCHO_MM     = 100.0  # Ancho del amarre de colgado a pared
    RANURA_FONDO_PROFUNDIDAD_MM = 8.0   # Profundidad de ranura para fondo MDF
    RANURA_FONDO_DISTANCIA_MM   = 18.0  # Distancia del borde trasero a la ranura
    HOLGURA_TERMICA_FONDO_MM    = 1.0   # Holgura térmica por lado del fondo

    # ==========================================================================
    # TAPACANTOS Y REFILADO
    # ==========================================================================
    TAPACANTO_DELGADO_MM        = 1.0   # Tapacanto delgado (1mm)
    TAPACANTO_GRUESO_MM         = 2.0   # Tapacanto grueso (2mm)
    TAPACANTO_ZOCALO_MM         = 0.45  # Tapacanto zócalo (0.45mm)
    REFILADO_POR_BORDE_MM       = 2.0   # Refilado por borde (2mm por lado)

    # ==========================================================================
    # ZÓCALO
    # ==========================================================================
    ZOCALO_ALTURA_LIBRERO_MM    = 70.0  # Altura zócalo estándar librero
    RETROCESO_ZOCALO_FRONTAL_MM = 20.0  # Retroceso del zócalo frontal
    ZOCALO_RETRANQUEO_GLOBAL_MM = 40.0  # Retranqueo global de zócalo
    ZOCALO_ALTURA_GLOBAL_MM     = 100.0 # Altura global de zócalo
    ZOCALO_LISTON_ANCHO_DEFAULT_MM = 80.0 # Ancho default listón zócalo
    ZOCALO_LAT_ZOCALO_MIN_MM    = 50.0  # Largo mínimo lateral zócalo

    # ==========================================================================
    # REPISAS
    # ==========================================================================
    RETROCESO_REPISA_LATERAL_MM = 10.0  # Retroceso lateral de repisa
    RETROCESO_REPISA_FONDO_MM   = 10.0  # Retroceso fondo de repisa
    REPISA_ANCHO_DEFAULT_MM     = 80.0  # Ancho default de repisa/listón
    REPISA_CANT_MIN_MM          = 50.0  # Cantidad mínima de repisa
    REPISA_ESPACIO_MIN_MM       = 80.0  # Espacio mínimo entre repisas
    REPISA_OFFSET_DEFAULT_MM    = 30.0  # Offset default de repisa
    REPISA_OFFSET_MIN_MM        = 40.0  # Offset mínimo de repisa

    # ==========================================================================
    # CAJONES
    # ==========================================================================
    CAJON_CAJA_ESPESOR_MM       = 15.0  # Espesor caja de gaveta
    CAJON_DESCUENTO_CORREDERA_OCULTA_MM = 21.0
    CAJON_DESCUENTO_CORREDERA_TELESCOPICA_MM = 26.0
    CAJON_DESCUENTO_CORREDERA_METALICA_MM = 37.5
    CAJON_ALTO_MAX_NORMATIVA_MM = 320.0 # Alto máximo cajón por normativa
    CAJON_ALTO_CAJA_MIN_MM      = 60.0  # Alto mínimo caja interna
    CAJON_ALTO_CAJA_MAX_MM      = 240.0 # Alto máximo caja interna
    CAJON_FRENTE_DESCUENTO_MM   = 42.0  # Descuento frente cajón
    CAJON_LUZ_DEFAULT_MM        = 3.0   # Luz entre frentes default
    CAJON_REFUERZO_ANCHO_MM     = 70.0  # Ancho refuerzo fondo gaveta
    CAJON_REFUERZO_ALTO_MM      = 15.0  # Alto refuerzo fondo gaveta
    CAJON_REFUERZO_LARGO_MIN_MM = 50.0  # Largo mínimo refuerzo
    CAJON_FONDO_MDF_OFFSET_MM   = 4.0   # Offset fondo MDF en cajón
    CAJON_FONDO_MDF_ALTO_MM     = 12.0  # Alto fondo MDF gaveta
    CAJON_Y_FR_BASE_CORREDIZA_MM = 80.0 # Y base frente corrediza

    # ==========================================================================
    # PUERTAS BATIENTES
    # ==========================================================================
    PUERTA_DESCUENTO_BATIENTE_MM = 4.0  # Descuento total puerta batiente
    PUERTA_CANTO_MM             = 2.0   # Canto de puerta
    PUERTA_BISAGRA_OFFSET_MM    = 8.0   # Offset bisagra
    PUERTA_TIRADOR_ANCHO_MM     = 14.0  # Ancho perfil tirador
    PUERTA_TIRADOR_GROSOR_MM    = 6.0   # Grosor perfil tirador
    PUERTA_TIRADOR_OFFSET_MM    = 2.0   # Offset tirador
    PUERTA_LUZ_DEFAULT_MM       = 3.0   # Luz entre puerta y módulo

    # ==========================================================================
    # PUERTAS CORREDIZAS
    # ==========================================================================
    PUERTA_CORR_TRASLAPE_MM     = 30.0  # Traslape entre hojas corredizas
    PUERTA_CORR_RIEL_ANCHO_MM   = 72.0  # Ancho riel corredizo
    PUERTA_CORR_RIEL_ALTO_SUP_MM = 40.0 # Alto riel superior
    PUERTA_CORR_RIEL_ALTO_INF_MM = 10.0 # Alto riel inferior
    PUERTA_CORR_RIEL_Y_OFFSET_MM = 4.0  # Offset Y riel respecto a carcasa
    PUERTA_CORR_Y_OFFSET_MM     = 12.0  # Offset Y puerta corrediza
    PUERTA_CORR_Z_OFFSET_MM     = 8.0   # Offset Z riel inferior
    PUERTA_CORR_LISTON_TOPE_MM  = 40.0  # Profundidad listón tope batiente
    PUERTA_CORR_TIRADOR_X_OFFSET_MM = 2.0  # Offset X tirador hoja 1
    PUERTA_CORR_TIRADOR_X_FIN_MM = 16.0  # Offset X tirador hoja 2 (desde fin)
    PUERTA_CORR_TIRADOR_Y_OFFSET_MM = 3.0 # Offset Y tirador
    PUERTA_CORR_TIRADOR_ANCHO_MM = 14.0  # Ancho perfil tirador
    PUERTA_CORR_TIRADOR_GROSOR_EXTRA_MM = 6.0 # Grosor extra tirador

    # ==========================================================================
    # REFUERZOS DE FONDO DE CAJÓN
    # ==========================================================================
    CAJON_REFUERZO_UMBRAL_ANCHO_MM = 900.0 # Ancho que requiere 2 refuerzos
    CAJON_REFUERZO_UMBRAL_MEDIO_MM = 600.0 # Ancho que requiere 1 refuerzo

    # ==========================================================================
    # PANELES Y LISTONES
    # ==========================================================================
    PANEL_CANTO_MM              = 0.5   # Canto estándar panel
    PANEL_CANTO_2MM             = 2.0   # Canto grueso (puertas, frentes)
    PANEL_DESCUENTO_NETO_MM     = 1.0   # Descuento neto estándar
    PANEL_DESCUENTO_BATIENTE_MM = 4.0   # Descuento total puerta batiente
    PANEL_OFFSET_CENTRO_MM      = 30.0  # Offset para centrado
    PANEL_OFFSET_MIN_MM         = 50.0  # Offset mínimo
    PANEL_VANO_MIN_H_MM         = 120.0 # Vano mínimo horizontal
    PANEL_VANO_MIN_V_MM         = 150.0 # Vano mínimo vertical
    PANEL_VANO_MIN_H_SUB_MM     = 150.0 # Vano mínimo sub-parante H
    PANEL_VANO_MIN_V_SUB_MM     = 120.0 # Vano mínimo sub-parante V

    # ==========================================================================
    # REPISAS
    # ==========================================================================
    REPISA_ANCHO_DEFECTO_MM     = 80.0  # Ancho default repisa/listón
    REPISA_PROF_DESCUENTO_MM    = 10.0  # Descuento profundidad repisa
    REPISA_NETO_DESCUENTO_MM    = 2.0   # Descuento neto largo repisa
    REPISA_NETO_DESCUENTO_PROF_MM = 11.0 # Descuento neto profundidad repisa
    REPISA_VANO_MIN_MM          = 50.0  # Vano mínimo repisa

    # ==========================================================================
    # CAJONES - NETO Y DESCUENTOS
    # ==========================================================================
    CAJON_NETO_DESCUENTO_MM     = 4.0   # Descuento neto frente cajón
    CAJON_Z_BOX_OFFSET_MM       = 16.0  # Offset Z caja gaveta sobre frente

    # ==========================================================================
    # CORREDERAS TELESCÓPICAS
    # ==========================================================================
    CORREDERA_TELESCOPICA_LARGOS_MM = [250.0, 300.0, 350.0, 400.0, 450.0, 500.0, 550.0, 600.0].freeze

    # ==========================================================================
    # UMBRALES DE PUERTAS Y BISAGRAS
    # ==========================================================================
    PUERTA_POSICION_BISAGRA_UMBRAL_MM = 600.0 # Ancho umbral para bisagra doble
    PUERTA_VANO_MIN_MM                = 100.0 # Vano mínimo puerta corrediza
    BISAGRA_UMBRAL_ANCHO_900_MM       = 900.0 # Ancho umbral para 3 bisagras
    BISAGRA_UMBRAL_ALTO_900_MM        = 900.0 # Alto umbral para 3 bisagras
    BISAGRA_UMBRAL_ALTO_1600_MM       = 1600.0 # Alto umbral para 4 bisagras
    BISAGRA_UMBRAL_ALTO_2000_MM       = 2000.0 # Alto umbral para 5 bisagras
    PUERTA_LUZ_MULTIPLICADOR_PARANTE_MM = 1.5 # Multiplicador luz con parante central

    # ==========================================================================
    # SEPARACIÓN Y POSICIONAMIENTO
    # ==========================================================================
    SEPARACION_ELEMENTOS_MM      = 300.0 # Separación entre muebles en espacio

    # ==========================================================================
    # DIMENSIONES ESPACIAL MATRIX BUILDER
    # ==========================================================================
    ALTO_ZONA_BAJA_MIN_MM        = 300.0 # Alto mínimo zona baja (fallback)
    FONDO_RETRAIDO_PANEL_TV_MM   = 40.0  # Fondo retraído panel TV pasacables
    RETROCESO_PANEL_ESPEJO_MM    = 20.0  # Retroceso panel espejo respecto a frente
    MESA_ANCHO_UMBRAL_MM         = 1000.0 # Ancho umbral para mesa doble espesor
    FALDON_RETROCESO_MM          = 80.0  # Retroceso faldón estructural
    FALDON_ALTO_MM               = 300.0 # Alto de faldón anti-bamboleo
    CAJON_PROF_CORREDERA_DESCUENTO_MM = 50.0 # Descuento profundidad corredera cajón
    LISTON_PARED_OFFSET_X_MM     = 30.0  # Offset X listón anclaje pared
    LISTON_PARED_LARGO_MIN_MM    = 50.0  # Largo mínimo listón anclaje pared
    LISTON_PARED_Z_OFFSET_MM     = 50.0  # Offset Z base listón anclaje pared
    LISTON_PARED_Z_OFFSET_TOTAL_MM = 100.0 # Offset Z total para distribución listones
    LISTON_PARED_VANO_Z_OFFSET_MM = 40.0 # Offset Z vano listones anclaje
    LISTON_PARED_VANO_Z_OFFSET_TOTAL_MM = 80.0 # Offset Z total vano
    CAJON_DESCUENTO_PROF_CORREDERA_MM = 30.0 # Descuento prof para cálculo corredera
    CAJON_LARGO_CORREDERA_MAX_MM = 250.0 # Largo máximo corredera por defecto

    # ==========================================================================
    # TUBO PERCHERO
    # ==========================================================================
    TUBO_PERCHERO_DIAMETRO_MM   = 12.0  # Diámetro tubo perchero ovalado

    # ==========================================================================
    # MÉTODOS DE VALIDACIÓN
    # ==========================================================================

    # Validar anti-pandeo de repisas/estantes
    def self.vanos_anti_pandeo_ok?(espesor_mm, vano_libre_mm)
      limite = if espesor_mm <= ESPESOR_MELAMINA_15MM
                 VANO_PANDEO_MELAMINA_15MM
               else
                 VANO_PANDEO_MELAMINA_18MM
               end
      vano_libre_mm <= limite
    end

    # Validar ancho de cajón
    def self.cajon_ancho_valido?(ancho_mm)
      ancho_mm >= CAJON_ANCHO_MIN
    end

    # Validar profundidad de módulo
    def self.profundidad_valida?(prof_mm)
      prof_mm >= PROFUNDIDAD_MIN_ESTRUCTURAL && prof_mm <= PROFUNDIDAD_MAX_FUNCIONAL
    end

    # Validar ancho de puerta
    def self.puerta_ancho_valido?(ancho_mm)
      ancho_mm >= PUERTA_ANCHO_MIN && ancho_mm <= PUERTA_ANCHO_MAX
    end

    # Calcular cantidad de bisagras según altura
    def self.bisagras_requeridas(altura_puerta_mm)
      if altura_puerta_mm <= PUERTA_BISAGRA_ALTURA_BAJA
        2
      elsif altura_puerta_mm <= PUERTA_BISAGRA_ALTURA_MEDIA
        3
      else
        4
      end
    end

    # Calcular chazos requeridos para anclaje a muro
    def self.chazos_requeridos(peso_total_kg)
      [((peso_total_kg / CHAZOS_PESO_DIVISOR).ceil * 2), CHAZOS_MINIMOS].max
    end

    # Calcular tornillos soberbios requeridos
    def self.tornillos_soberbios_requeridos(cantidad_piezas)
      cantidad_piezas * TORNILLOS_POR_PIEZA_ESTRUCTURAL
    end

    # Validar zócalo sanitario
    def self.zocalo_valido?(altura_mm, retranqueo_mm)
      altura_mm >= ZOCALO_ALTURA_MIN && altura_mm <= ZOCALO_ALTURA_MAX &&
        retranqueo_mm >= ZOCALO_RETRANQUEO_MIN && retranqueo_mm <= ZOCALO_RETRANQUEO_MAX
    end

    # Validar separación de listones de zócalo
    def self.listones_zocalo_ok?(separacion_mm)
      separacion_mm >= ZOCALO_LISTON_SEPARACION_MIN && separacion_mm <= ZOCALO_LISTON_SEPARACION_MAX
    end

    # Validar dimensión de corte
    def self.dimension_corte_valida?(dim_mm)
      dim_mm >= DIM_MIN_CORTE_MM && dim_mm <= DIM_MAX_TABLERO_MM
    end
  end
end
