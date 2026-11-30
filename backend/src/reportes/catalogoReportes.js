/**
 * catalogoReportes.js
 * Catálogo completo de los 35 reportes requeridos:
 *   - 10 Reportes Básicos     (B01 - B10): 1 sola tabla + funciones SQL de Oracle
 *   - 10 Reportes Específicos (E01 - E10): múltiples tablas + lógica analítica específica
 *   - 10 Reportes Complejos   (C01 - C10): programas PL/SQL (Proc. Almacenados, Funciones y todos los controles)
 *   -  5 Reportes de Control  (K01 - K05): disparadores (triggers) + tablas temporales GTT + vistas + SP + funciones
 */

const REPORTES = [
  // =========================================================================
  // 1. REPORTES BÁSICOS (10) — Consultas simples que involucran 1 tabla y funciones
  // =========================================================================
  {
    codigo: 'B01',
    categoria: 'basicos',
    categoriaLabel: 'Reporte Básico',
    titulo: 'Tarifario Oficial y Duración en Horas de Actividades',
    subtitulo: 'Conversión horaria, proyección de tarifa referencial y extracto descriptivo',
    tecnicaBd: '1 Tabla: ACTIVIDAD | Funciones: UPPER, NVL, ROUND, MOD, TRUNC, SUBSTR, LENGTH',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT id_actividad AS codigo,
             UPPER(nombre) AS actividad,
             NVL(tipo, 'SIN CLASIFICAR') AS modalidad,
             NVL(lugar, 'POR DEFINIR') AS sector,
             TRUNC(NVL(duracion_min, 0) / 60) || 'h ' || LPAD(MOD(NVL(duracion_min, 0), 60), 2, '0') || 'm' AS duracion_fmt,
             ROUND(NVL(duracion_min, 0) / 60, 2) AS horas_dec,
             NVL(costo_soles, 0) AS tarifa_base,
             ROUND(NVL(costo_soles, 0) / NULLIF(NVL(duracion_min, 0) / 60, 0), 2) AS costo_por_hora,
             SUBSTR(NVL(descripcion, 'Sin descripción registrada'), 1, 55) || '...' AS resumen_desc
      FROM ACTIVIDAD
      ORDER BY NVL(costo_soles, 0) DESC, UPPER(nombre)
    `,
    columnas: [
      { key: 'CODIGO', label: 'ID', align: 'center', weight: 0.6, format: 'integer' },
      { key: 'ACTIVIDAD', label: 'Actividad Ecoturística', align: 'left', weight: 2.2 },
      { key: 'MODALIDAD', label: 'Modalidad', align: 'left', weight: 1.4 },
      { key: 'SECTOR', label: 'Sector', align: 'left', weight: 1.4 },
      { key: 'DURACION_FMT', label: 'Duración', align: 'center', weight: 0.9 },
      { key: 'HORAS_DEC', label: 'Horas', align: 'right', weight: 0.8, format: 'decimal' },
      { key: 'TARIFA_BASE', label: 'Tarifa (S/)', align: 'right', weight: 1.1, format: 'currency' },
      { key: 'COSTO_POR_HORA', label: 'S/ por Hora', align: 'right', weight: 1.1, format: 'currency' },
      { key: 'RESUMEN_DESC', label: 'Extracto Técnico', align: 'left', weight: 2.8 }
    ]
  },
  {
    codigo: 'B02',
    categoria: 'basicos',
    categoriaLabel: 'Reporte Básico',
    titulo: 'Resumen Taxonómico de Especies por Reino y Clase',
    subtitulo: 'Conteo de órdenes, familias y porcentaje de documentación de nombres comunes',
    tecnicaBd: '1 Tabla: ESPECIE | Funciones: UPPER, NVL, COUNT, DISTINCT, ROUND',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT UPPER(reino) AS reino,
             NVL(clase, 'No clasificada') AS clase_taxonomica,
             COUNT(*) AS total_especies,
             COUNT(DISTINCT orden) AS total_ordenes,
             COUNT(DISTINCT familia) AS total_familias,
             COUNT(nombre_comun) AS con_nombre_comun,
             COUNT(*) - COUNT(nombre_comun) AS solo_cientifico,
             ROUND((COUNT(nombre_comun) * 100.0) / COUNT(*), 2) AS pct_documentado
      FROM ESPECIE
      GROUP BY UPPER(reino), NVL(clase, 'No clasificada')
      ORDER BY UPPER(reino), total_especies DESC
    `,
    columnas: [
      { key: 'REINO', label: 'Reino', align: 'center', weight: 1.0, format: 'badge' },
      { key: 'CLASE_TAXONOMICA', label: 'Clase Taxonómica', align: 'left', weight: 1.8 },
      { key: 'TOTAL_ESPECIES', label: 'Total Especies', align: 'right', weight: 1.2, format: 'integer' },
      { key: 'TOTAL_ORDENES', label: 'Órdenes', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'TOTAL_FAMILIAS', label: 'Familias', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'CON_NOMBRE_COMUN', label: 'Con Nom. Común', align: 'right', weight: 1.3, format: 'integer' },
      { key: 'SOLO_CIENTIFICO', label: 'Solo Científico', align: 'right', weight: 1.3, format: 'integer' },
      { key: 'PCT_DOCUMENTADO', label: '% Documentado', align: 'right', weight: 1.3, format: 'percent' }
    ]
  },
  {
    codigo: 'B03',
    categoria: 'basicos',
    categoriaLabel: 'Reporte Básico',
    titulo: 'Perfil Demográfico y Estadística Etaria por Nacionalidad',
    subtitulo: 'Promedio, extremos y desviación estándar de edad sobre el padrón de turistas',
    tecnicaBd: '1 Tabla: TURISTA | Funciones: INITCAP, NVL, COUNT, AVG, MIN, MAX, STDDEV, ROUND',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT INITCAP(NVL(nacionalidad, 'No registrada')) AS nacionalidad,
             COUNT(*) AS total_turistas,
             ROUND(AVG(NVL(edad, 0)), 1) AS edad_promedio,
             MIN(edad) AS edad_minima,
             MAX(edad) AS edad_maxima,
             MAX(edad) - MIN(edad) AS amplitud_etaria,
             NVL(ROUND(STDDEV(edad), 2), 0) AS desviacion_edad
      FROM TURISTA
      GROUP BY INITCAP(NVL(nacionalidad, 'No registrada'))
      ORDER BY total_turistas DESC, nacionalidad
    `,
    columnas: [
      { key: 'NACIONALIDAD', label: 'Nacionalidad', align: 'left', weight: 2.0 },
      { key: 'TOTAL_TURISTAS', label: 'Turistas Registrados', align: 'right', weight: 1.4, format: 'integer' },
      { key: 'EDAD_PROMEDIO', label: 'Edad Media', align: 'right', weight: 1.2, format: 'decimal' },
      { key: 'EDAD_MINIMA', label: 'Edad Mín.', align: 'right', weight: 1.1, format: 'integer' },
      { key: 'EDAD_MAXIMA', label: 'Edad Máx.', align: 'right', weight: 1.1, format: 'integer' },
      { key: 'AMPLITUD_ETARIA', label: 'Rango (Años)', align: 'right', weight: 1.2, format: 'integer' },
      { key: 'DESVIACION_EDAD', label: 'Desv. Estándar', align: 'right', weight: 1.3, format: 'decimal' }
    ]
  },
  {
    codigo: 'B04',
    categoria: 'basicos',
    categoriaLabel: 'Reporte Básico',
    titulo: 'Estadística Biométrica y Antigüedad de Monitoreo por Sexo',
    subtitulo: 'Agrupación de ejemplares fichados con cálculo de meses de seguimiento en reserva',
    tecnicaBd: '1 Tabla: ANIMAL | Funciones: DECODE, COUNT, AVG, MIN, MAX, MONTHS_BETWEEN, TO_CHAR, ROUND',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT DECODE(sexo, 'M', 'Macho (M)', 'F', 'Hembra (F)', 'No Determinado (U)') AS categoria_sexo,
             COUNT(*) AS ejemplares,
             ROUND(AVG(NVL(edad_anios, 0)), 2) AS edad_media_anios,
             MIN(NVL(edad_anios, 0)) AS edad_min,
             MAX(NVL(edad_anios, 0)) AS edad_max,
             TO_CHAR(MIN(fecha_registro), 'DD/MM/YYYY') AS primer_registro,
             TO_CHAR(MAX(fecha_registro), 'DD/MM/YYYY') AS ultimo_registro,
             ROUND(AVG(MONTHS_BETWEEN(SYSDATE, fecha_registro)), 1) AS meses_monitoreo_prom
      FROM ANIMAL
      GROUP BY sexo
      ORDER BY ejemplares DESC
    `,
    columnas: [
      { key: 'CATEGORIA_SEXO', label: 'Sexo Biológico', align: 'left', weight: 1.8 },
      { key: 'EJEMPLARES', label: 'Individuos', align: 'right', weight: 1.1, format: 'integer' },
      { key: 'EDAD_MEDIA_ANIOS', label: 'Edad Media (Años)', align: 'right', weight: 1.3, format: 'decimal' },
      { key: 'EDAD_MIN', label: 'Edad Mín.', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'EDAD_MAX', label: 'Edad Máx.', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'PRIMER_REGISTRO', label: 'Primer Registro', align: 'center', weight: 1.3 },
      { key: 'ULTIMO_REGISTRO', label: 'Último Registro', align: 'center', weight: 1.3 },
      { key: 'MESES_MONITOREO_PROM', label: 'Meses Seguimiento', align: 'right', weight: 1.4, format: 'decimal' }
    ]
  },
  {
    codigo: 'B05',
    categoria: 'basicos',
    categoriaLabel: 'Reporte Básico',
    titulo: 'Directorio Codificado y Credenciales Institucionales de Personal',
    subtitulo: 'Generación de código SERNANP, iniciales y correo institucional estandarizado',
    tecnicaBd: '1 Tabla: PERSONAL | Funciones: LPAD, UPPER, LOWER, INITCAP, SUBSTR, TRANSLATE, TRIM, NVL',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT 'RNPG-' || LPAD(id_personal, 4, '0') AS legajo,
             UPPER(NVL(apellido, 'S/A')) || ', ' || INITCAP(nombre) AS servidor_publico,
             UPPER(SUBSTR(TRIM(nombre), 1, 1) || SUBSTR(NVL(TRIM(apellido), 'X'), 1, 1)) AS siglas,
             NVL(cargo, 'Sin cargo asignado') AS cargo_actual,
             NVL(especialidad, 'Gestión General') AS especialidad_tecnica,
             LOWER(
               TRANSLATE(
                 SUBSTR(TRIM(nombre), 1, 1) || '.' ||
                 SUBSTR(NVL(TRIM(apellido), 'sernanp'), 1,
                        DECODE(INSTR(NVL(TRIM(apellido), 'sernanp'), ' '), 0, LENGTH(NVL(TRIM(apellido), 'sernanp')), INSTR(NVL(TRIM(apellido), 'sernanp'), ' ') - 1)),
                 'áéíóúÁÉÍÓÚñÑ', 'aeiouAEIOUnN'
               )
             ) || '@sernanp.gob.pe' AS correo_institucional
      FROM PERSONAL
      ORDER BY UPPER(NVL(apellido, 'Z')), INITCAP(nombre)
    `,
    columnas: [
      { key: 'LEGAJO', label: 'Legajo', align: 'center', weight: 1.1 },
      { key: 'SERVIDOR_PUBLICO', label: 'Apellidos y Nombres', align: 'left', weight: 2.3 },
      { key: 'SIGLAS', label: 'Iniciales', align: 'center', weight: 0.8 },
      { key: 'CARGO_ACTUAL', label: 'Cargo Funcional', align: 'left', weight: 1.8 },
      { key: 'ESPECIALIDAD_TECNICA', label: 'Especialidad', align: 'left', weight: 2.2 },
      { key: 'CORREO_INSTITUCIONAL', label: 'Correo Referencial', align: 'left', weight: 2.2 }
    ]
  },
  {
    codigo: 'B06',
    categoria: 'basicos',
    categoriaLabel: 'Reporte Básico',
    titulo: 'Extensión Territorial y Equivalencias Métricas de Áreas Protegidas',
    subtitulo: 'Conversión de superficie en hectáreas a km², acres y radio equivalente',
    tecnicaBd: '1 Tabla: RESERVA | Funciones: UPPER, NVL, ROUND, SQRT, ACOS',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT id_reserva,
             UPPER(nombre) AS area_protegida,
             NVL(categoria, 'Sin categoría') AS categoria_manejo,
             NVL(ubicacion, 'No especificada') AS ubicacion_politica,
             ROUND(NVL(superficie_ha, 0), 2) AS superficie_ha,
             ROUND(NVL(superficie_ha, 0) / 100, 2) AS superficie_km2,
             ROUND(NVL(superficie_ha, 0) * 2.47105, 1) AS superficie_acres,
             ROUND(SQRT((NVL(superficie_ha, 0) / 100) / ACOS(-1)), 2) AS radio_equiv_km
      FROM RESERVA
      ORDER BY NVL(superficie_ha, 0) DESC
    `,
    columnas: [
      { key: 'ID_RESERVA', label: 'ID', align: 'center', weight: 0.6, format: 'integer' },
      { key: 'AREA_PROTEGIDA', label: 'Área / Sector Protegido', align: 'left', weight: 2.8 },
      { key: 'CATEGORIA_MANEJO', label: 'Categoría', align: 'left', weight: 1.8 },
      { key: 'UBICACION_Politica'.toUpperCase(), label: 'Ubicación', align: 'left', weight: 1.5 },
      { key: 'SUPERFICIE_HA', label: 'Hectáreas (ha)', align: 'right', weight: 1.3, format: 'decimal' },
      { key: 'SUPERFICIE_KM2', label: 'Área (km²)', align: 'right', weight: 1.1, format: 'decimal' },
      { key: 'SUPERFICIE_ACRES', label: 'Área (Acres)', align: 'right', weight: 1.2, format: 'decimal' },
      { key: 'RADIO_EQUIV_KM', label: 'Radio Eq. (km)', align: 'right', weight: 1.2, format: 'decimal' }
    ]
  },
  {
    codigo: 'B07',
    categoria: 'basicos',
    categoriaLabel: 'Reporte Básico',
    titulo: 'Capacidad Poblacional Estimada de Hatos por Sector Geográfico',
    subtitulo: 'Consolidado censal de unidades de manejo en campo con métricas de tendencia central',
    tecnicaBd: '1 Tabla: HATO | Funciones: UPPER, NVL, COUNT, SUM, AVG, MIN, MAX, ROUND',
    orientacion: 'portrait',
    tipoEjecucion: 'sql',
    sql: `
      SELECT UPPER(NVL(zona, 'ZONA NO ASIGNADA')) AS sector_geografico,
             COUNT(id_hato) AS total_hatos,
             SUM(NVL(cantidad_animales, 0)) AS poblacion_total,
             ROUND(AVG(NVL(cantidad_animales, 0)), 1) AS promedio_por_hato,
             MIN(NVL(cantidad_animales, 0)) AS hato_menor,
             MAX(NVL(cantidad_animales, 0)) AS hato_mayor
      FROM HATO
      GROUP BY UPPER(NVL(zona, 'ZONA NO ASIGNADA'))
      ORDER BY poblacion_total DESC
    `,
    columnas: [
      { key: 'SECTOR_GEOGRAFICO', label: 'Sector / Zona de Hato', align: 'left', weight: 2.4 },
      { key: 'TOTAL_HATOS', label: 'N° Hatos', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'POBLACION_TOTAL', label: 'Población Total', align: 'right', weight: 1.3, format: 'integer' },
      { key: 'PROMEDIO_POR_HATO', label: 'Media / Hato', align: 'right', weight: 1.2, format: 'decimal' },
      { key: 'HATO_MENOR', label: 'Mínimo', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'HATO_MAYOR', label: 'Máximo', align: 'right', weight: 1.0, format: 'integer' }
    ]
  },
  {
    codigo: 'B08',
    categoria: 'basicos',
    categoriaLabel: 'Reporte Básico',
    titulo: 'Consolidado Anual de Recaudación y Afluencia en Reservas de Visita',
    subtitulo: 'Evolución cronológica de reservas registradas, visitantes, ticket medio y recaudación',
    tecnicaBd: '1 Tabla: RESERVA_VISITA | Funciones: EXTRACT, COUNT, SUM, AVG, MAX, DECODE, ROUND',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT EXTRACT(YEAR FROM fecha_visita) AS anio_visita,
             COUNT(*) AS total_reservas,
             SUM(DECODE(estado, 'CONFIRMADA', 1, 0)) AS confirmadas,
             SUM(DECODE(estado, 'PENDIENTE', 1, 0)) AS pendientes,
             SUM(DECODE(estado, 'CANCELADA', 1, 0)) AS canceladas,
             SUM(DECODE(estado, 'CONFIRMADA', num_personas, 0)) AS visitantes_efectivos,
             ROUND(SUM(DECODE(estado, 'CONFIRMADA', monto_total, 0)), 2) AS ingreso_confirmado,
             ROUND(AVG(DECODE(estado, 'CONFIRMADA', monto_total, NULL)), 2) AS ticket_promedio,
             MAX(monto_total) AS reserva_maxima
      FROM RESERVA_VISITA
      GROUP BY EXTRACT(YEAR FROM fecha_visita)
      ORDER BY anio_visita DESC
    `,
    columnas: [
      { key: 'ANIO_VISITA', label: 'Año', align: 'center', weight: 0.8 },
      { key: 'TOTAL_RESERVAS', label: 'Reservas', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'CONFIRMADAS', label: 'Confirm.', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'PENDIENTES', label: 'Pend.', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'CANCELADAS', label: 'Cancel.', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'VISITANTES_EFECTIVOS', label: 'Visitantes', align: 'right', weight: 1.1, format: 'integer' },
      { key: 'INGRESO_CONFIRMADO', label: 'Recaudación (S/)', align: 'right', weight: 1.5, format: 'currency' },
      { key: 'TICKET_PROMEDIO', label: 'Ticket Medio (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'RESERVA_MAXIMA', label: 'Máx. Reserva (S/)', align: 'right', weight: 1.4, format: 'currency' }
    ]
  },
  {
    codigo: 'B09',
    categoria: 'basicos',
    categoriaLabel: 'Reporte Básico',
    titulo: 'Capacidad Instalada de Cupos Diarios y Proyección Mensual por Turno',
    subtitulo: 'Distribución de aforo ofertado en las tres franjas horarias oficiales (08:00, 11:00, 14:00)',
    tecnicaBd: '1 Tabla: HORARIO_ACTIVIDAD | Funciones: DECODE, COUNT, SUM, AVG, MIN, MAX, ROUND',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT hora_inicio AS franja_horaria,
             DECODE(hora_inicio,
                    '08:00', 'Primer Turno — Mañana Alta',
                    '11:00', 'Segundo Turno — Media Mañana',
                    '14:00', 'Tercer Turno — Tarde Andina',
                    'Horario Especial') AS denominacion_turno,
             COUNT(id_actividad) AS actividades_programadas,
             SUM(cupo_maximo) AS cupo_diario_total,
             SUM(cupo_maximo) * 30 AS capacidad_mensual_30d,
             SUM(cupo_maximo) * 365 AS capacidad_anual_365d,
             ROUND(AVG(cupo_maximo), 1) AS cupo_promedio
      FROM HORARIO_ACTIVIDAD
      GROUP BY hora_inicio
      ORDER BY hora_inicio
    `,
    columnas: [
      { key: 'FRANJA_HORARIA', label: 'Hora', align: 'center', weight: 0.9 },
      { key: 'DENOMINACION_TURNO', label: 'Denominación Operativa', align: 'left', weight: 2.4 },
      { key: 'ACTIVIDADES_PROGRAMADAS', label: 'Actividades', align: 'right', weight: 1.2, format: 'integer' },
      { key: 'CUPO_DIARIO_TOTAL', label: 'Cupo Diario', align: 'right', weight: 1.2, format: 'integer' },
      { key: 'CAPACIDAD_MENSUAL_30D', label: 'Proy. 30 Días', align: 'right', weight: 1.3, format: 'integer' },
      { key: 'CAPACIDAD_ANUAL_365D', label: 'Proy. Anual', align: 'right', weight: 1.3, format: 'integer' },
      { key: 'CUPO_PROMEDIO', label: 'Cupo Medio', align: 'right', weight: 1.1, format: 'decimal' }
    ]
  },
  {
    codigo: 'B10',
    categoria: 'basicos',
    categoriaLabel: 'Reporte Básico',
    titulo: 'Distribución del Catálogo Biológico según Categoría de Amenaza UICN',
    subtitulo: 'Conteo de especies de flora y fauna por estado de conservación y muestra representativa',
    tecnicaBd: '1 Tabla: ESPECIE | Funciones: NVL, DECODE, COUNT, SUM, ROUND, LISTAGG (ON OVERFLOW TRUNCATE)',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT NVL(estado_conservacion, 'NE') AS codigo_uicn,
             DECODE(NVL(estado_conservacion, 'NE'),
                    'CR', 'En Peligro Crítico',
                    'EN', 'En Peligro',
                    'VU', 'Vulnerable',
                    'NT', 'Casi Amenazada',
                    'LC', 'Preocupación Menor',
                    'DD', 'Datos Insuficientes',
                    'No Evaluada') AS descripcion_uicn,
             COUNT(*) AS total_especies,
             SUM(DECODE(reino, 'FAUNA', 1, 0)) AS especies_fauna,
             SUM(DECODE(reino, 'FLORA', 1, 0)) AS especies_flora,
             LISTAGG(NVL(nombre_comun, nombre_cientifico), ', ' ON OVERFLOW TRUNCATE '...' WITHOUT COUNT)
               WITHIN GROUP (ORDER BY nombre_cientifico) AS ejemplos_representativos
      FROM ESPECIE
      GROUP BY NVL(estado_conservacion, 'NE')
      ORDER BY DECODE(NVL(estado_conservacion, 'NE'), 'CR', 1, 'EN', 2, 'VU', 3, 'NT', 4, 'DD', 5, 'LC', 6, 7)
    `,
    columnas: [
      { key: 'CODIGO_UICN', label: 'UICN', align: 'center', weight: 0.8, format: 'badge' },
      { key: 'DESCRIPCION_UICN', label: 'Categoría Oficial', align: 'left', weight: 1.8 },
      { key: 'TOTAL_ESPECIES', label: 'Total', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'ESPECIES_FAUNA', label: 'Fauna', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'ESPECIES_FLORA', label: 'Flora', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'EJEMPLOS_REPRESENTATIVOS', label: 'Especies Representativas en Pampa Galeras', align: 'left', weight: 4.5 }
    ]
  },

  // =========================================================================
  // 2. REPORTES ESPECÍFICOS (10) — Consultas complejas con múltiples tablas y lógica específica
  // =========================================================================
  {
    codigo: 'E01',
    categoria: 'especificos',
    categoriaLabel: 'Reporte Específico',
    titulo: 'Personal cuyas Actividades Superaron su Propia Recaudación en los Últimos 5 Años',
    subtitulo: 'Comparativa interanual e histórica propia (ventana móvil de 5 años) del personal asignado',
    tecnicaBd: '5 Tablas: PERSONAL, ACTIVIDAD_PERSONAL, ACTIVIDAD, HORARIO_ACTIVIDAD, RESERVA_VISITA | CTE + LAG + AVG OVER',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      WITH recaudacion_anual AS (
        SELECT p.id_personal,
               p.nombre || ' ' || NVL(p.apellido, '') AS personal,
               NVL(p.cargo, 'Especialista') AS cargo,
               NVL(p.especialidad, 'General') AS especialidad,
               EXTRACT(YEAR FROM rv.fecha_visita) AS anio,
               COUNT(DISTINCT rv.id_reserva_visita) AS reservas_atendidas,
               SUM(rv.num_personas) AS visitantes,
               SUM(rv.monto_total) AS recaudacion_anio
        FROM PERSONAL p
        JOIN ACTIVIDAD_PERSONAL ap ON ap.id_personal = p.id_personal
        JOIN ACTIVIDAD a           ON a.id_actividad = ap.id_actividad
        JOIN HORARIO_ACTIVIDAD h   ON h.id_actividad = a.id_actividad
        JOIN RESERVA_VISITA rv     ON rv.id_horario  = h.id_horario
        WHERE rv.estado = 'CONFIRMADA'
          AND EXTRACT(YEAR FROM rv.fecha_visita) >= EXTRACT(YEAR FROM SYSDATE) - 4
        GROUP BY p.id_personal, p.nombre, p.apellido, p.cargo, p.especialidad,
                 EXTRACT(YEAR FROM rv.fecha_visita)
      ),
      comparativa AS (
        SELECT ra.*,
               LAG(ra.recaudacion_anio) OVER (PARTITION BY ra.id_personal ORDER BY ra.anio) AS recaudacion_anio_previo,
               ROUND(AVG(ra.recaudacion_anio) OVER (PARTITION BY ra.id_personal), 2) AS promedio_propio_5a
        FROM recaudacion_anual ra
      )
      SELECT personal,
             cargo,
             especialidad,
             anio AS anio_superacion,
             visitantes,
             recaudacion_anio_previo AS marca_previa_soles,
             promedio_propio_5a AS promedio_5a_soles,
             recaudacion_anio AS recaudacion_lograda_soles,
             ROUND(((recaudacion_anio - recaudacion_anio_previo) / NULLIF(recaudacion_anio_previo, 0)) * 100, 2) AS crecimiento_pct
      FROM comparativa
      WHERE recaudacion_anio_previo IS NOT NULL
        AND recaudacion_anio > recaudacion_anio_previo
        AND recaudacion_anio >= promedio_propio_5a
      ORDER BY anio_superacion DESC, crecimiento_pct DESC
    `,
    columnas: [
      { key: 'PERSONAL', label: 'Servidor / Guía Responsable', align: 'left', weight: 2.1 },
      { key: 'CARGO', label: 'Cargo', align: 'left', weight: 1.5 },
      { key: 'ESPECIALIDAD', label: 'Especialidad', align: 'left', weight: 1.8 },
      { key: 'ANIO_SUPERACION', label: 'Año', align: 'center', weight: 0.8 },
      { key: 'VISITANTES', label: 'Visitantes', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'MARCA_PREVIA_SOLES', label: 'Año Previo (S/)', align: 'right', weight: 1.3, format: 'currency' },
      { key: 'PROMEDIO_5A_SOLES', label: 'Prom. 5 Años (S/)', align: 'right', weight: 1.3, format: 'currency' },
      { key: 'RECAUDACION_LOGRADA_SOLES', label: 'Logro Actual (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'CRECIMIENTO_PCT', label: '% Superación', align: 'right', weight: 1.2, format: 'percent' }
    ]
  },
  {
    codigo: 'E02',
    categoria: 'especificos',
    categoriaLabel: 'Reporte Específico',
    titulo: 'Actividades que Superaron sus Propias Ventas e Ingresos en los Últimos 5 Años',
    subtitulo: 'Detección de récords de facturación por ruta frente a su histórico previo de 5 años',
    tecnicaBd: '4 Tablas: ACTIVIDAD, HORARIO_ACTIVIDAD, RESERVA_VISITA, RESERVA | CTE + MAX OVER ventana precedente',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      WITH ventas_actividad AS (
        SELECT a.id_actividad,
               a.nombre AS actividad,
               NVL(a.tipo, 'General') AS tipo,
               r.nombre AS reserva_natural,
               EXTRACT(YEAR FROM rv.fecha_visita) AS anio,
               COUNT(rv.id_reserva_visita) AS reservas,
               SUM(rv.num_personas) AS personas,
               SUM(rv.monto_total) AS ventas_anio
        FROM ACTIVIDAD a
        JOIN HORARIO_ACTIVIDAD h ON h.id_actividad = a.id_actividad
        JOIN RESERVA_VISITA rv   ON rv.id_horario  = h.id_horario
        JOIN RESERVA r           ON r.id_reserva   = rv.id_reserva
        WHERE rv.estado = 'CONFIRMADA'
          AND EXTRACT(YEAR FROM rv.fecha_visita) >= EXTRACT(YEAR FROM SYSDATE) - 4
        GROUP BY a.id_actividad, a.nombre, a.tipo, r.nombre, EXTRACT(YEAR FROM rv.fecha_visita)
      ),
      evaluacion AS (
        SELECT va.*,
               MAX(va.ventas_anio) OVER (
                 PARTITION BY va.id_actividad
                 ORDER BY va.anio
                 ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
               ) AS record_previo
        FROM ventas_actividad va
      )
      SELECT actividad,
             tipo,
             anio AS anio_record,
             reservas,
             personas AS visitantes,
             record_previo AS maximo_historico_previo,
             ventas_anio AS nueva_marca_ventas,
             ventas_anio - record_previo AS excedente_soles,
             ROUND(((ventas_anio - record_previo) / NULLIF(record_previo, 0)) * 100, 2) AS superacion_pct
      FROM evaluacion
      WHERE record_previo IS NOT NULL
        AND ventas_anio > record_previo
      ORDER BY anio_record DESC, superacion_pct DESC
    `,
    columnas: [
      { key: 'ACTIVIDAD', label: 'Actividad Ecoturística', align: 'left', weight: 2.2 },
      { key: 'TIPO', label: 'Categoría', align: 'left', weight: 1.4 },
      { key: 'ANIO_RECORD', label: 'Año Récord', align: 'center', weight: 0.9 },
      { key: 'RESERVAS', label: 'Reservas', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'VISITANTES', label: 'Visitantes', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'MAXIMO_HISTORICO_PREVIO', label: 'Récord Previo (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'NUEVA_MARCA_VENTAS', label: 'Nueva Marca (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'EXCEDENTE_SOLES', label: 'Incremento (S/)', align: 'right', weight: 1.3, format: 'currency' },
      { key: 'SUPERACION_PCT', label: '% Récord', align: 'right', weight: 1.1, format: 'percent' }
    ]
  },
  {
    codigo: 'E03',
    categoria: 'especificos',
    categoriaLabel: 'Reporte Específico',
    titulo: 'Turistas Destacados con Gasto Superior al Promedio de su Nacionalidad',
    subtitulo: 'Subconsulta correlacionada y funciones ventana comparando cada visitante con sus connacionales',
    tecnicaBd: '5 Tablas: TURISTA, RESERVA_VISITA, HORARIO_ACTIVIDAD, ACTIVIDAD, RESERVA | CTE + AVG OVER PARTITION',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      WITH gasto_turista AS (
        SELECT t.id_turista,
               t.dni,
               t.nombre || ' ' || NVL(t.apellido, '') AS turista,
               NVL(t.nacionalidad, 'No registrada') AS nacionalidad,
               t.edad,
               COUNT(rv.id_reserva_visita) AS reservas_conf,
               COUNT(DISTINCT a.id_actividad) AS actividades_distintas,
               SUM(rv.monto_total) AS gasto_individual
        FROM TURISTA t
        JOIN RESERVA_VISITA rv   ON rv.id_turista  = t.id_turista
        JOIN HORARIO_ACTIVIDAD h ON h.id_horario   = rv.id_horario
        JOIN ACTIVIDAD a         ON a.id_actividad = h.id_actividad
        JOIN RESERVA r           ON r.id_reserva   = rv.id_reserva
        WHERE rv.estado = 'CONFIRMADA'
        GROUP BY t.id_turista, t.dni, t.nombre, t.apellido, t.nacionalidad, t.edad
      ),
      con_promedio AS (
        SELECT gt.*,
               ROUND(AVG(gt.gasto_individual) OVER (PARTITION BY gt.nacionalidad), 2) AS promedio_nacionalidad,
               COUNT(*) OVER (PARTITION BY gt.nacionalidad) AS pares_nacionalidad
        FROM gasto_turista gt
      )
      SELECT dni,
             turista,
             nacionalidad,
             edad,
             reservas_conf,
             actividades_distintas,
             promedio_nacionalidad,
             gasto_individual,
             ROUND(gasto_individual - promedio_nacionalidad, 2) AS diferencial_soles
      FROM con_promedio
      WHERE gasto_individual >= promedio_nacionalidad
      ORDER BY diferencial_soles DESC, gasto_individual DESC
    `,
    columnas: [
      { key: 'DNI', label: 'Documento', align: 'center', weight: 1.1 },
      { key: 'TURISTA', label: 'Visitante', align: 'left', weight: 2.1 },
      { key: 'NACIONALIDAD', label: 'Nacionalidad', align: 'left', weight: 1.4 },
      { key: 'EDAD', label: 'Edad', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'RESERVAS_CONF', label: 'Visitas', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'ACTIVIDADES_DISTINTAS', label: 'Rutas', align: 'right', weight: 0.8, format: 'integer' },
      { key: 'PROMEDIO_NACIONALIDAD', label: 'Prom. País (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'GASTO_INDIVIDUAL', label: 'Gasto Total (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'DIFERENCIAL_SOLES', label: 'Sobre Prom. (S/)', align: 'right', weight: 1.4, format: 'currency' }
    ]
  },
  {
    codigo: 'E04',
    categoria: 'especificos',
    categoriaLabel: 'Reporte Específico',
    titulo: 'Índice de Ocupación Real vs. Capacidad Ofertada por Actividad y Horario',
    subtitulo: 'Evaluación de saturación por turno en fechas efectivamente operadas y ranking de demanda',
    tecnicaBd: '4 Tablas: ACTIVIDAD, HORARIO_ACTIVIDAD, RESERVA_VISITA, TURISTA | DENSE_RANK + CASE + NULLIF',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT DENSE_RANK() OVER (
               ORDER BY NVL(ROUND((SUM(CASE WHEN rv.estado IN ('CONFIRMADA','PENDIENTE') THEN rv.num_personas ELSE 0 END) * 100.0) /
                 NULLIF(COUNT(DISTINCT CASE WHEN rv.estado IN ('CONFIRMADA','PENDIENTE') THEN rv.fecha_visita END) * h.cupo_maximo, 0), 2), 0) DESC
             ) AS ranking,
             a.nombre AS actividad,
             NVL(a.lugar, 'General') AS sector,
             h.hora_inicio AS turno,
             h.cupo_maximo AS cupo_diario,
             COUNT(DISTINCT CASE WHEN rv.estado IN ('CONFIRMADA','PENDIENTE') THEN rv.fecha_visita END) AS fechas_operadas,
             COUNT(DISTINCT CASE WHEN rv.estado IN ('CONFIRMADA','PENDIENTE') THEN t.id_turista END) AS titulares_unicos,
             NVL(SUM(CASE WHEN rv.estado IN ('CONFIRMADA','PENDIENTE') THEN rv.num_personas ELSE 0 END), 0) AS plazas_ocupadas,
             NVL(ROUND((SUM(CASE WHEN rv.estado IN ('CONFIRMADA','PENDIENTE') THEN rv.num_personas ELSE 0 END) * 100.0) /
               NULLIF(COUNT(DISTINCT CASE WHEN rv.estado IN ('CONFIRMADA','PENDIENTE') THEN rv.fecha_visita END) * h.cupo_maximo, 0), 2), 0) AS pct_ocupacion,
             CASE
               WHEN NVL((SUM(CASE WHEN rv.estado IN ('CONFIRMADA','PENDIENTE') THEN rv.num_personas ELSE 0 END) * 100.0) /
                 NULLIF(COUNT(DISTINCT CASE WHEN rv.estado IN ('CONFIRMADA','PENDIENTE') THEN rv.fecha_visita END) * h.cupo_maximo, 0), 0) >= 40 THEN 'ALTA DEMANDA'
               WHEN COUNT(DISTINCT CASE WHEN rv.estado IN ('CONFIRMADA','PENDIENTE') THEN rv.fecha_visita END) > 0 THEN 'DEMANDA MODERADA'
               ELSE 'SIN RESERVAS ACTIVAS'
             END AS nivel_demanda
      FROM ACTIVIDAD a
      JOIN HORARIO_ACTIVIDAD h ON h.id_actividad = a.id_actividad
      LEFT JOIN RESERVA_VISITA rv ON rv.id_horario = h.id_horario
      LEFT JOIN TURISTA t ON t.id_turista = rv.id_turista
      GROUP BY a.nombre, a.lugar, h.hora_inicio, h.cupo_maximo
      ORDER BY pct_ocupacion DESC, plazas_ocupadas DESC
    `,
    columnas: [
      { key: 'RANKING', label: 'Rank', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'ACTIVIDAD', label: 'Actividad', align: 'left', weight: 2.2 },
      { key: 'SECTOR', label: 'Sector', align: 'left', weight: 1.4 },
      { key: 'TURNO', label: 'Turno', align: 'center', weight: 0.8 },
      { key: 'CUPO_DIARIO', label: 'Cupo', align: 'right', weight: 0.8, format: 'integer' },
      { key: 'FECHAS_OPERADAS', label: 'Días Op.', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'TITULARES_UNICOS', label: 'Titulares', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'PLAZAS_OCUPADAS', label: 'Personas', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'PCT_OCUPACION', label: '% Ocupación', align: 'right', weight: 1.2, format: 'percent' },
      { key: 'NIVEL_DEMANDA', label: 'Clasificación', align: 'center', weight: 1.6, format: 'badge' }
    ]
  },
  {
    codigo: 'E05',
    categoria: 'especificos',
    categoriaLabel: 'Reporte Específico',
    titulo: 'Análisis de Deserción, Cancelaciones y Lucro Cesante por Actividad',
    subtitulo: 'Impacto económico de reservas anuladas, tasa de cancelación y causas frecuentes',
    tecnicaBd: '5 Tablas: ACTIVIDAD, HORARIO_ACTIVIDAD, RESERVA_VISITA, TURISTA, RESERVA | Agregación condicional + LISTAGG',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT a.nombre AS actividad,
             r.nombre AS reserva,
             COUNT(rv.id_reserva_visita) AS reservas_totales,
             SUM(CASE WHEN rv.estado = 'CANCELADA' THEN 1 ELSE 0 END) AS reservas_canceladas,
             ROUND((SUM(CASE WHEN rv.estado = 'CANCELADA' THEN 1 ELSE 0 END) * 100.0) /
                   NULLIF(COUNT(rv.id_reserva_visita), 0), 2) AS tasa_desercion_pct,
             NVL(SUM(CASE WHEN rv.estado = 'CANCELADA' THEN rv.monto_total ELSE 0 END), 0) AS lucro_cesante_soles,
             NVL(SUM(CASE WHEN rv.estado = 'CONFIRMADA' THEN rv.monto_total ELSE 0 END), 0) AS ingreso_retenido_soles,
             ROUND(AVG(CASE WHEN rv.estado = 'CANCELADA' THEN t.edad END), 1) AS edad_media_cancela,
             NVL(
               LISTAGG(DISTINCT SUBSTR(rv.motivo_cancelacion, 1, 38), ' | ' ON OVERFLOW TRUNCATE '...' WITHOUT COUNT)
                 WITHIN GROUP (ORDER BY rv.motivo_cancelacion),
               'Sin cancelaciones registradas'
             ) AS motivos_detectados
      FROM ACTIVIDAD a
      JOIN HORARIO_ACTIVIDAD h ON h.id_actividad = a.id_actividad
      LEFT JOIN RESERVA_VISITA rv ON rv.id_horario = h.id_horario
      LEFT JOIN TURISTA t ON t.id_turista = rv.id_turista
      LEFT JOIN RESERVA r ON r.id_reserva = NVL(rv.id_reserva, 1)
      GROUP BY a.nombre, r.nombre
      ORDER BY lucro_cesante_soles DESC, tasa_desercion_pct DESC
    `,
    columnas: [
      { key: 'ACTIVIDAD', label: 'Actividad', align: 'left', weight: 2.0 },
      { key: 'RESERVAS_TOTALES', label: 'Totales', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'RESERVAS_CANCELADAS', label: 'Anuladas', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'TASA_DESERCION_PCT', label: '% Deserción', align: 'right', weight: 1.1, format: 'percent' },
      { key: 'LUCRO_CESANTE_SOLES', label: 'Lucro Cesante (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'INGRESO_RETENIDO_SOLES', label: 'Efectivo (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'EDAD_MEDIA_CANCELA', label: 'Edad Media', align: 'right', weight: 1.0, format: 'decimal' },
      { key: 'MOTIVOS_DETECTADOS', label: 'Principales Motivos de Cancelación', align: 'left', weight: 3.0 }
    ]
  },
  {
    codigo: 'E06',
    categoria: 'especificos',
    categoriaLabel: 'Reporte Específico',
    titulo: 'Fauna Amenazada y Casi Amenazada (CR/EN/VU/NT/DD) Monitoreada por Hato y Área',
    subtitulo: 'Distribución espacial, equilibrio reproductivo hembra/macho y longevidad media',
    tecnicaBd: '4 Tablas: ESPECIE, ANIMAL, HATO, RESERVA | Joins múltiples + CASE de prioridad UICN',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT e.estado_conservacion AS uicn,
             NVL(e.nombre_comun, e.nombre_cientifico) AS especie,
             e.nombre_cientifico,
             NVL(h.zona, 'Sin ejemplar fichado') AS zona_hato,
             NVL(r.nombre, 'Ámbito general RNPG') AS area_protegida,
             COUNT(a.id_animal) AS individuos_fichados,
             SUM(CASE WHEN a.sexo = 'F' THEN 1 ELSE 0 END) AS hembras,
             SUM(CASE WHEN a.sexo = 'M' THEN 1 ELSE 0 END) AS machos,
             NVL(ROUND(AVG(a.edad_anios), 1), 0) AS edad_promedio,
             CASE
               WHEN e.estado_conservacion IN ('CR', 'EN') THEN 'PROTECCIÓN ESTRICTA'
               WHEN e.estado_conservacion = 'VU'          THEN 'VIGILANCIA ALTA'
               ELSE 'MONITOREO PREVENTIVO'
             END AS protocolo_conservacion
      FROM ESPECIE e
      LEFT JOIN ANIMAL a  ON a.id_especie = e.id_especie
      LEFT JOIN HATO h    ON h.id_hato    = a.id_hato
      LEFT JOIN RESERVA r ON r.id_reserva = h.id_reserva
      WHERE e.reino = 'FAUNA'
        AND e.estado_conservacion IN ('CR', 'EN', 'VU', 'NT', 'DD')
      GROUP BY e.estado_conservacion, e.nombre_comun, e.nombre_cientifico, h.zona, r.nombre
      ORDER BY DECODE(e.estado_conservacion, 'CR', 1, 'EN', 2, 'VU', 3, 'NT', 4, 5),
               individuos_fichados DESC
    `,
    columnas: [
      { key: 'UICN', label: 'UICN', align: 'center', weight: 0.7, format: 'badge' },
      { key: 'ESPECIE', label: 'Nombre Común', align: 'left', weight: 1.7 },
      { key: 'NOMBRE_CIENTIFICO', label: 'Nombre Científico', align: 'left', weight: 1.9 },
      { key: 'ZONA_HATO', label: 'Sector / Hato', align: 'left', weight: 1.5 },
      { key: 'INDIVIDUOS_FICHADOS', label: 'Fichados', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'HEMBRAS', label: 'Hembras', align: 'right', weight: 0.8, format: 'integer' },
      { key: 'MACHOS', label: 'Machos', align: 'right', weight: 0.8, format: 'integer' },
      { key: 'EDAD_PROMEDIO', label: 'Edad Media', align: 'right', weight: 1.0, format: 'decimal' },
      { key: 'PROTOCOLO_CONSERVACION', label: 'Protocolo SERNANP', align: 'center', weight: 1.8, format: 'badge' }
    ]
  },
  {
    codigo: 'E07',
    categoria: 'especificos',
    categoriaLabel: 'Reporte Específico',
    titulo: 'Brecha de Identificación Individual y Riqueza Taxonómica por Hato',
    subtitulo: 'Contraste entre el censo poblacional de campo y animales con ficha biométrica individual',
    tecnicaBd: '4 Tablas: RESERVA, HATO, ANIMAL, ESPECIE | Joins + COUNT DISTINCT + cálculo de cobertura',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT h.id_hato,
             r.nombre AS area_protegida,
             NVL(h.zona, 'Zona s/n') AS zona_hato,
             NVL(h.cantidad_animales, 0) AS censo_estimado_campo,
             COUNT(a.id_animal) AS individuos_fichados,
             GREATEST(NVL(h.cantidad_animales, 0) - COUNT(a.id_animal), 0) AS pendientes_fichaje,
             ROUND((COUNT(a.id_animal) * 100.0) / NULLIF(NVL(h.cantidad_animales, 0), 0), 2) AS cobertura_fichaje_pct,
             COUNT(DISTINCT e.id_especie) AS especies_presentes,
             COUNT(DISTINCT e.familia) AS familias_taxonomicas
      FROM HATO h
      JOIN RESERVA r      ON r.id_reserva = h.id_reserva
      LEFT JOIN ANIMAL a  ON a.id_hato    = h.id_hato
      LEFT JOIN ESPECIE e ON e.id_especie = a.id_especie
      GROUP BY h.id_hato, r.nombre, h.zona, h.cantidad_animales
      ORDER BY cobertura_fichaje_pct DESC NULLS LAST, censo_estimado_campo DESC
    `,
    columnas: [
      { key: 'ID_HATO', label: 'Hato', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'AREA_PROTEGIDA', label: 'Área Protegida', align: 'left', weight: 2.3 },
      { key: 'ZONA_HATO', label: 'Zona / Sector', align: 'left', weight: 1.6 },
      { key: 'CENSO_ESTIMADO_CAMPO', label: 'Censo Campo', align: 'right', weight: 1.1, format: 'integer' },
      { key: 'INDIVIDUOS_FICHADOS', label: 'Fichados', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'PENDIENTES_FICHAJE', label: 'Brecha', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'COBERTURA_FICHAJE_PCT', label: '% Fichaje', align: 'right', weight: 1.1, format: 'percent' },
      { key: 'ESPECIES_PRESENTES', label: 'Especies', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'FAMILIAS_TAXONOMICAS', label: 'Familias', align: 'right', weight: 1.0, format: 'integer' }
    ]
  },
  {
    codigo: 'E08',
    categoria: 'especificos',
    categoriaLabel: 'Reporte Específico',
    titulo: 'Productividad Operativa y Participación en Ingresos por Especialista SERNANP',
    subtitulo: 'Ponderación porcentual (RATIO_TO_REPORT) del volumen turístico atendido por cada servidor',
    tecnicaBd: '5 Tablas: PERSONAL, ACTIVIDAD_PERSONAL, ACTIVIDAD, HORARIO_ACTIVIDAD, RESERVA_VISITA | RATIO_TO_REPORT',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      WITH base_personal AS (
        SELECT p.id_personal,
               p.nombre || ' ' || NVL(p.apellido, '') AS colaborador,
               NVL(p.cargo, 'Sin cargo') AS cargo,
               NVL(p.especialidad, 'General') AS especialidad,
               COUNT(DISTINCT ap.id_actividad) AS rutas_asignadas,
               NVL(SUM(DISTINCT a.duracion_min), 0) AS min_ruta_catalogo,
               COUNT(DISTINCT CASE WHEN rv.estado = 'CONFIRMADA' THEN rv.id_reserva_visita END) AS reservas_guiadas,
               NVL(SUM(CASE WHEN rv.estado = 'CONFIRMADA' THEN rv.num_personas ELSE 0 END), 0) AS turistas_guiados,
               NVL(SUM(CASE WHEN rv.estado = 'CONFIRMADA' THEN rv.monto_total ELSE 0 END), 0) AS ingresos_asociados
        FROM PERSONAL p
        LEFT JOIN ACTIVIDAD_PERSONAL ap ON ap.id_personal = p.id_personal
        LEFT JOIN ACTIVIDAD a           ON a.id_actividad = ap.id_actividad
        LEFT JOIN HORARIO_ACTIVIDAD h   ON h.id_actividad = a.id_actividad
        LEFT JOIN RESERVA_VISITA rv     ON rv.id_horario  = h.id_horario
        GROUP BY p.id_personal, p.nombre, p.apellido, p.cargo, p.especialidad
      )
      SELECT colaborador,
             cargo,
             especialidad,
             rutas_asignadas,
             reservas_guiadas,
             turistas_guiados,
             ingresos_asociados,
             ROUND(NVL(RATIO_TO_REPORT(ingresos_asociados) OVER () * 100, 0), 2) AS participacion_pct
      FROM base_personal
      ORDER BY ingresos_asociados DESC, rutas_asignadas DESC
    `,
    columnas: [
      { key: 'COLABORADOR', label: 'Personal SERNANP', align: 'left', weight: 2.1 },
      { key: 'CARGO', label: 'Cargo', align: 'left', weight: 1.5 },
      { key: 'ESPECIALIDAD', label: 'Especialidad', align: 'left', weight: 2.0 },
      { key: 'RUTAS_ASIGNADAS', label: 'Rutas', align: 'right', weight: 0.8, format: 'integer' },
      { key: 'RESERVAS_GUIADAS', label: 'Reservas', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'TURISTAS_GUIADOS', label: 'Visitantes', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'INGRESOS_ASOCIADOS', label: 'Ingresos Vinculados (S/)', align: 'right', weight: 1.5, format: 'currency' },
      { key: 'PARTICIPACION_PCT', label: '% Aporte', align: 'right', weight: 1.1, format: 'percent' }
    ]
  },
  {
    codigo: 'E09',
    categoria: 'especificos',
    categoriaLabel: 'Reporte Específico',
    titulo: 'Matriz de Preferencia de Actividades por Segmento Etario y Procedencia',
    subtitulo: 'Ranking de rutas preferidas cruzando turismo nacional vs. receptivo extranjero y grupos de edad',
    tecnicaBd: '4 Tablas: TURISTA, RESERVA_VISITA, HORARIO_ACTIVIDAD, ACTIVIDAD | RANK OVER PARTITION + CASE',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      WITH preferencias AS (
        SELECT CASE WHEN UPPER(NVL(t.nacionalidad, '')) LIKE 'PERU%' THEN 'Turismo Nacional'
                    ELSE 'Turismo Extranjero'
               END AS procedencia,
               CASE
                 WHEN NVL(t.edad, 30) < 30 THEN 'Jóvenes (<30)'
                 WHEN NVL(t.edad, 30) < 50 THEN 'Adultos (30-49)'
                 ELSE 'Senior (50+)'
               END AS segmento_etario,
               a.nombre AS actividad,
               COUNT(rv.id_reserva_visita) AS reservas,
               SUM(rv.num_personas) AS personas,
               SUM(rv.monto_total) AS facturacion,
               ROUND(AVG(rv.monto_total), 2) AS ticket_medio
        FROM TURISTA t
        JOIN RESERVA_VISITA rv   ON rv.id_turista  = t.id_turista
        JOIN HORARIO_ACTIVIDAD h ON h.id_horario   = rv.id_horario
        JOIN ACTIVIDAD a         ON a.id_actividad = h.id_actividad
        WHERE rv.estado = 'CONFIRMADA'
        GROUP BY CASE WHEN UPPER(NVL(t.nacionalidad, '')) LIKE 'PERU%' THEN 'Turismo Nacional'
                      ELSE 'Turismo Extranjero' END,
                 CASE WHEN NVL(t.edad, 30) < 30 THEN 'Jóvenes (<30)'
                      WHEN NVL(t.edad, 30) < 50 THEN 'Adultos (30-49)'
                      ELSE 'Senior (50+)' END,
                 a.nombre
      )
      SELECT procedencia,
             segmento_etario,
             RANK() OVER (PARTITION BY procedencia, segmento_etario ORDER BY facturacion DESC) AS orden_pref,
             actividad,
             reservas,
             personas,
             ticket_medio,
             facturacion
      FROM preferencias
      ORDER BY procedencia, segmento_etario, orden_pref
    `,
    columnas: [
      { key: 'PROCEDENCIA', label: 'Origen', align: 'left', weight: 1.5 },
      { key: 'SEGMENTO_ETARIO', label: 'Rango Etario', align: 'left', weight: 1.4 },
      { key: 'ORDEN_PREF', label: 'Pref.', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'ACTIVIDAD', label: 'Actividad Elegida', align: 'left', weight: 2.2 },
      { key: 'RESERVAS', label: 'Reservas', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'PERSONAS', label: 'Personas', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'TICKET_MEDIO', label: 'Ticket Medio (S/)', align: 'right', weight: 1.3, format: 'currency' },
      { key: 'FACTURACION', label: 'Facturación (S/)', align: 'right', weight: 1.4, format: 'currency' }
    ]
  },
  {
    codigo: 'E10',
    categoria: 'especificos',
    categoriaLabel: 'Reporte Específico',
    titulo: 'Conciliación de Trazabilidad entre Reservas de Visita y Participación Efectiva',
    subtitulo: 'Verificación cruzada de estados entre RESERVA_VISITA y TURISTA_ACTIVIDAD y tiempos de atención',
    tecnicaBd: '5 Tablas: RESERVA_VISITA, TURISTA, HORARIO_ACTIVIDAD, ACTIVIDAD, TURISTA_ACTIVIDAD | Cruce de integridad',
    orientacion: 'landscape',
    tipoEjecucion: 'sql',
    sql: `
      SELECT rv.id_reserva_visita AS nro_reserva,
             TO_CHAR(rv.fecha_visita, 'DD/MM/YYYY') || ' ' || h.hora_inicio AS cita_programada,
             t.nombre || ' ' || NVL(t.apellido, '') AS turista,
             a.nombre AS actividad,
             rv.num_personas AS personas,
             rv.monto_total,
             rv.estado AS estado_reserva,
             UPPER(NVL(ta.estado, 'SIN REGISTRO')) AS estado_participacion,
             ROUND(
               EXTRACT(DAY FROM (COALESCE(rv.fecha_confirmacion, rv.fecha_cancelacion, SYSTIMESTAMP) - rv.fecha_creacion)) * 24 +
               EXTRACT(HOUR FROM (COALESCE(rv.fecha_confirmacion, rv.fecha_cancelacion, SYSTIMESTAMP) - rv.fecha_creacion)),
               1
             ) AS horas_gestion,
             CASE
               WHEN LOWER(rv.estado) = SUBSTR(LOWER(NVL(ta.estado, 'x')), 1, LENGTH(rv.estado))
                    OR (rv.estado = 'CONFIRMADA' AND LOWER(NVL(ta.estado, '')) = 'confirmado')
                    OR (rv.estado = 'CANCELADA'  AND LOWER(NVL(ta.estado, '')) = 'cancelado')
                    OR (rv.estado = 'PENDIENTE'  AND LOWER(NVL(ta.estado, '')) = 'pendiente')
                 THEN 'SINCRONIZADO'
               ELSE 'DESFASE DETECTADO'
             END AS consistencia
      FROM RESERVA_VISITA rv
      JOIN TURISTA t           ON t.id_turista  = rv.id_turista
      JOIN HORARIO_ACTIVIDAD h ON h.id_horario  = rv.id_horario
      JOIN ACTIVIDAD a         ON a.id_actividad = h.id_actividad
      LEFT JOIN TURISTA_ACTIVIDAD ta
             ON ta.id_turista = rv.id_turista
            AND ta.id_actividad = h.id_actividad
            AND ta.fecha_participacion = TO_DATE(TO_CHAR(rv.fecha_visita, 'YYYY-MM-DD') || ' ' || h.hora_inicio, 'YYYY-MM-DD HH24:MI')
      ORDER BY rv.fecha_visita DESC, rv.id_reserva_visita DESC
      FETCH FIRST 35 ROWS ONLY
    `,
    columnas: [
      { key: 'NRO_RESERVA', label: '# Res.', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'CITA_PROGRAMADA', label: 'Fecha y Turno', align: 'center', weight: 1.4 },
      { key: 'TURISTA', label: 'Turista Titular', align: 'left', weight: 1.9 },
      { key: 'ACTIVIDAD', label: 'Actividad', align: 'left', weight: 1.9 },
      { key: 'PERSONAS', label: 'Pers.', align: 'right', weight: 0.7, format: 'integer' },
      { key: 'MONTO_TOTAL', label: 'Monto (S/)', align: 'right', weight: 1.1, format: 'currency' },
      { key: 'ESTADO_RESERVA', label: 'Reserva', align: 'center', weight: 1.1, format: 'badge' },
      { key: 'ESTADO_PARTICIPACION', label: 'Asistencia', align: 'center', weight: 1.1 },
      { key: 'HORAS_GESTION', label: 'Hrs Gestión', align: 'right', weight: 1.0, format: 'decimal' },
      { key: 'CONSISTENCIA', label: 'Integridad', align: 'center', weight: 1.3, format: 'badge' }
    ]
  },

  // =========================================================================
  // 3. REPORTES COMPLEJOS (10) — Creados a partir de programas PL/SQL
  //    (Procedimientos almacenados, funciones y todos los controles vistos)
  // =========================================================================
  {
    codigo: 'C01',
    categoria: 'complejos',
    categoriaLabel: 'Reporte Complejo PL/SQL',
    titulo: 'Proyección Logística a 5 Años de Población de Vicuñas, Chaccu y Fibra',
    subtitulo: 'Simulación ecológica anual por hato mediante modelo logístico iterativo en PL/SQL',
    tecnicaBd: 'SP: sp_rep_complejo_01 + Función: fn_proyectar_poblacion_logistica | CURSOR explícito, %ROWTYPE, WHILE, IF/ELSIF, Excepción propia',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_complejo_01',
    parametros: [
      { nombre: 'anios', label: 'Horizonte (años)', tipo: 'number', min: 1, max: 15, defaultVal: 5 }
    ],
    columnas: [
      { key: 'HATO_ZONA', label: 'Unidad de Manejo (Hato)', align: 'left', weight: 2.0 },
      { key: 'RESERVA_NATURAL', label: 'Área Protegida', align: 'left', weight: 2.1 },
      { key: 'ANIO_PROYECTADO', label: 'Año', align: 'center', weight: 0.8 },
      { key: 'CENSO_ACTUAL', label: 'Base Actual', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'POBLACION_PROYECTADA', label: 'Pob. Proyectada', align: 'right', weight: 1.2, format: 'integer' },
      { key: 'APTOS_CHACCU', label: 'Aptos Esquila', align: 'right', weight: 1.1, format: 'integer' },
      { key: 'FIBRA_ESTIMADA_KG', label: 'Fibra (kg)', align: 'right', weight: 1.0, format: 'decimal' },
      { key: 'INGRESO_PROYECTADO_SOLES', label: 'Valor Fibra (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'DICTAMEN_MANEJO', label: 'Dictamen Técnico', align: 'center', weight: 1.8, format: 'badge' }
    ]
  },
  {
    codigo: 'C02',
    categoria: 'complejos',
    categoriaLabel: 'Reporte Complejo PL/SQL',
    titulo: 'Evaluación Integral de Desempeño e Incentivos del Personal SERNANP',
    subtitulo: 'Cálculo procedural de puntaje KPI 0-100, escala meritocrática y bono sugerido',
    tecnicaBd: 'SP: sp_rep_complejo_02 + Función: fn_indice_desempeno_personal | FOR cursor LOOP, CASE, ZERO_DIVIDE',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_complejo_02',
    columnas: [
      { key: 'COLABORADOR', label: 'Servidor Público', align: 'left', weight: 2.0 },
      { key: 'CARGO', label: 'Cargo', align: 'left', weight: 1.5 },
      { key: 'ESPECIALIDAD', label: 'Especialidad', align: 'left', weight: 1.9 },
      { key: 'ACTIVIDADES_ASIGNADAS', label: 'Rutas', align: 'right', weight: 0.8, format: 'integer' },
      { key: 'TURISTAS_ATENDIDOS', label: 'Visitantes', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'INGRESOS_VINCULADOS_SOLES', label: 'Recaudación (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'INDICE_KPI', label: 'Puntaje KPI', align: 'right', weight: 1.0, format: 'decimal' },
      { key: 'ESCALA_MERITO', label: 'Escala de Mérito', align: 'center', weight: 1.6, format: 'badge' },
      { key: 'INCENTIVO_SUGERIDO_SOLES', label: 'Incentivo (S/)', align: 'right', weight: 1.3, format: 'currency' }
    ]
  },
  {
    codigo: 'C03',
    categoria: 'complejos',
    categoriaLabel: 'Reporte Complejo PL/SQL',
    titulo: 'Auditoría Financiera Multi-Anual con Variación YoY y Semáforo Presupuestal',
    subtitulo: 'Recorrido anual por actividad evaluando crecimiento interanual y cumplimiento de metas',
    tecnicaBd: 'SP: sp_rep_complejo_03 + Función: fn_ocupacion_actividad | Cursor parametrizado, FOR numérico, IF/ELSIF',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_complejo_03',
    columnas: [
      { key: 'ACTIVIDAD', label: 'Actividad Ecoturística', align: 'left', weight: 2.2 },
      { key: 'ANIO_EJERCICIO', label: 'Ejercicio', align: 'center', weight: 0.9 },
      { key: 'RESERVAS_CONFIRMADAS', label: 'Reservas', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'VISITANTES_ATENDIDOS', label: 'Visitantes', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'INGRESOS_CONFIRMADOS_SOLES', label: 'Ingresos (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'VARIACION_INTERANUAL_PCT', label: 'Var. YoY %', align: 'right', weight: 1.2, format: 'percent' },
      { key: 'OCUPACION_EFECTIVA_PCT', label: '% Ocupación', align: 'right', weight: 1.2, format: 'percent' },
      { key: 'SEMAFORO_PRESUPUESTAL', label: 'Semáforo Meta', align: 'center', weight: 1.8, format: 'badge' }
    ]
  },
  {
    codigo: 'C04',
    categoria: 'complejos',
    categoriaLabel: 'Reporte Complejo PL/SQL',
    titulo: 'Segmentación RFM (Recencia, Frecuencia y Monto) y Fidelización de Turistas',
    subtitulo: 'Calificación algorítmica de visitantes en escala 1-5 y asignación de beneficios',
    tecnicaBd: 'SP: sp_rep_complejo_04 + Función: fn_categoria_turista | RECORD personalizado, %TYPE, LOOP/EXIT WHEN, CASE',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_complejo_04',
    columnas: [
      { key: 'TURISTA', label: 'Turista', align: 'left', weight: 1.9 },
      { key: 'NACIONALIDAD', label: 'Nacionalidad', align: 'left', weight: 1.3 },
      { key: 'VISITAS_CONFIRMADAS', label: 'Visitas', align: 'right', weight: 0.8, format: 'integer' },
      { key: 'GASTO_ACUMULADO_SOLES', label: 'Gasto Acum. (S/)', align: 'right', weight: 1.3, format: 'currency' },
      { key: 'CODIGO_RFM', label: 'RFM', align: 'center', weight: 0.8 },
      { key: 'PUNTAJE_RFM_15', label: 'Score /15', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'SEGMENTO_FIDELIDAD', label: 'Categoría', align: 'center', weight: 1.5, format: 'badge' },
      { key: 'DESCUENTO_SUGERIDO_PCT', label: 'Desc. %', align: 'right', weight: 0.9, format: 'percent' },
      { key: 'ESTRATEGIA_RECOMENDADA', label: 'Acción de Fidelización', align: 'left', weight: 2.4 }
    ]
  },
  {
    codigo: 'C05',
    categoria: 'complejos',
    categoriaLabel: 'Reporte Complejo PL/SQL',
    titulo: 'Índice Compuesto de Prioridad Biológica y Presupuesto Técnico por Especie',
    subtitulo: 'Ponderación UICN ajustada por proporción de hembras, dispersión espacial y censo',
    tecnicaBd: 'SP: sp_rep_complejo_05 + Funciones: fn_peso_conservacion, fn_etiqueta_uicn | FOR cursor, IF/ELSIF, Excepciones',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_complejo_05',
    columnas: [
      { key: 'ESPECIE', label: 'Especie', align: 'left', weight: 1.6 },
      { key: 'NOMBRE_CIENTIFICO', label: 'Nombre Científico', align: 'left', weight: 1.8 },
      { key: 'CLASE_TAXONOMICA', label: 'Clase', align: 'left', weight: 1.0 },
      { key: 'CATEGORIA_UICN', label: 'Estado UICN', align: 'left', weight: 1.6 },
      { key: 'INDIVIDUOS_FICHADOS', label: 'Fichados', align: 'right', weight: 0.8, format: 'integer' },
      { key: 'HEMBRAS_REGISTRADAS', label: 'Hembras', align: 'right', weight: 0.8, format: 'integer' },
      { key: 'INDICE_PRIORIDAD', label: 'Índice Prio.', align: 'right', weight: 1.0, format: 'decimal' },
      { key: 'PLAN_MANEJO_RECOMENDADO', label: 'Plan de Manejo', align: 'center', weight: 2.0, format: 'badge' },
      { key: 'PRESUPUESTO_ANUAL_SOLES', label: 'Presupuesto (S/)', align: 'right', weight: 1.4, format: 'currency' }
    ]
  },
  {
    codigo: 'C06',
    categoria: 'complejos',
    categoriaLabel: 'Reporte Complejo PL/SQL',
    titulo: 'Simulación de Tarifas Dinámicas y Reasignación Óptima de Cupos por Turno',
    subtitulo: 'Motor de reglas operativas para equilibrar demanda entre horarios 08:00, 11:00 y 14:00',
    tecnicaBd: 'SP: sp_rep_complejo_06 | Cursor explícito en FOR LOOP, reglas condicionales IF/ELSIF/ELSE, colección SQL',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_complejo_06',
    columnas: [
      { key: 'ACTIVIDAD', label: 'Actividad', align: 'left', weight: 2.2 },
      { key: 'TURNO', label: 'Turno', align: 'center', weight: 0.8 },
      { key: 'CUPO_ACTUAL', label: 'Cupo Actual', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'OCUPACION_MEDIA_PCT', label: '% Ocupación', align: 'right', weight: 1.1, format: 'percent' },
      { key: 'CUPO_OPTIMO_SUGERIDO', label: 'Cupo Sugerido', align: 'right', weight: 1.1, format: 'integer' },
      { key: 'TARIFA_ACTUAL_SOLES', label: 'Tarifa Actual (S/)', align: 'right', weight: 1.3, format: 'currency' },
      { key: 'TARIFA_SUGERIDA_SOLES', label: 'Tarifa Óptima (S/)', align: 'right', weight: 1.3, format: 'currency' },
      { key: 'RECOMENDACION_OPERATIVA', label: 'Recomendación PL/SQL', align: 'left', weight: 2.8 }
    ]
  },
  {
    codigo: 'C07',
    categoria: 'complejos',
    categoriaLabel: 'Reporte Complejo PL/SQL',
    titulo: 'Balance de Capacidad de Carga Ecológica e Impacto Antrópico por Sector',
    subtitulo: 'Cruce entre horas-hombre de exposición turística y sensibilidad biológica UICN del sector',
    tecnicaBd: 'SP: sp_rep_complejo_07 + Función: fn_peso_conservacion | OPEN/FETCH/CLOSE, LOOP/EXIT WHEN, IF/ELSIF',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_complejo_07',
    columnas: [
      { key: 'SECTOR_ZONA', label: 'Sector / Zona Operativa', align: 'left', weight: 2.0 },
      { key: 'VISITANTES_ACUMULADOS', label: 'Visitantes', align: 'right', weight: 1.1, format: 'integer' },
      { key: 'HORAS_HOMBRE_EXPOSICION', label: 'Horas-Hombre', align: 'right', weight: 1.2, format: 'decimal' },
      { key: 'FAUNA_ESTIMADA_SECTOR', label: 'Fauna Sector', align: 'right', weight: 1.2, format: 'integer' },
      { key: 'SENSIBILIDAD_BIOLOGICA_UICN', label: 'Sensibilidad UICN', align: 'right', weight: 1.3, format: 'decimal' },
      { key: 'INDICE_PRESION_ANTROPICA', label: 'Índice Presión', align: 'right', weight: 1.2, format: 'decimal' },
      { key: 'DICTAMEN_AMBIENTAL', label: 'Dictamen Ambiental', align: 'center', weight: 2.2, format: 'badge' }
    ]
  },
  {
    codigo: 'C08',
    categoria: 'complejos',
    categoriaLabel: 'Reporte Complejo PL/SQL',
    titulo: 'Flujo de Caja Mensual con Saldo Acumulado y Conciliación de Reservas',
    subtitulo: 'Liquidación mes a mes (enero a diciembre) con arrastre procedural de saldo anual',
    tecnicaBd: 'SP: sp_rep_complejo_08 | VARRAY(12), FOR 1..12 LOOP, saldo arrastrado procedural, IF/ELSIF',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_complejo_08',
    parametros: [
      { nombre: 'anio', label: 'Año de ejercicio', tipo: 'number', min: 2022, max: 2030, defaultVal: 2026 }
    ],
    columnas: [
      { key: 'ANIO', label: 'Año', align: 'center', weight: 0.8 },
      { key: 'MES', label: 'Mes Calendario', align: 'left', weight: 1.5 },
      { key: 'RECAUDADO_CONFIRMADO_SOLES', label: 'Confirmado (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'POR_COBRAR_PENDIENTE_SOLES', label: 'Pendiente (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'ANULADO_CANCELADO_SOLES', label: 'Cancelado (S/)', align: 'right', weight: 1.4, format: 'currency' },
      { key: 'SALDO_ACUMULADO_ANUAL_SOLES', label: 'Saldo Acum. (S/)', align: 'right', weight: 1.5, format: 'currency' },
      { key: 'TASA_CONVERSION_PCT', label: '% Conversión', align: 'right', weight: 1.2, format: 'percent' },
      { key: 'ESTADO_CONCILIACION', label: 'Estado Conciliación', align: 'center', weight: 1.8, format: 'badge' }
    ]
  },
  {
    codigo: 'C09',
    categoria: 'complejos',
    categoriaLabel: 'Reporte Complejo PL/SQL',
    titulo: 'Matriz de Cobertura de Especialistas, Ratio Visitantes/Guía y Brechas',
    subtitulo: 'Verificación de perfiles mínimos (guía y guardaparque) frente a demanda pico por ruta',
    tecnicaBd: 'SP: sp_rep_complejo_09 | Cursores anidados parametrizados, variables BOOLEAN, IF/ELSIF/ELSE',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_complejo_09',
    columnas: [
      { key: 'ACTIVIDAD', label: 'Actividad', align: 'left', weight: 2.1 },
      { key: 'TIPO_ACTIVIDAD', label: 'Tipo', align: 'left', weight: 1.3 },
      { key: 'SECTOR_OPERACION', label: 'Sector', align: 'left', weight: 1.3 },
      { key: 'PERSONAL_ACTUAL', label: 'Asignados', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'DOTACION_OPTIMA', label: 'Óptimo', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'BRECHA_PERSONAL', label: 'Brecha', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'PICO_VISITANTES_TURNO', label: 'Pico Grupo', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'RATIO_VISITANTES_PERSONAL', label: 'Ratio Vis/Per', align: 'right', weight: 1.1, format: 'decimal' },
      { key: 'DIAGNOSTICO_COBERTURA', label: 'Diagnóstico Operativo', align: 'center', weight: 2.2, format: 'badge' }
    ]
  },
  {
    codigo: 'C10',
    categoria: 'complejos',
    categoriaLabel: 'Reporte Complejo PL/SQL',
    titulo: 'Cuadro de Mando Integral (Scorecard Ejecutivo 360°) de Pampa Galeras',
    subtitulo: 'Evaluación consolidada de las 7 dimensiones estratégicas institucionales frente a metas',
    tecnicaBd: 'SP: sp_rep_complejo_10 + Subprocedimiento local + fn_indice_desempeno_personal | Modularidad PL/SQL',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_complejo_10',
    columnas: [
      { key: 'DIMENSION_ESTRATEGICA', label: 'Dimensión Estratégica', align: 'left', weight: 1.8 },
      { key: 'INDICADOR_CLAVE_KPI', label: 'Indicador Clave de Gestión (KPI)', align: 'left', weight: 2.8 },
      { key: 'UNIDAD_MEDIDA', label: 'Unidad', align: 'center', weight: 1.1 },
      { key: 'META_INSTITUCIONAL', label: 'Meta', align: 'right', weight: 1.1, format: 'decimal' },
      { key: 'RESULTADO_ACTUAL', label: 'Valor Real', align: 'right', weight: 1.2, format: 'decimal' },
      { key: 'PORCENTAJE_LOGRO', label: '% Cumplimiento', align: 'right', weight: 1.3, format: 'percent' },
      { key: 'CALIFICACION_EJECUTIVA', label: 'Calificación', align: 'center', weight: 1.7, format: 'badge' }
    ]
  },

  // =========================================================================
  // 4. REPORTES DE CONTROL (5) — Creados a partir de disparadores (triggers),
  //    tablas temporales globales (GTT), vistas de control, SP y funciones
  // =========================================================================
  {
    codigo: 'K01',
    categoria: 'control',
    categoriaLabel: 'Reporte de Control (Trigger)',
    titulo: 'Control de Movimientos y Trazabilidad en el Inventario de Fauna',
    subtitulo: 'Auditoría capturada en tiempo real ante altas, modificaciones o bajas sobre ANIMAL',
    tecnicaBd: 'Trigger: trg_ctrl_auditoria_animal -> Tabla Temporal: GTT_CTRL_ANIMAL -> Vista: VW_CTRL_AUDITORIA_ANIMAL -> SP: sp_rep_control_01 + Funciones',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_control_01',
    columnas: [
      { key: 'ID_AUDITORIA', label: '# Aud.', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'FECHA_EVENTO', label: 'Fecha y Hora', align: 'center', weight: 1.5 },
      { key: 'OPERACION', label: 'DML', align: 'center', weight: 0.9, format: 'badge' },
      { key: 'ID_ANIMAL', label: 'ID Animal', align: 'center', weight: 0.8 },
      { key: 'ESPECIE', label: 'Especie Afectada', align: 'left', weight: 1.7 },
      { key: 'UICN', label: 'UICN', align: 'center', weight: 0.7, format: 'badge' },
      { key: 'ZONA_HATO', label: 'Hato', align: 'left', weight: 1.4 },
      { key: 'DETALLE_CAMBIO', label: 'Detalle Registrado por Disparador', align: 'left', weight: 2.6 },
      { key: 'USUARIO_BD', label: 'Usuario BD', align: 'center', weight: 1.1 },
      { key: 'NIVEL_RIESGO', label: 'Riesgo', align: 'center', weight: 1.1, format: 'badge' }
    ]
  },
  {
    codigo: 'K02',
    categoria: 'control',
    categoriaLabel: 'Reporte de Control (Trigger)',
    titulo: 'Bitácora de Control de Estados e Impacto Financiero en Reservas',
    subtitulo: 'Trazabilidad automática de cada creación, confirmación o anulación en RESERVA_VISITA',
    tecnicaBd: 'Trigger: trg_ctrl_bitacora_reserva -> Tabla Temporal: GTT_CTRL_RESERVA -> Vista: VW_CTRL_BITACORA_RESERVA -> SP: sp_rep_control_02 + Funciones',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_control_02',
    columnas: [
      { key: 'ID_BITACORA', label: '# Bit.', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'FECHA_EVENTO', label: 'Fecha Evento', align: 'center', weight: 1.5 },
      { key: 'ACCION_DML', label: 'DML', align: 'center', weight: 0.8, format: 'badge' },
      { key: 'NRO_RESERVA', label: '# Res.', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'TURISTA', label: 'Turista', align: 'left', weight: 1.7 },
      { key: 'CATEGORIA_TURISTA', label: 'Segmento', align: 'left', weight: 1.3 },
      { key: 'ACTIVIDAD_TURNO', label: 'Actividad / Turno', align: 'left', weight: 2.0 },
      { key: 'TRANSICION_ESTADO', label: 'Transición', align: 'center', weight: 1.5 },
      { key: 'IMPACTO_NETO_SOLES', label: 'Impacto (S/)', align: 'right', weight: 1.2, format: 'currency' },
      { key: 'NIVEL_RIESGO', label: 'Severidad', align: 'center', weight: 1.1, format: 'badge' }
    ]
  },
  {
    codigo: 'K03',
    categoria: 'control',
    categoriaLabel: 'Reporte de Control (Trigger)',
    titulo: 'Fiscalización de Modificaciones de Tarifas y Cupos Operativos',
    subtitulo: 'Control interno ante ajustes de precios, duración o aforo en ACTIVIDAD y HORARIO_ACTIVIDAD',
    tecnicaBd: 'Triggers: trg_ctrl_tarifa_actividad, trg_ctrl_cupo_horario -> GTT_CTRL_TARIFA_CUPO -> VW_CTRL_TARIFA_CUPO -> SP: sp_rep_control_03 + fn_nivel_riesgo_control',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_control_03',
    columnas: [
      { key: 'ID_CONTROL', label: '# Ctrl', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'FECHA_EVENTO', label: 'Fecha Evento', align: 'center', weight: 1.5 },
      { key: 'ENTIDAD_ORIGEN', label: 'Tabla', align: 'center', weight: 1.0 },
      { key: 'NOMBRE_REFERENCIA', label: 'Elemento Modificado', align: 'left', weight: 2.1 },
      { key: 'OPERACION', label: 'DML', align: 'center', weight: 0.8, format: 'badge' },
      { key: 'CAMPO_MODIFICADO', label: 'Campo', align: 'center', weight: 1.2 },
      { key: 'VALOR_ANTERIOR', label: 'Anterior', align: 'right', weight: 0.9, format: 'decimal' },
      { key: 'VALOR_NUEVO', label: 'Nuevo', align: 'right', weight: 0.9, format: 'decimal' },
      { key: 'PCT_VARIACION', label: '% Var.', align: 'right', weight: 1.0, format: 'percent' },
      { key: 'NIVEL_RIESGO', label: 'Riesgo', align: 'center', weight: 1.0, format: 'badge' },
      { key: 'DICTAMEN_CONTROL', label: 'Dictamen de Fiscalización', align: 'left', weight: 2.2 }
    ]
  },
  {
    codigo: 'K04',
    categoria: 'control',
    categoriaLabel: 'Reporte de Control (Trigger)',
    titulo: 'Control Automático de Variación Poblacional y Censo en Hatos',
    subtitulo: 'Detección temprana de caídas abruptas, migraciones o altas censales sobre la tabla HATO',
    tecnicaBd: 'Trigger: trg_ctrl_censo_hato -> Tabla Temporal: GTT_CTRL_CENSO_HATO -> Vista: VW_CTRL_CENSO_HATO -> SP: sp_rep_control_04 + fn_nivel_riesgo_control',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_control_04',
    columnas: [
      { key: 'ID_CONTROL_HATO', label: '# Ctrl', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'FECHA_EVENTO', label: 'Fecha Control', align: 'center', weight: 1.5 },
      { key: 'RESERVA', label: 'Área Protegida', align: 'left', weight: 2.0 },
      { key: 'ZONA_HATO', label: 'Zona de Hato', align: 'left', weight: 1.5 },
      { key: 'CENSO_ANTERIOR', label: 'Censo Ant.', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'CENSO_NUEVO', label: 'Censo Nuevo', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'VARIACION', label: 'Diferencia', align: 'right', weight: 1.0, format: 'integer' },
      { key: 'INDIVIDUOS_FICHADOS', label: 'Fichados', align: 'right', weight: 0.9, format: 'integer' },
      { key: 'ALERTA_GENERADA', label: 'Alerta Emitida por Trigger', align: 'left', weight: 2.1 },
      { key: 'NIVEL_RIESGO', label: 'Riesgo', align: 'center', weight: 1.1, format: 'badge' }
    ]
  },
  {
    codigo: 'K05',
    categoria: 'control',
    categoriaLabel: 'Reporte de Control (Trigger)',
    titulo: 'Auditoría de Integridad en Catálogo UICN y Asignaciones de Personal',
    subtitulo: 'Vigilancia de cambios de estatus de amenaza en ESPECIE y movimientos en ACTIVIDAD_PERSONAL',
    tecnicaBd: 'Triggers: trg_ctrl_especie_uicn, trg_ctrl_asignacion_personal -> GTT_CTRL_SEGURIDAD -> VW_CTRL_SEGURIDAD_CATALOGO -> SP: sp_rep_control_05 + Funciones',
    orientacion: 'landscape',
    tipoEjecucion: 'plsql',
    procedimiento: 'sp_rep_control_05',
    columnas: [
      { key: 'ID_EVENTO_SEG', label: '# Ev.', align: 'center', weight: 0.7, format: 'integer' },
      { key: 'FECHA_EVENTO', label: 'Fecha Evento', align: 'center', weight: 1.5 },
      { key: 'TABLA_AFECTADA', label: 'Tabla Auditada', align: 'center', weight: 1.4 },
      { key: 'OPERACION', label: 'DML', align: 'center', weight: 0.8, format: 'badge' },
      { key: 'REGISTRO_CLAVE', label: 'Clave Afectada', align: 'left', weight: 1.6 },
      { key: 'VALOR_PREVIO', label: 'Valor Previo', align: 'center', weight: 1.2 },
      { key: 'VALOR_ACTUAL', label: 'Valor Nuevo', align: 'center', weight: 1.2 },
      { key: 'DESCRIPCION_CAMBIO', label: 'Detalle de Integridad', align: 'left', weight: 2.4 },
      { key: 'USUARIO_BD', label: 'Usuario BD', align: 'center', weight: 1.1 },
      { key: 'NIVEL_RIESGO', label: 'Riesgo', align: 'center', weight: 1.1, format: 'badge' }
    ]
  }
];

function obtenerReporte(codigo) {
  if (!codigo) return null;
  const norm = String(codigo).trim().toUpperCase();
  return REPORTES.find(r => r.codigo === norm) || null;
}

function resolverTituloReporte(reporte, parametrosUsados = {}) {
  if (!reporte) return '';
  if (reporte.codigo === 'C01') {
    const n = Number(parametrosUsados.anios) || 5;
    const unidad = n === 1 ? 'Año' : 'Años';
    return `Proyección Logística a ${n} ${unidad} de Población de Vicuñas, Chaccu y Fibra`;
  }
  if (reporte.codigo === 'C08') {
    const anio = Number(parametrosUsados.anio) || new Date().getFullYear();
    return `Flujo de Caja Mensual (${anio}) con Saldo Acumulado y Conciliación de Reservas`;
  }
  return reporte.titulo;
}

module.exports = { REPORTES, obtenerReporte, resolverTituloReporte };
