/**
 * deploy_plsql_adb.js
 * Despliega en Oracle Autonomous Database (sin borrar datos existentes):
 *   1. Privilegios PL/SQL (CREATE PROCEDURE, CREATE TRIGGER, CREATE TYPE)
 *   2. plsql_reportes_control.sql (tablas de control, GTT, vistas, tipos,
 *      7 triggers, 7 funciones y 15 procedimientos almacenados)
 *   3. datos_historicos_reportes.sql (categorías UICN, datos históricos 2022-2026)
 *   4. Verificación de objetos válidos y sin errores en USER_ERRORS
 *
 * Uso: cd backend && node deploy_plsql_adb.js
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const oracledb = require('oracledb');

process.env.TNS_ADMIN = process.env.TNS_ADMIN || path.join(__dirname, 'wallet');
const { initOracle } = require('./src/init');
initOracle();

const ADMIN_USER = process.env.ORACLE_ADMIN_USER || 'ADMIN';
const ADMIN_PASS = process.env.ORACLE_ADMIN_PASSWORD;
const APP_USER   = process.env.ORACLE_USER || 'admin_rnpg';
const APP_PASS   = process.env.ORACLE_PASSWORD;
const CONNECT    = process.env.ORACLE_CONNECT_STRING;
const OBJ        = { outFormat: oracledb.OUT_FORMAT_OBJECT };

function limpiarComentarios(s) {
  return s
    .replace(/--[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Analizador híbrido SQL + PL/SQL:
 * - Si un bloque es PL/SQL o TYPE (CREATE [OR REPLACE] PROCEDURE|FUNCTION|TRIGGER|PACKAGE|TYPE,
 *   o bloque anónimo DECLARE / BEGIN), lee hasta una línea que contenga únicamente '/'.
 * - Si es sentencia SQL estándar, lee hasta ';'.
 */
function parsearScriptMixto(texto) {
  const lineas = texto.replace(/\r\n/g, '\n').split('\n');
  const sentencias = [];
  let buffer = [];
  let modoBloque = false;

  const inicioBloqueRe = /^(CREATE\s+(OR\s+REPLACE\s+)?(NONEDITIONABLE\s+|EDITIONABLE\s+)?(PROCEDURE|FUNCTION|TRIGGER|PACKAGE|TYPE)\b|DECLARE\b|BEGIN\b)/i;

  for (let idx = 0; idx < lineas.length; idx++) {
    const linea = lineas[idx];
    const trim = linea.trim();

    if (!modoBloque) {
      const acumLimpio = limpiarComentarios([...buffer, linea].join('\n'));
      if (acumLimpio && inicioBloqueRe.test(acumLimpio)) {
        modoBloque = true;
      }
    }

    if (modoBloque) {
      if (trim === '/') {
        const raw = buffer.join('\n').trim();
        const limpio = limpiarComentarios(raw);
        if (limpio) {
          const esType = /^CREATE\s+(OR\s+REPLACE\s+)?TYPE\b/i.test(limpio) && !/\bBODY\b/i.test(limpio);
          sentencias.push({
            sql: esType ? raw.replace(/;\s*$/, '') : raw,
            esPlsql: !esType,
            etiqueta: limpio.slice(0, 70)
          });
        }
        buffer = [];
        modoBloque = false;
      } else {
        buffer.push(linea);
      }
      continue;
    }

    // Modo SQL estándar: acumular caracteres respetando cadenas y comentarios
    buffer.push(linea);
    const bloqueActual = buffer.join('\n');
    const partes = dividirSqlSimple(bloqueActual);
    if (partes.completas.length > 0) {
      for (const s of partes.completas) {
        const limpio = limpiarComentarios(s);
        if (limpio) {
          sentencias.push({
            sql: s.trim(),
            esPlsql: false,
            etiqueta: limpio.slice(0, 70)
          });
        }
      }
      buffer = partes.resto.trim() ? [partes.resto] : [];
    }
  }

  const finalRaw = buffer.join('\n').trim();
  const finalLimpio = limpiarComentarios(finalRaw);
  if (finalLimpio && finalLimpio !== '/') {
    sentencias.push({
      sql: finalRaw.replace(/;\s*$/, ''),
      esPlsql: false,
      etiqueta: finalLimpio.slice(0, 70)
    });
  }

  return sentencias;
}

