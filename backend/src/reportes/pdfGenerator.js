/**
 * pdfGenerator.js
 * Generador vectorial de reportes institucionales en PDF (PDFKit)
 * para la Reserva Nacional Pampa Galeras Bárbara D'Achille.
 */
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const PALETA_CATEGORIA = {
  basicos:     { primario: '#059669', oscuro: '#064e3b', suave: '#ecfdf5', etiqueta: 'REPORTE BÁSICO (1 TABLA + FUNCIONES)' },
  especificos: { primario: '#0284c7', oscuro: '#0c4a6e', suave: '#f0f9ff', etiqueta: 'REPORTE ESPECÍFICO (MULTITABLA + LÓGICA)' },
  complejos:   { primario: '#4f46e5', oscuro: '#312e81', suave: '#eef2ff', etiqueta: 'REPORTE COMPLEJO (PROGRAMA PL/SQL)' },
  control:     { primario: '#d97706', oscuro: '#78350f', suave: '#fffbeb', etiqueta: 'REPORTE DE CONTROL (TRIGGER + GTT + SP)' }
};

function limpiarTextoPdf(val) {
  if (val === null || val === undefined) return '—';
  return String(val)
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/✓/g, 'OK')
    .replace(/✗/g, 'X')
    .replace(/[^\x09\x0A\x0D\x20-\xFF—–•]/g, '');
}

function formatearCelda(valor, formato) {
  if (valor === null || valor === undefined || valor === '') return '—';
  const num = Number(valor);
  switch (formato) {
    case 'currency':
      return Number.isFinite(num)
        ? 'S/ ' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : limpiarTextoPdf(valor);
    case 'percent':
      return Number.isFinite(num)
        ? num.toFixed(2) + '%'
        : limpiarTextoPdf(valor);
    case 'integer':
      return Number.isFinite(num)
        ? Math.round(num).toLocaleString('en-US')
        : limpiarTextoPdf(valor);
    case 'decimal':
      return Number.isFinite(num)
        ? num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : limpiarTextoPdf(valor);
    default:
      return limpiarTextoPdf(valor);
  }
}

function colorBadgeTexto(texto) {
  const u = String(texto || '').toUpperCase();
  if (u.includes('CRÍTIC') || u.includes('ROJO') || u === 'CR' || u === 'EN' || u === 'DELETE' || u.includes('CANCELAD') || u.includes('ALERTA')) {
    return '#b91c1c';
  }
  if (u.includes('ALTO') || u.includes('ÁMBAR') || u === 'VU' || u === 'UPDATE' || u.includes('PENDIENTE') || u.includes('PRECAUCIÓN') || u.includes('BRECHA')) {
    return '#b45309';
  }
  if (u.includes('VERDE') || u.includes('ÓPTIMO') || u.includes('EXCELENCIA') || u === 'LC' || u === 'INSERT' || u.includes('CONFIRMAD') || u.includes('VIP') || u.includes('SINCRONIZADO')) {
    return '#047857';
  }
  return '#1e3a8a';
}

function localizarLogo() {
  const candidatos = [
    path.join(__dirname, '../../../frontend/dist/images/LOGO.jpeg'),
    path.join(__dirname, '../../../frontend/public/images/LOGO.jpeg')
  ];
  for (const ruta of candidatos) {
    if (fs.existsSync(ruta)) return ruta;
  }
  return null;
}

/**
 * Construye el documento PDF completo en memoria y devuelve un Buffer.
 */
