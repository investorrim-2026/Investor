import React, { useEffect, useState } from 'react';
import api from '../api/api';
import { useNavigate } from 'react-router-dom';

type KycRec = {
  id: string;
  provider: string;
  providerRef: string;
  status: string;
  details?: string;
  createdAt: string;
  user?: { id: string; email?: string; name?: string };
};

export default function AdminKyc() {
  const [items, setItems] = useState<KycRec[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const nav = useNavigate();
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) {
      nav('/login');
      return;
    }

    const fetchMeAndQueue = async () => {
      setLoading(true);
      try {
        const me = await api.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } });
        if (me.data.user?.role !== 'admin') {
          setError('غير مصرح (Admin فقط)');
          setLoading(false);
          return;
        }
        const r = await api.get('/admin/kyc/queue', { headers: { Authorization: `Bearer ${token}` } });
        setItems(r.data);
      } catch (e: any) {
        setError(e?.response?.data?.message || e?.response?.data || 'خطأ أثناء جلب البيانات');
      } finally {
        setLoading(false);
      }
    };

    fetchMeAndQueue();
  }, []);

  const doAction = (id: string, action: 'approve' | 'reject') => {
    if (!window.confirm(`تأكيد ${action} للسجل ${id}?`)) return;
    api
      .post(`/admin/kyc/${id}/${action}`, {}, { headers: { Authorization: `Bearer ${token}`, 'x-admin': isAdmin ? 'true' : 'false' } })
      .then(() => {
        setItems((prev) => prev.filter((it) => it.id !== id));
        alert('تم بنجاح');
      })
      .catch(() => alert('فشل الإجراء'));
  };

  return (
    <div className="container">
      <h2>قائمة KYC (Admin)</h2>
      {loading ? (
        <p>جاري التحميل...</p>
      ) : error ? (
        <p style={{ color: 'red' }}>{error}</p>
      ) : items.length === 0 ? (
        <p>لا توجد سجلات قيد الانتظار</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th>العميل</th>
              <th>مزود</th>
              <th>مرجع</th>
              <th>تاريخ</th>
              <th>تفاصيل</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} style={{ borderTop: '1px solid #ddd' }}>
                <td>{it.user?.email || it.user?.name || it.user?.id}</td>
                <td>{it.provider}</td>
                <td>{it.providerRef}</td>
                <td>{new Date(it.createdAt).toLocaleString()}</td>
                <td>{it.details}</td>
                <td>
                  <button onClick={() => doAction(it.id, 'approve')}>اعتماد</button>
                  <button onClick={() => doAction(it.id, 'reject')} style={{ marginLeft: 8 }}>
                    رفض
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
