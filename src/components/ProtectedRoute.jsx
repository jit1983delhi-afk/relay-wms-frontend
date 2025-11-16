import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'

export default function ProtectedRoute({ children, role }){
  const auth = useSelector(s => s.auth)
  if(!auth.token) return <Navigate to="/login" replace />
  if(role && auth.user?.role !== role) return <Navigate to="/login" replace />
  return children
}
