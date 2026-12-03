import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { formatDateTime } from '../utils.js';

export default function MyReservations() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/reservations/mine').then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this reservation?')) return;
    try {
      await api(`/reservations/${id}/status`, { method: 'PATCH', body: { status: 'cancelled' } });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const isUpcoming = (r) => r.status === 'confirmed' && new Date(r.reservation_time.replace(' ', 'T')) > new Date();

  return (
    <>
      <h2>My reservations</h2>
      {error && <p className="alert alert-error">{error}</p>}
      {!rows && !error && <p className="muted">Loading…</p>}
      {rows?.length === 0 && (
        <p className="empty">You have no reservations yet. <Link to="/restaurants">Find a restaurant</Link> to book your first table.</p>
      )}
      <div className="list">
        {rows?.map((r) => (
          <div key={r.reservation_id} className="list-row">
            <div>
              <strong>{r.restaurant_name}</strong>
              <p className="muted">{formatDateTime(r.reservation_time)} · Table {r.table_name} · {r.no_of_guests} guests</p>
              <p className="muted">{r.location}</p>
              {r.special_request && <p className="muted">Request: {r.special_request}</p>}
            </div>
            <div className="list-actions">
              <span className={`badge badge-${r.status}`}>{r.status}</span>
              {isUpcoming(r) && <button className="btn btn-quiet" onClick={() => cancel(r.reservation_id)}>Cancel</button>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
