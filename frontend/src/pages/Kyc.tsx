import React from 'react';
import api from '../api/api';

export default function Kyc(){
  async function start() {
    const token = localStorage.getItem('token');
    const res = await api.post('/kyc/init', { userId: 'me' }, { headers: { Authorization: `Bearer ${token}` } });
    alert(`Open KYC flow: ${res.data.url}`);
  }

  return (
    <div className="container">
      <h2>KYC</h2>
      <p>ابدأ عملية التحقق من الهوية لتمكين الحساب.</p>
      <button onClick={start}>بدء KYC</button>
    </div>
  )
}