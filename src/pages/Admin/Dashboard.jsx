import React, { useEffect, useState } from 'react'
import axios from '../../api/axios'
import Header from '../../components/Header'

export default function AdminDashboard(){
  const [stats, setStats] = useState(null)

  useEffect(()=>{
    (async ()=>{
      try{
        const res = await axios.get('/reports/summary')
        setStats(res.data)
      }catch(e){
        console.error(e)
      }
    })()
  },[])

  return (
    <div>
      <Header />
      <div className="container">
        <h2>Admin Dashboard</h2>
        <pre>{JSON.stringify(stats, null, 2)}</pre>
      </div>
    </div>
  )
}
