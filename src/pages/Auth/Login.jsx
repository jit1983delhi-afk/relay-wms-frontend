import React, { useState } from 'react'
import axios from '../../api/axios'
import { useDispatch } from 'react-redux'
import { setAuth } from '../../redux/authSlice'
import { useNavigate } from 'react-router-dom'

export default function Login(){
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const dispatch = useDispatch()
  const nav = useNavigate()

  const handle = async (e) => {
    e.preventDefault()
    try {
      const res = await axios.post('/auth/login', { email, password })
      dispatch(setAuth({ token: res.data.token, user: res.data.user }))
      if(res.data.user.role === 'admin') nav('/admin')
      else nav(`/warehouse/${res.data.user.whid || res.data.user.id}`)
    } catch (err) {
      setError(err.response?.data?.message || err.message)
    }
  }

  return (
    <div className="center">
      <div className="card" style={{width:360}}>
        <h3>Login</h3>
        {error && <div style={{color:'red'}}>{error}</div>}
        <form onSubmit={handle}>
          <div style={{marginBottom:8}}>
            <input placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} style={{width:'100%',padding:8}} />
          </div>
          <div style={{marginBottom:12}}>
            <input type="password" placeholder="password" value={password} onChange={e=>setPassword(e.target.value)} style={{width:'100%',padding:8}} />
          </div>
          <button style={{width:'100%',padding:10,background:'#1976d2',color:'#fff',border:'none'}}>Login</button>
        </form>
      </div>
    </div>
  )
}
