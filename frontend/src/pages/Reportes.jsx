import React, { useEffect, useState, useMemo } from 'react'
import axios from 'axios'

const CATEGORIAS = [
  {
    id: 'basicos',
    titulo: 'Reportes Básicos',
    meta: '10 requeridos',
    detalle: '1 tabla + funciones SQL',
    icono: '📄',
    clase: 'cat-basicos'
  },
  {
    id: 'especificos',
    titulo: 'Reportes Específicos',
    meta: '10 requeridos',
    detalle: 'Multitabla + lógica específica',
    icono: '📊',
    clase: 'cat-especificos'
  },
  {
    id: 'complejos',
    titulo: 'Reportes Complejos',
    meta: '10 requeridos',
    detalle: 'PL/SQL: SP, Funciones y controles',
    icono: '⚙️',
    clase: 'cat-complejos'
  },
  {
    id: 'control',
    titulo: 'Reportes de Control',
    meta: '5 requeridos',
    detalle: 'Triggers + GTT + Vistas + SP',
    icono: '🛡️',
    clase: 'cat-control'
  }
]

function construirQuery(paramsObj, extra = {}) {
  const sp = new URLSearchParams()
  Object.entries({ ...paramsObj, ...extra }).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v))
    }
  })
  const qs = sp.toString()
  return qs ? `?${qs}` : ''
}

function tituloConParametros(rep, params = {}) {
  if (!rep) return ''
  if (rep.codigo === 'C01') {
    const n = Number(params.anios) || 5
    return `Proyección Logística a ${n} ${n === 1 ? 'Año' : 'Años'} de Población de Vicuñas, Chaccu y Fibra`
  }
  if (rep.codigo === 'C08') {
    const anio = Number(params.anio) || 2026
    return `Flujo de Caja Mensual (${anio}) con Saldo Acumulado y Conciliación de Reservas`
  }
  return rep.titulo
}

