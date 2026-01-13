import React, { useState } from 'react';
import api from '../api/api';
import { useNavigate } from 'react-router-dom';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const nav = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.post('/auth/register', { email, password, name });
      localStorage.setItem('token', res.data.token);
      nav('/');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'خطأ بالتسجيل');
    }
  }

  return (
    <div className="container">
      <h2>تسجيل</h2>
      <form onSubmit={submit}>
        <label>الاسم</label>
        <input value={name} onChange={e => setName(e.target.value)} />
        <label>البريد الإلكتروني</label>
        <input value={email} onChange={e => setEmail(e.target.value)} />
        <label>كلمة المرور</label>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
        <button type="submit">تسجيل</button>
      </form>
      {error && <div className="error">{error}</div>}
    </div>
  );
}