function generarBufferPdf({ reporte, filas, resumenEjecutivo, fechaGeneracion, parametrosUsados }) {
  return new Promise((resolve, reject) => {
    try {
      const esHorizontal = reporte.orientacion !== 'portrait';
      const pageOpts = {
        size: 'A4',
        layout: esHorizontal ? 'landscape' : 'portrait',
        // Márgenes en 0 porque toda la maquetación y saltos de página se calculan manualmente;
        // evita que PDFKit inserte páginas en blanco automáticas al dibujar celdas o el pie de página.
        margins: { top: 0, bottom: 0, left: 0, right: 0 }
      };
      const doc = new PDFDocument({
        ...pageOpts,
        bufferPages: true,
        info: {
          Title: `${reporte.codigo} - ${reporte.titulo}`,
          Author: 'Sistema de Gestión — Reserva Nacional Pampa Galeras (SERNANP)',
          Subject: `${reporte.categoriaLabel}: ${reporte.subtitulo}`,
          Keywords: 'Oracle Database, PL/SQL, Triggers, Reportes PDF, Pampa Galeras'
        }
      });

      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const paleta = PALETA_CATEGORIA[reporte.categoria] || PALETA_CATEGORIA.basicos;
      const pageW = doc.page.width;
      const pageH = doc.page.height;
      const marginL = 34;
      const marginR = 34;
      const contentW = pageW - marginL - marginR;
      const bottomLimit = pageH - 46;
      const logoPath = localizarLogo();

      // ---------------- CABECERA PRINCIPAL (PÁGINA 1) ----------------
      doc.save();
      doc.roundedRect(marginL, 28, contentW, 68, 6).fill('#0f172a');
      doc.rect(marginL, 90, contentW, 6).fill(paleta.primario);
      doc.restore();

      let textStartX = marginL + 14;
      if (logoPath) {
        try {
          doc.image(logoPath, marginL + 12, 36, { width: 46, height: 46 });
          textStartX = marginL + 68;
        } catch (_) {
          // Si la imagen no se puede incrustar, se continúa con texto limpio
        }
      }

      doc.fillColor('#94a3b8').font('Helvetica-Bold').fontSize(8)
        .text('MINISTERIO DEL AMBIENTE  •  SERNANP PERÚ  •  ADMINISTRACIÓN DE BASE DE DATOS ORACLE', textStartX, 36, {
          width: contentW - 210,
          lineBreak: false
        });

      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(13.5)
        .text("RESERVA NACIONAL PAMPA GALERAS BÁRBARA D'ACHILLE", textStartX, 49, {
          width: contentW - 210,
          lineBreak: false
        });

      doc.fillColor('#cbd5e1').font('Helvetica').fontSize(8.5)
        .text('Módulo Oficial de Inteligencia Operativa, Auditoría y Reportes PDF', textStartX, 68, {
          width: contentW - 210,
          lineBreak: false
        });

      // Recuadro derecho de código y fecha
      const badgeX = marginL + contentW - 178;
      doc.roundedRect(badgeX, 35, 166, 48, 4).fill(paleta.oscuro);
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(11)
        .text(`CÓDIGO: ${reporte.codigo}`, badgeX + 10, 41, { width: 146, align: 'right', lineBreak: false });
      doc.fillColor('#e2e8f0').font('Helvetica').fontSize(7.5)
        .text(`Emitido: ${limpiarTextoPdf(fechaGeneracion)}`, badgeX + 10, 57, { width: 146, align: 'right', lineBreak: false });
      doc.fillColor('#cbd5e1').font('Helvetica').fontSize(7.5)
        .text('Esquema: ADMIN_RNPG (Oracle)', badgeX + 10, 69, { width: 146, align: 'right', lineBreak: false });

      // ---------------- FICHA TÉCNICA DEL REPORTE ----------------
      let cursorY = 106;

      doc.fillColor(paleta.primario).font('Helvetica-Bold').fontSize(8.5)
        .text(limpiarTextoPdf(paleta.etiqueta), marginL, cursorY);
      cursorY += 12;

      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(13)
        .text(limpiarTextoPdf(reporte.titulo), marginL, cursorY, { width: contentW });
      cursorY = doc.y + 2;

      doc.fillColor('#475569').font('Helvetica').fontSize(9)
        .text(limpiarTextoPdf(reporte.subtitulo), marginL, cursorY, { width: contentW });
      cursorY = doc.y + 7;

      // Caja gris/suave con arquitectura técnica y resumen ejecutivo
      const textoTecnico = `Arquitectura BD: ${limpiarTextoPdf(reporte.tecnicaBd)}`;
      const paramStr = parametrosUsados && Object.keys(parametrosUsados).length
        ? '  |  Parámetros: ' + Object.entries(parametrosUsados).map(([k, v]) => `${k}=${v}`).join(', ')
        : '';
      const textoResumen = limpiarTextoPdf(resumenEjecutivo || `Registros recuperados desde Oracle Database: ${filas.length}`) + paramStr;

      doc.font('Helvetica').fontSize(8);
      const hTec = doc.heightOfString(textoTecnico, { width: contentW - 20 });
      const hRes = doc.heightOfString(textoResumen, { width: contentW - 20 });
      const boxH = hTec + hRes + 16;

      doc.save();
      doc.roundedRect(marginL, cursorY, contentW, boxH, 4).fillAndStroke(paleta.suave, '#cbd5e1');
      doc.restore();

      doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(8)
        .text(textoTecnico, marginL + 10, cursorY + 6, { width: contentW - 20 });
      doc.fillColor(paleta.oscuro).font('Helvetica').fontSize(8)
        .text(textoResumen, marginL + 10, cursorY + 9 + hTec, { width: contentW - 20 });

      cursorY += boxH + 10;

      // ---------------- CÁLCULO DE COLUMNAS ----------------
      const columnas = reporte.columnas && reporte.columnas.length
        ? reporte.columnas
        : Object.keys(filas[0] || { ESTADO: 'Sin datos' }).map(k => ({ key: k, label: k, align: 'left', weight: 1 }));

      const pesoTotal = columnas.reduce((acc, c) => acc + (c.weight || 1), 0);
      const colDefs = columnas.map(c => ({
        ...c,
        width: ((c.weight || 1) / pesoTotal) * contentW
      }));

      function dibujarEncabezadoContinuacion() {
        doc.save();
        doc.rect(marginL, 26, contentW, 22).fill('#0f172a');
        doc.restore();
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8.5)
          .text(`${reporte.codigo} — ${limpiarTextoPdf(reporte.titulo)} (Continuación)`, marginL + 10, 33, {
            width: contentW - 140,
            lineBreak: false
          });
        doc.fillColor('#cbd5e1').font('Helvetica').fontSize(8)
          .text(limpiarTextoPdf(fechaGeneracion), marginL + contentW - 130, 33, {
            width: 120,
            align: 'right',
            lineBreak: false
          });
        return 56;
      }

      function dibujarCabeceraTabla(yTop) {
        const headerH = 22;
        doc.save();
        doc.rect(marginL, yTop, contentW, headerH).fill(paleta.oscuro);
        doc.restore();

        let x = marginL;
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(7.5);
        for (const col of colDefs) {
          doc.text(limpiarTextoPdf(col.label), x + 4, yTop + 6, {
            width: col.width - 8,
            align: col.align || 'left',
            lineBreak: false,
            ellipsis: true
          });
          x += col.width;
        }
        return yTop + headerH;
      }

      // ---------------- TABLA DE DATOS ----------------
      if (!filas || filas.length === 0) {
        doc.roundedRect(marginL, cursorY, contentW, 44, 4).stroke('#cbd5e1');
        doc.fillColor('#64748b').font('Helvetica-Oblique').fontSize(9.5)
          .text('No se encontraron registros para los criterios consultados en este momento.', marginL, cursorY + 16, {
            width: contentW,
            align: 'center'
          });
      } else {
        cursorY = dibujarCabeceraTabla(cursorY);

        for (let idx = 0; idx < filas.length; idx++) {
          const fila = filas[idx];
          const textos = colDefs.map(col => {
            const val = fila[col.key] !== undefined ? fila[col.key] : fila[col.key?.toLowerCase()];
            return formatearCelda(val, col.format);
          });

          // Medir altura máxima de la fila con la misma fuente exacta con que se dibuja cada columna
          let maxTextH = 10;
          for (let c = 0; c < colDefs.length; c++) {
            const col = colDefs[c];
            if (col.format === 'badge') {
              doc.font('Helvetica-Bold').fontSize(7.2);
            } else if (col.format === 'currency') {
              doc.font('Helvetica-Bold').fontSize(7.5);
            } else {
              doc.font('Helvetica').fontSize(7.5);
            }
            const h = doc.heightOfString(textos[c], {
              width: Math.max(col.width - 8, 16),
              align: col.align || 'left'
            });
            if (h > maxTextH) maxTextH = h;
          }
          const rowH = Math.min(Math.max(maxTextH + 8, 17), 70);

          if (cursorY + rowH > bottomLimit) {
            doc.addPage(pageOpts);
            cursorY = dibujarEncabezadoContinuacion();
            cursorY = dibujarCabeceraTabla(cursorY);
          }

          // Fondo cebreado y línea inferior sutil
          doc.save();
          doc.rect(marginL, cursorY, contentW, rowH).fill(idx % 2 === 0 ? '#ffffff' : '#f8fafc');
          doc.moveTo(marginL, cursorY + rowH).lineTo(marginL + contentW, cursorY + rowH).lineWidth(0.4).stroke('#e2e8f0');
          doc.restore();

          let x = marginL;
          for (let c = 0; c < colDefs.length; c++) {
            const col = colDefs[c];
            const txt = textos[c];

            if (col.format === 'badge') {
              doc.font('Helvetica-Bold').fontSize(7.2).fillColor(colorBadgeTexto(txt));
            } else if (col.format === 'currency') {
              doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#0f172a');
            } else {
              doc.font('Helvetica').fontSize(7.5).fillColor('#1e293b');
            }

            doc.text(txt, x + 4, cursorY + 4, {
              width: Math.max(col.width - 8, 16),
              height: rowH - 4,
              align: col.align || 'left',
              ellipsis: true
            });
            x += col.width;
          }

          cursorY += rowH;
        }

        // Borde final y barra de conteo
        if (cursorY + 20 <= bottomLimit) {
          doc.save();
          doc.rect(marginL, cursorY, contentW, 17).fill('#f1f5f9');
          doc.restore();
          doc.fillColor('#334155').font('Helvetica-Bold').fontSize(7.8)
            .text(`Total de filas listadas en el reporte: ${filas.length}`, marginL + 8, cursorY + 4, {
              width: contentW - 16,
              align: 'right',
              lineBreak: false
            });
        }
      }

      // ---------------- PIE DE PÁGINA EN TODAS LAS PÁGINAS ----------------
      const range = doc.bufferedPageRange();
      for (let i = 0; i < range.count; i++) {
        doc.switchToPage(range.start + i);
        doc.page.margins.bottom = 0;
        const footY = pageH - 26;
        doc.save();
        doc.moveTo(marginL, footY - 4).lineTo(marginL + contentW, footY - 4).lineWidth(0.5).stroke('#cbd5e1');
        doc.restore();

        doc.fillColor('#64748b').font('Helvetica').fontSize(7.5)
          .text(
            'Reserva Nacional Pampa Galeras Bárbara D\'Achille — Curso: Administración de Base de Datos (Oracle SQL & PL/SQL)',
            marginL,
            footY,
            { width: contentW - 120, height: 12, align: 'left', lineBreak: false }
          );

        doc.fillColor('#334155').font('Helvetica-Bold').fontSize(7.5)
          .text(
            `Página ${i + 1} de ${range.count}`,
            marginL + contentW - 110,
            footY,
            { width: 110, height: 12, align: 'right', lineBreak: false }
          );
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generarBufferPdf };
