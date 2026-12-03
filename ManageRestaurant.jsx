import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Seats from '../components/Seats.jsx';
import { formatDateTime, formatPrice } from '../utils.js';

export default function ManageRestaurant() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('reservations');
  const [restaurant, setRestaurant] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [error, setError] = useState('');
  const [tableForm, setTableForm] = useState({ table_name: '', capacity: 2 });
  const [menuForm, setMenuForm] = useState({ name: '', category: 'Mains', price: '', description: '' });
  const [details, setDetails] = useState(null);

  const load = async () => {
    try {
      const r = await api(`/restaurants/${id}`);
      setRestaurant(r);
      setDetails({ name: r.name, location: r.location, cuisine: r.cuisine, description: r.description || '', status: r.status });
      setReservations(await api(`/restaurants/${id}/reservations`));
    } catch (err) {
      setError(err.message);
    }
  };
  useEffect(() => { load(); }, [id]);

  // Runs an API action, then reloads the data
  const run = async (fn) => {
    setError('');
    try { await fn(); await load(); } catch (err) { setError(err.message); }
  };

  const setStatus = (rid, status) => run(() => api(`/reservations/${rid}/status`, { method: 'PATCH', body: { status } }));
  const addTable = (e) => { e.preventDefault(); run(async () => { await api(`/restaurants/${id}/tables`, { method: 'POST', body: tableForm }); setTableForm({ table_name: '', capacity: 2 }); }); };
  const toggleTable = (t) => run(() => api(`/restaurants/${id}/tables/${t.table_id}`, { method: 'PUT', body: { table_name: t.table_name, capacity: t.capacity, status: t.status === 'active' ? 'inactive' : 'active' } }));
  const deleteTable = (t) => run(() => api(`/restaurants/${id}/tables/${t.table_id}`, { method: 'DELETE' }));
  const addMenu = (e) => { e.preventDefault(); run(async () => { await api(`/restaurants/${id}/menu`, { method: 'POST', body: menuForm }); setMenuForm({ name: '', category: 'Mains', price: '', description: '' }); }); };
  const deleteMenu = (m) => run(() => api(`/restaurants/${id}/menu/${m.item_id}`, { method: 'DELETE' }));
  const saveDetails = (e) => { e.preventDefault(); run(() => api(`/restaurants/${id}`, { method: 'PUT', body: details })); };
  const deleteRestaurant = async () => {
    if (!window.confirm('Delete this restaurant and all its tables, menu and reservations?')) return;
    try { await api(`/restaurants/${id}`, { method: 'DELETE' }); navigate('/dashboard'); } catch (err) { setError(err.message); }
  };

  if (!restaurant) return error ? <p className="alert alert-error">{error}</p> : <p className="muted">Loading…</p>;

  return (
    <>
      <Link to="/dashboard" className="muted">Back to dashboard</Link>
      <h2>{restaurant.name}</h2>
      <div className="tabs" role="tablist">
        {[['reservations', 'Reservations'], ['tables', 'Tables'], ['menu', 'Menu'], ['details', 'Details']].map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'tab active' : 'tab'} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {error && <p className="alert alert-error">{error}</p>}

      {tab === 'reservations' && (
        <div className="list">
          {reservations.length === 0 && <p className="empty">No reservations yet. They will appear here as customers book.</p>}
          {reservations.map((r) => (
            <div key={r.reservation_id} className="list-row">
              <div>
                <strong>{r.customer_name}</strong> {r.customer_phone && <span className="muted">({r.customer_phone})</span>}
                <p className="muted">{formatDateTime(r.reservation_time)} · Table {r.table_name} · {r.no_of_guests} guests</p>
                {r.special_request && <p className="muted">Request: {r.special_request}</p>}
              </div>
              <div className="list-actions">
                <span className={`badge badge-${r.status}`}>{r.status}</span>
                {r.status === 'confirmed' && (
                  <>
                    <button className="btn btn-quiet" onClick={() => setStatus(r.reservation_id, 'completed')}>Mark completed</button>
                    <button className="btn btn-quiet" onClick={() => setStatus(r.reservation_id, 'cancelled')}>Cancel</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'tables' && (
        <>
          <div className="list">
            {restaurant.tables.length === 0 && <p className="empty">Add your first table so customers can book.</p>}
            {restaurant.tables.map((t) => (
              <div key={t.table_id} className="list-row">
                <div><strong>Table {t.table_name}</strong> <Seats count={t.capacity} /></div>
                <div className="list-actions">
                  <span className={`badge badge-${t.status === 'active' ? 'confirmed' : 'cancelled'}`}>{t.status}</span>
                  <button className="btn btn-quiet" onClick={() => toggleTable(t)}>{t.status === 'active' ? 'Mark inactive' : 'Mark active'}</button>
                  <button className="btn btn-quiet" onClick={() => deleteTable(t)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
          <form className="panel stack add-form" onSubmit={addTable}>
            <h3>Add a table</h3>
            <div className="row">
              <label className="field grow">Table name<input value={tableForm.table_name} onChange={(e) => setTableForm({ ...tableForm, table_name: e.target.value })} required /></label>
              <label className="field narrow">Seats<input type="number" min="1" max="50" value={tableForm.capacity} onChange={(e) => setTableForm({ ...tableForm, capacity: e.target.value })} required /></label>
            </div>
            <button className="btn btn-primary">Add table</button>
          </form>
        </>
      )}

      {tab === 'menu' && (
        <>
          <div className="list">
            {restaurant.menu.length === 0 && <p className="empty">Add dishes so customers can see what you serve.</p>}
            {restaurant.menu.map((m) => (
              <div key={m.item_id} className="list-row">
                <div><strong>{m.name}</strong> <span className="muted">{m.category} · {formatPrice(m.price)}</span>{m.description && <p className="muted">{m.description}</p>}</div>
                <button className="btn btn-quiet" onClick={() => deleteMenu(m)}>Delete</button>
              </div>
            ))}
          </div>
          <form className="panel stack add-form" onSubmit={addMenu}>
            <h3>Add a dish</h3>
            <div className="row">
              <label className="field grow">Dish name<input value={menuForm.name} onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })} required /></label>
              <label className="field">Category<input value={menuForm.category} onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })} required /></label>
              <label className="field narrow">Price (₹)<input type="number" min="0" step="0.01" value={menuForm.price} onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })} required /></label>
            </div>
            <label className="field">Description (optional)<input value={menuForm.description} onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })} /></label>
            <button className="btn btn-primary">Add dish</button>
          </form>
        </>
      )}

      {tab === 'details' && details && (
        <form className="panel stack add-form" onSubmit={saveDetails}>
          <div className="row">
            <label className="field grow">Name<input value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} required /></label>
            <label className="field grow">Cuisine<input value={details.cuisine} onChange={(e) => setDetails({ ...details, cuisine: e.target.value })} required /></label>
          </div>
          <label className="field">Location<input value={details.location} onChange={(e) => setDetails({ ...details, location: e.target.value })} required /></label>
          <label className="field">Description<input value={details.description} onChange={(e) => setDetails({ ...details, description: e.target.value })} /></label>
          <label className="field">Listing
            <select value={details.status} onChange={(e) => setDetails({ ...details, status: e.target.value })}>
              <option value="active">Active – customers can book</option>
              <option value="inactive">Inactive – hidden from customers</option>
            </select>
          </label>
          <div className="row">
            <button className="btn btn-primary">Save changes</button>
            <button type="button" className="btn btn-danger" onClick={deleteRestaurant}>Delete restaurant</button>
          </div>
        </form>
      )}
    </>
  );
}
