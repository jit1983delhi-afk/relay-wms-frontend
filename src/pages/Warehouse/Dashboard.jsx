import React, { useEffect, useState } from 'react'
import axios from '../../api/axios'
import Header from '../../components/Header'
import { useSelector } from 'react-redux'

export default function WarehouseDashboard(){
  const [orders, setOrders] = useState([])
  const user = useSelector(s => s.auth.user)

  useEffect(()=>{
    (async ()=>{
      try{
        const res = await axios.get('/orders', { params: { whid: user?.whid } })
        setOrders(res.data)
      }catch(e){
        console.error(e)
      }
    })()
  },[user])

  return (
    <div>
      <Header />
      <div className="container">
        <h2>Warehouse {user?.whid || user?.id} Dashboard</h2>
        <pre>{JSON.stringify(orders, null, 2)}</pre>
      </div>
    </div>
  )
}
