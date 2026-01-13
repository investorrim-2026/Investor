import React, { useState } from 'react';
import api from '../api/api';

export default function Invest(){
  const [amount, setAmount] = useState(0);
  const [msg, setMsg] = useState('');

  async function submit(e: React.FormEvent){
    e.preventDefault();
    const token = localStorage.getItem('token');
    try{
      const res = await api.post('/accounts/deposit', { amount, currency: 'usd', userId: 'me' }, { headers: { Authorization: `Bearer ${token}` } });
      setMsg(`Payment initiated: ${res.data.id}`);
    }catch(err:any){
      setMsg('خطأ ببدء الإيداع');
    }
  }

  return (
    <div className="container">
      <h2>استثمار / إيداع</h2>
      <form onSubmit={submit}>
        <label>المبلغ (USD)</label>
        <input type="number" value={amount} onChange={e=>setAmount(Number(e.target.value))} />
        <button type="submit">بدء إيداع</button>
      </form>
      {msg && <div className="info">{msg}</div>}
    </div>
  )
}