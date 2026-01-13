import React, { useEffect, useState } from 'react';
import api from '../api/api';
import { useNavigate } from 'react-router-dom';

export default function Dashboard(){
  const [user, setUser] = useState<any>(null);
  const nav = useNavigate();

  useEffect(()=>{
    const token = localStorage.getItem('token');
    if (!token) { nav('/login'); return; }
    api.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } }).then(r=>setUser(r.data.user)).catch(()=>{ nav('/login'); });
  },[])

  function logout(){
    localStorage.removeItem('token');
    nav('/login');
  }

  return (
    <div className="container">
      <h2>لوحة التحكم</h2>
      <button onClick={logout} style={{ float:'left', background:'#ef4444' }}>خروج</button>
      {user ? (
        <div>
          <p>مرحبا، {user.email}</p>
          <p>حالة KYC: {user.kycStatus}</p>
          {user.role === 'admin' && <button onClick={()=>nav('/admin/kyc')} style={{ marginTop: 10 }}>صفحة إدارة KYC</button>}
        </div>
      ) : (
        <p>سجل دخولك لعرض المعلومات</p>
      )}
    </div>
  )
}