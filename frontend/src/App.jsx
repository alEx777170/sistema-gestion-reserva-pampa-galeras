import React, { useEffect, useState, useCallback } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import axios from 'axios'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Animales from './pages/Animales'
import Especies from './pages/Especies'
import Areas from './pages/Areas'
import Actividades from './pages/Actividades'
import ReservasVisita from './pages/ReservasVisita'
import Turistas from './pages/Turistas'
import Personal from './pages/Personal'
import Hatos from './pages/Hatos'
import Asignaciones from './pages/Asignaciones'
import Reportes from './pages/Reportes'
import Admin from './pages/Admin'
import ProtectedRoute from './components/ProtectedRoute'

// Decodifica el payload JWT (base64url) y devuelve los ms restantes antes de expirar
function msRestantesToken(jwtStr) {
  if (!jwtStr || typeof jwtStr !== 'string') return 0
  try {
    const partes = jwtStr.split('.')
    if (partes.length !== 3) return 0
    const b64 = partes[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(b64))
    if (!payload.exp) return 0
    return payload.exp * 1000 - Date.now()
  } catch (_) {
    return 0
  }
}

// Lee el token guardado; si ya venció, lo limpia de inmediato antes de montar las vistas
function leerTokenVigente() {
  const guardado = localStorage.getItem('rnpg_token') || ''
  if (!guardado) return ''
  if (msRestantesToken(guardado) <= 1000) {
    localStorage.removeItem('rnpg_token')
    delete axios.defaults.headers.common['Authorization']
    return ''
  }
  axios.defaults.headers.common['Authorization'] = `Bearer ${guardado}`
  return guardado
}

export default function App() {
  const [token, setToken] = useState(() => leerTokenVigente())

  const handleLogout = useCallback(() => {
    localStorage.removeItem('rnpg_token')
    delete axios.defaults.headers.common['Authorization']
    setToken('')
  }, [])

  function handleLogin(nuevoToken) {
    localStorage.setItem('rnpg_token', nuevoToken)
    axios.defaults.headers.common['Authorization'] = `Bearer ${nuevoToken}`
    setToken(nuevoToken)
  }

  // Cierre automático exacto cuando se cumplen los 20 minutos del token
  useEffect(() => {
    if (!token) return
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    const restantes = msRestantesToken(token)
    if (restantes <= 0) {
      handleLogout()
      return
    }
    const timer = setTimeout(() => {
      handleLogout()
    }, restantes)
    return () => clearTimeout(timer)
  }, [token, handleLogout])

  // Interceptor global Axios: si el backend responde 401 (token vencido/inválido), cierra sesión limpiamente
  useEffect(() => {
    const id = axios.interceptors.response.use(
      res => res,
      err => {
        const url = err?.config?.url || ''
        if (err?.response?.status === 401 && !url.includes('/api/auth/login')) {
          handleLogout()
        }
        return Promise.reject(err)
      }
    )
    return () => axios.interceptors.response.eject(id)
  }, [handleLogout])

  return (
    <BrowserRouter>
      <div className="app-container">
        <Header token={token} onLogout={handleLogout} />
        <main className="main-content" key={token ? 'autenticado' : 'publico'}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/animales" element={<Animales />} />
            <Route path="/especies" element={<Especies />} />
            <Route path="/areas" element={<Areas />} />
            <Route path="/actividades" element={<Actividades />} />
            <Route path="/turistas" element={<Turistas />} />
            <Route path="/personal" element={<Personal />} />
            <Route path="/hatos" element={<Hatos />} />
            <Route path="/asignaciones" element={<Asignaciones />} />
            <Route path="/reportes" element={<Reportes />} />
            <Route path="/reservas" element={<ReservasVisita />} />
            <Route path="/reservar-visita" element={<Navigate to="/reservas" replace />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute token={token} onLogin={handleLogin}>
                  <Admin token={token} />
                </ProtectedRoute>
              }
            />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  )
}
