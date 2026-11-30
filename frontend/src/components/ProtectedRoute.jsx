import React from 'react'
import LoginForm from './LoginForm'

export default function ProtectedRoute({ token, onLogin, children }) {
  if (!token) {
    return <LoginForm onLogin={onLogin} />
  }
  return children
}
