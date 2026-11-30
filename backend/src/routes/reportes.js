/**
 * routes/reportes.js
 * Endpoints del Módulo de Reportes PDF:
 *   GET /api/reportes              -> catálogo agrupado (10 básicos, 10 específicos, 10 complejos, 5 control)
 *   GET /api/reportes/:codigo/datos -> datos JSON + resumen ejecutivo del reporte
 *   GET /api/reportes/:codigo/pdf   -> PDF incrustable (inline) o descargable (?download=1)
 */
const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../db');
const { REPORTES, obtenerReporte, resolverTituloReporte } = require('../reportes/catalogoReportes');
const { generarBufferPdf } = require('../reportes/pdfGenerator');

const OBJ = { outFormat: oracledb.OUT_FORMAT_OBJECT, autoCommit: false };

function fechaHoraPeru() {
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(new Date());
}

function nombreArchivoPdf(reporte) {
  const limpio = reporte.titulo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 55);
  return `RNPG_${reporte.codigo}_${limpio}.pdf`;
}

async function ejecutarReporte(reporte, queryParams = {}) {
  let conn;
  try {
    conn = await getConnection();
    const parametrosUsados = {};

    if (reporte.tipoEjecucion === 'sql') {
      const res = await conn.execute(reporte.sql, [], OBJ);
      const filas = res.rows || [];
      const resumenEjecutivo = `Consulta ejecutada satisfactoriamente sobre Oracle Database — Total de registros: ${filas.length}.`;
      return { filas, resumenEjecutivo, parametrosUsados };
    }

    // Ejecución de programa PL/SQL (Procedimiento Almacenado + Funciones + Cursores / GTT)
    const proc = reporte.procedimiento;
    if (!proc || !/^[a-zA-Z0-9_]+$/.test(proc)) {
      throw new Error('Nombre de procedimiento PL/SQL no válido');
    }

    const binds = {
      p_cursor: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR },
      p_resumen: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 1500 }
    };

    let plsqlCall;
    if (proc === 'sp_rep_complejo_01') {
      let anios = parseInt(queryParams.anios, 10);
      if (Number.isNaN(anios) || anios < 1 || anios > 15) anios = 5;
      binds.p_anios = anios;
      parametrosUsados.anios = anios;
      plsqlCall = `BEGIN ${proc}(:p_anios, :p_cursor, :p_resumen); END;`;
    } else if (proc === 'sp_rep_complejo_08') {
      let anio = parseInt(queryParams.anio, 10);
      if (Number.isNaN(anio) || anio < 2000 || anio > 2100) anio = new Date().getFullYear();
      binds.p_anio = anio;
      parametrosUsados.anio = anio;
      plsqlCall = `BEGIN ${proc}(:p_anio, :p_cursor, :p_resumen); END;`;
    } else {
      plsqlCall = `BEGIN ${proc}(:p_cursor, :p_resumen); END;`;
    }

    const result = await conn.execute(plsqlCall, binds, OBJ);
    const resultSet = result.outBinds.p_cursor;
    let filas = [];
    if (resultSet) {
      filas = await resultSet.getRows(1000);
      await resultSet.close();
    }
    const resumenEjecutivo = result.outBinds.p_resumen || `Programa PL/SQL ${proc} ejecutado (${filas.length} filas).`;

    // Commit cierra la transacción y limpia automáticamente las tablas temporales (ON COMMIT DELETE ROWS)
    await conn.commit();
    return { filas, resumenEjecutivo, parametrosUsados };
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) {}
    }
    throw err;
  } finally {
    if (conn) {
      try { await conn.close(); } catch (_) {}
    }
  }
}

// GET /api/reportes -> listado completo y conteo por categoría
router.get('/', (req, res) => {
  const resumenCategorias = {
    basicos: REPORTES.filter(r => r.categoria === 'basicos').length,
    especificos: REPORTES.filter(r => r.categoria === 'especificos').length,
    complejos: REPORTES.filter(r => r.categoria === 'complejos').length,
    control: REPORTES.filter(r => r.categoria === 'control').length,
    total: REPORTES.length
  };

  const items = REPORTES.map(r => ({
    codigo: r.codigo,
    categoria: r.categoria,
    categoriaLabel: r.categoriaLabel,
    titulo: r.titulo,
    subtitulo: r.subtitulo,
    tecnicaBd: r.tecnicaBd,
    tipoEjecucion: r.tipoEjecucion,
    procedimiento: r.procedimiento || null,
    parametros: r.parametros || [],
    columnas: r.columnas
  }));

  res.json({ ok: true, resumenCategorias, rows: items });
});

// GET /api/reportes/:codigo/datos -> vista rápida en JSON (metadatos + filas + diagnóstico PL/SQL)
router.get('/:codigo/datos', async (req, res) => {
  const reporte = obtenerReporte(req.params.codigo);
  if (!reporte) {
    return res.status(404).json({ error: 'Código de reporte no encontrado' });
  }
  try {
    const { filas, resumenEjecutivo, parametrosUsados } = await ejecutarReporte(reporte, req.query);
    const tituloFinal = resolverTituloReporte(reporte, parametrosUsados);
    res.json({
      ok: true,
      codigo: reporte.codigo,
      titulo: tituloFinal,
      subtitulo: reporte.subtitulo,
      categoria: reporte.categoria,
      categoriaLabel: reporte.categoriaLabel,
      tecnicaBd: reporte.tecnicaBd,
      resumenEjecutivo,
      parametrosUsados,
      fechaGeneracion: fechaHoraPeru(),
      totalFilas: filas.length,
      columnas: reporte.columnas,
      rows: filas
    });
  } catch (err) {
    console.error(`Error ejecutando datos del reporte ${reporte.codigo}:`, err.message);
    res.status(500).json({
      error: `Error ejecutando el reporte ${reporte.codigo}`,
      details: err.message
    });
  }
});

// GET /api/reportes/:codigo/pdf -> documento PDF para incrustar en visor o descargar (?download=1)
router.get('/:codigo/pdf', async (req, res) => {
  const reporte = obtenerReporte(req.params.codigo);
  if (!reporte) {
    return res.status(404).json({ error: 'Código de reporte no encontrado' });
  }
  try {
    const { filas, resumenEjecutivo, parametrosUsados } = await ejecutarReporte(reporte, req.query);
    const fechaGeneracion = fechaHoraPeru();
    const reporteRender = {
      ...reporte,
      titulo: resolverTituloReporte(reporte, parametrosUsados)
    };
    const pdfBuffer = await generarBufferPdf({
      reporte: reporteRender,
      filas,
      resumenEjecutivo,
      fechaGeneracion,
      parametrosUsados
    });

    const filename = nombreArchivoPdf(reporteRender);
    const disposicion = req.query.download === '1' || req.query.download === 'true' ? 'attachment' : 'inline';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposicion}; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-store');
    res.send(pdfBuffer);
  } catch (err) {
    console.error(`Error generando PDF del reporte ${reporte.codigo}:`, err.message);
    res.status(500).json({
      error: `Error generando PDF del reporte ${reporte.codigo}`,
      details: err.message
    });
  }
});

module.exports = router;