function dividirSqlSimple(sql) {
  const completas = [];
  let buf = '';
  let i = 0;
  const n = sql.length;
  while (i < n) {
    const dos = sql.substr(i, 2);
    if (dos === '--') {
      let fin = sql.indexOf('\n', i);
      if (fin === -1) fin = n;
      buf += sql.slice(i, fin);
      i = fin;
      continue;
    }
    if (dos === '/*') {
      let fin = sql.indexOf('*/', i + 2);
      fin = fin === -1 ? n : fin + 2;
      buf += sql.slice(i, fin);
      i = fin;
      continue;
    }
    const ch = sql[i];
    if (ch === "'" || ch === '"') {
      let j = i + 1;
      while (j < n) {
        if (sql[j] === ch) {
          if (sql[j + 1] === ch) { j += 2; continue; }
          j++;
          break;
        }
        j++;
      }
      buf += sql.slice(i, j);
      i = j;
      continue;
    }
    if (ch === ';') {
      completas.push(buf);
      buf = '';
      i++;
      continue;
    }
    buf += ch;
    i++;
  }
  return { completas, resto: buf };
}

async function ejecutarSentencia(conn, item) {
  try {
    await conn.execute(item.sql);
    return true;
  } catch (err) {
    const tolerados = [
      /ORA-01430/i, // column being added already exists
      /ORA-00955/i, // name is already used by an existing object
      /ORA-02260/i, // table can have only one primary key
      /ORA-02261/i,
      /ORA-01917/i  // user or role does not exist (si usuario secundario no fue creado)
    ];
    if (tolerados.some(re => re.test(err.message))) {
      console.log(`   ~ omitido (ya existe): ${item.etiqueta}`);
      return true;
    }
    console.error(`   ✗ ERROR en [${item.etiqueta}]:\n     ${err.message}`);
    return false;
  }
}