export default function Reportes() {
  const [catalogo, setCatalogo] = useState([])
  const [categoriaActiva, setCategoriaActiva] = useState('basicos')
  const [busqueda, setBusqueda] = useState('')
  const [seleccionado, setSeleccionado] = useState(null)
  const [paramValues, setParamValues] = useState({})
  const [paramAplicados, setParamAplicados] = useState({})
  const [refreshTick, setRefreshTick] = useState(1)
  const [pdfCargando, setPdfCargando] = useState(true)
  const [infoDatos, setInfoDatos] = useState(null)
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelado = false
    ;(async () => {
      try {
        const res = await axios.get('/api/reportes')
        if (cancelado) return
        const lista = res.data.rows || []
        setCatalogo(lista)
        const primero = lista.find(r => r.categoria === 'basicos') || lista[0] || null
        if (primero) {
          seleccionarReporte(primero)
        }
      } catch (err) {
        if (!cancelado) {
          setError('No se pudo cargar el catálogo de reportes: ' + (err?.response?.data?.error || err.message))
        }
      } finally {
        if (!cancelado) setCargandoCatalogo(false)
      }
    })()
    return () => { cancelado = true }
  }, [])

  function seleccionarReporte(rep) {
    setSeleccionado(rep)
    const defaults = {}
    ;(rep.parametros || []).forEach(p => {
      defaults[p.nombre] = p.defaultVal
    })
    setParamValues(defaults)
    setParamAplicados(defaults)
    setPdfCargando(true)
    setRefreshTick(t => t + 1)
  }

  function cambiarCategoria(catId) {
    setCategoriaActiva(catId)
    const primeroCat = catalogo.find(r => r.categoria === catId)
    if (primeroCat && (!seleccionado || seleccionado.categoria !== catId)) {
      seleccionarReporte(primeroCat)
    }
  }

  // Cargar metadatos ejecutivos (resumen PL/SQL y conteo de filas) en paralelo al visor PDF
  useEffect(() => {
    if (!seleccionado) return
    let cancelado = false
    setInfoDatos(null)
    ;(async () => {
      try {
        const qs = construirQuery(paramAplicados)
        const r = await axios.get(`/api/reportes/${seleccionado.codigo}/datos${qs}`)
        if (!cancelado) setInfoDatos(r.data)
      } catch (_) {
        // Si tarda o falla el resumen lateral, el visor PDF sigue operando de forma independiente
      }
    })()
    return () => { cancelado = true }
  }, [seleccionado, paramAplicados, refreshTick])

  const reportesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return catalogo.filter(r => {
      if (categoriaActiva !== 'todos' && r.categoria !== categoriaActiva) return false
      if (!q) return true
      return (
        r.codigo.toLowerCase().includes(q) ||
        r.titulo.toLowerCase().includes(q) ||
        r.subtitulo.toLowerCase().includes(q) ||
        r.tecnicaBd.toLowerCase().includes(q)
      )
    })
  }, [catalogo, categoriaActiva, busqueda])

  const conteoPorCat = useMemo(() => {
    const mapa = { basicos: 0, especificos: 0, complejos: 0, control: 0 }
    catalogo.forEach(r => {
      if (mapa[r.categoria] !== undefined) mapa[r.categoria]++
    })
    return mapa
  }, [catalogo])

  const pdfInlineUrl = seleccionado
    ? `/api/reportes/${seleccionado.codigo}/pdf${construirQuery(paramAplicados, { v: refreshTick })}#view=FitH`
    : ''

  const pdfDownloadUrl = seleccionado
    ? `/api/reportes/${seleccionado.codigo}/pdf${construirQuery(paramAplicados, { download: 1 })}`
    : ''

  const pdfNuevaPestanaUrl = seleccionado
    ? `/api/reportes/${seleccionado.codigo}/pdf${construirQuery(paramAplicados)}`
    : ''

  function aplicarParametros(e) {
    e.preventDefault()
    setParamAplicados({ ...paramValues })
    setPdfCargando(true)
    setRefreshTick(t => t + 1)
  }

  function regenerarPdf() {
    setPdfCargando(true)
    setRefreshTick(t => t + 1)
  }

  if (cargandoCatalogo) {
    return (
      <div className="page reportes-page">
        <p>Cargando módulo de reportes PDF...</p>
      </div>
    )
  }

  return (
    <div className="page reportes-page">
      <div className="page-header reportes-header">
        <h1>📑 Módulo Central de Reportes PDF</h1>
        <p className="muted">
          35 reportes oficiales generados en tiempo real desde Oracle Database con visor PDF incrustado y opción de descarga directa.
        </p>
      </div>

      {error && <div className="error">{error}</div>}

      {/* Tarjetas selectoras de las 4 categorías exigidas */}
      <div className="reportes-cat-grid" role="tablist" aria-label="Categorías de reportes">
        {CATEGORIAS.map(cat => {
          const activa = categoriaActiva === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activa}
              className={`reporte-cat-card ${cat.clase} ${activa ? 'activa' : ''}`}
              onClick={() => cambiarCategoria(cat.id)}
            >
              <div className="reporte-cat-top">
                <span className="reporte-cat-icon">{cat.icono}</span>
                <span className="reporte-cat-count">{conteoPorCat[cat.id] || 0}</span>
              </div>
              <div className="reporte-cat-title">{cat.titulo}</div>
              <div className="reporte-cat-sub">{cat.detalle}</div>
            </button>
          )
        })}
      </div>

      <div className="reportes-layout">
        {/* Panel lateral izquierdo: listado de reportes */}
        <aside className="reportes-sidebar">
          <div className="reportes-search-box">
            <input
              type="search"
              placeholder="🔍 Filtrar por código, título, PL/SQL, trigger..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
            />
            <div className="reportes-filter-bar">
              <span>Mostrando {reportesFiltrados.length} reporte(s)</span>
              {categoriaActiva !== 'todos' ? (
                <button type="button" className="link-btn" onClick={() => setCategoriaActiva('todos')}>
                  Ver los {catalogo.length}
                </button>
              ) : (
                <button type="button" className="link-btn" onClick={() => setCategoriaActiva('basicos')}>
                  Agrupar
                </button>
              )}
            </div>
          </div>

          <div className="reportes-lista">
            {reportesFiltrados.length === 0 ? (
              <div className="empty-state">
                <p>No hay reportes que coincidan con la búsqueda.</p>
              </div>
            ) : (
              reportesFiltrados.map(rep => {
                const esActual = seleccionado && seleccionado.codigo === rep.codigo
                return (
                  <button
                    key={rep.codigo}
                    type="button"
                    className={`reporte-item-btn cat-borde-${rep.categoria} ${esActual ? 'seleccionado' : ''}`}
                    onClick={() => seleccionarReporte(rep)}
                  >
                    <div className="reporte-item-head">
                      <span className={`reporte-codigo-pill pill-${rep.categoria}`}>{rep.codigo}</span>
                      <span className="reporte-motor-tag">
                        {rep.categoria === 'basicos' && '1 Tabla + Func.'}
                        {rep.categoria === 'especificos' && 'Multitabla SQL'}
                        {rep.categoria === 'complejos' && 'PL/SQL Proc.'}
                        {rep.categoria === 'control' && 'Trigger + GTT'}
                      </span>
                    </div>
                    <div className="reporte-item-titulo">
                      {esActual ? tituloConParametros(rep, paramAplicados) : rep.titulo}
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* Panel principal derecho: ficha técnica + visor PDF incrustado + descarga */}
        <section className="reportes-viewer-panel">
          {seleccionado ? (
            <>
              <div className="reporte-toolbar-card">
                <div className="reporte-meta-info">
                  <div className="reporte-meta-badges">
                    <span className={`reporte-codigo-pill pill-${seleccionado.categoria}`}>
                      {seleccionado.codigo}
                    </span>
                    <span className="reporte-cat-label">{seleccionado.categoriaLabel}</span>
                    {infoDatos && (
                      <span className="reporte-filas-badge">
                        {infoDatos.totalFilas} registro(s) • {infoDatos.fechaGeneracion}
                      </span>
                    )}
                  </div>
                  <h2>{infoDatos?.titulo || tituloConParametros(seleccionado, paramAplicados)}</h2>
                  <p className="reporte-subtitulo">{seleccionado.subtitulo}</p>

                  <div className="reporte-tecnica-box">
                    <strong> Objetos y Controles BD:</strong> {seleccionado.tecnicaBd}
                  </div>

                  {infoDatos && infoDatos.resumenEjecutivo && (
                    <div className="reporte-resumen-plsql">
                      <strong>Diagnóstico / Resumen:</strong> {infoDatos.resumenEjecutivo}
                    </div>
                  )}
                </div>

                {/* Parámetros opcionales cuando el procedimiento PL/SQL los soporta */}
                {seleccionado.parametros && seleccionado.parametros.length > 0 && (
                  <form className="reporte-params-form" onSubmit={aplicarParametros}>
                    {seleccionado.parametros.map(p => (
                      <div key={p.nombre} className="reporte-param-field">
                        <label htmlFor={`param-${p.nombre}`}>{p.label}</label>
                        <input
                          id={`param-${p.nombre}`}
                          type="number"
                          min={p.min}
                          max={p.max}
                          value={paramValues[p.nombre] ?? p.defaultVal}
                          onChange={e => setParamValues(prev => ({ ...prev, [p.nombre]: e.target.value }))}
                        />
                      </div>
                    ))}
                    <button type="submit" className="btn btn-sm btn-secondary">
                      Aplicar parámetro
                    </button>
                  </form>
                )}

                <div className="reporte-actions-bar">
                  <a
                    href={pdfDownloadUrl}
                    download
                    className="btn btn-primary reporte-btn-download"
                  >
                    ⬇ Descargar PDF ({seleccionado.codigo})
                  </a>
                  <button
                    type="button"
                    onClick={regenerarPdf}
                    className="btn btn-secondary"
                  >
                    🔄 Regenerar PDF en vivo
                  </button>
                  <a
                    href={pdfNuevaPestanaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline-light"
                  >
                    ↗ Abrir en pestaña nueva
                  </a>
                </div>
              </div>

              {/* Visor PDF incrustado en la aplicación */}
              <div className="pdf-embed-wrapper">
                {pdfCargando && (
                  <div className="pdf-loading-overlay">
                    <div className="pdf-spinner" />
                    <span>Consultando Oracle Database y renderizando PDF oficial ({seleccionado.codigo})...</span>
                  </div>
                )}
                <iframe
                  key={pdfInlineUrl}
                  src={pdfInlineUrl}
                  title={`Reporte PDF ${seleccionado.codigo} - ${seleccionado.titulo}`}
                  className="pdf-embed-iframe"
                  onLoad={() => setPdfCargando(false)}
                />
              </div>
            </>
          ) : (
            <div className="empty-state">
              <p>Selecciona un reporte del panel izquierdo para visualizar su PDF.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