async function main() {
  console.log('=== Despliegue de PL/SQL, Disparadores y Datos de Reportes (ADB) ===');

  if (ADMIN_PASS) {
    try {
      const cAdmin = await oracledb.getConnection({
        user: ADMIN_USER,
        password: ADMIN_PASS,
        connectString: CONNECT
      });
      await cAdmin.execute(`GRANT CREATE PROCEDURE, CREATE TRIGGER, CREATE TYPE TO ${APP_USER}`);
      console.log(`[1/4] Privilegios PL/SQL verificados para ${APP_USER}`);
      await cAdmin.close();
    } catch (e) {
      console.warn(`[1/4] Aviso conectando como ADMIN (se continúa con ${APP_USER}): ${e.message.split('\n')[0]}`);
    }
  }

  const conn = await oracledb.getConnection({
    user: APP_USER,
    password: APP_PASS,
    connectString: CONNECT
  });

  const plsqlPath = path.join(__dirname, '..', 'plsql_reportes_control.sql');
  const datosPath = path.join(__dirname, '..', 'datos_historicos_reportes.sql');

  console.log('[2/4] Ejecutando plsql_reportes_control.sql...');
  const itemsPlsql = parsearScriptMixto(fs.readFileSync(plsqlPath, 'utf8'));
  let ok1 = 0, fail1 = 0;
  for (const it of itemsPlsql) {
    if (await ejecutarSentencia(conn, it)) ok1++; else fail1++;
  }
  console.log(`   ✓ Objetos PL/SQL y control: ${ok1} OK, ${fail1} con error`);

  console.log('[3/4] Ejecutando datos_historicos_reportes.sql...');
  const itemsDatos = parsearScriptMixto(fs.readFileSync(datosPath, 'utf8'));
  let ok2 = 0, fail2 = 0;
  for (const it of itemsDatos) {
    if (await ejecutarSentencia(conn, it)) ok2++; else fail2++;
  }
  await conn.commit();
  console.log(`   ✓ Datos históricos y disparos de triggers: ${ok2} OK, ${fail2} con error`);

  // Otorgar permisos de lectura/ejecución a reportes_rnpg y app_rnpg si existen
  const grantsExtra = [
    'GRANT SELECT ON CTRL_BITACORA_RESERVA TO reportes_rnpg, app_rnpg',
    'GRANT SELECT ON CTRL_CAMBIO_TARIFA_CUPO TO reportes_rnpg, app_rnpg',
    'GRANT SELECT ON CTRL_CENSO_HATO TO reportes_rnpg, app_rnpg',
    'GRANT SELECT ON CTRL_SEGURIDAD_CATALOGO TO reportes_rnpg, app_rnpg',
    'GRANT SELECT ON VW_CTRL_AUDITORIA_ANIMAL TO reportes_rnpg, app_rnpg',
    'GRANT SELECT ON VW_CTRL_BITACORA_RESERVA TO reportes_rnpg, app_rnpg',
    'GRANT SELECT ON VW_CTRL_TARIFA_CUPO TO reportes_rnpg, app_rnpg',
    'GRANT SELECT ON VW_CTRL_CENSO_HATO TO reportes_rnpg, app_rnpg',
    'GRANT SELECT ON VW_CTRL_SEGURIDAD_CATALOGO TO reportes_rnpg, app_rnpg'
  ];
  for (let i = 1; i <= 10; i++) {
    const num = String(i).padStart(2, '0');
    grantsExtra.push(`GRANT EXECUTE ON sp_rep_complejo_${num} TO reportes_rnpg, app_rnpg`);
  }
  for (let i = 1; i <= 5; i++) {
    const num = String(i).padStart(2, '0');
    grantsExtra.push(`GRANT EXECUTE ON sp_rep_control_${num} TO reportes_rnpg, app_rnpg`);
  }
  for (const g of grantsExtra) {
    await ejecutarSentencia(conn, { sql: g, esPlsql: false, etiqueta: g });
  }

  console.log('[4/4] Verificando compilación en USER_ERRORS y USER_OBJECTS...');
  const errs = await conn.execute(
    `SELECT name, type, line, position, text FROM user_errors ORDER BY name, sequence`,
    [], OBJ
  );
  if (errs.rows.length > 0) {
    console.error('✗ Se encontraron errores de compilación PL/SQL:');
    console.table(errs.rows);
    process.exitCode = 1;
  } else {
    console.log('   ✓ 0 errores en USER_ERRORS (todos los programas PL/SQL y triggers válidos)');
  }

  const resumen = await conn.execute(
    `SELECT object_type,
            COUNT(*) AS total,
            SUM(CASE WHEN status = 'VALID' THEN 1 ELSE 0 END) AS validos,
            SUM(CASE WHEN status <> 'VALID' THEN 1 ELSE 0 END) AS invalidos
     FROM user_objects
     GROUP BY object_type
     ORDER BY object_type`,
    [], OBJ
  );
  console.table(resumen.rows);

  const conteosCtrl = await conn.execute(
    `SELECT 'RESERVA_VISITA' AS tabla, COUNT(*) AS filas FROM RESERVA_VISITA UNION ALL
     SELECT 'AUDITORIA_ANIMAL',        COUNT(*) FROM AUDITORIA_ANIMAL        UNION ALL
     SELECT 'CTRL_BITACORA_RESERVA',   COUNT(*) FROM CTRL_BITACORA_RESERVA   UNION ALL
     SELECT 'CTRL_CAMBIO_TARIFA_CUPO', COUNT(*) FROM CTRL_CAMBIO_TARIFA_CUPO UNION ALL
     SELECT 'CTRL_CENSO_HATO',         COUNT(*) FROM CTRL_CENSO_HATO         UNION ALL
     SELECT 'CTRL_SEGURIDAD_CATALOGO', COUNT(*) FROM CTRL_SEGURIDAD_CATALOGO`,
    [], OBJ
  );
  console.table(conteosCtrl.rows);

  await conn.close();
}

if (require.main === module) {
  main().catch(err => {
    console.error('Error fatal:', err);
    process.exit(1);
  });
}

module.exports = { desplegarPlsqlYDatos: main };
