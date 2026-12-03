import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Dashboard() {
  const [restaurants, setRestaurants] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', location: '', cuisine: '', description: '' });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const load = () => api('/restaurants/mine').then(setRestaurants).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api('/restaurants', { method: 'POST', body: form });
      setForm({ name: '', location: '', cuisine: '', description: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <h2>Your restaurants</h2>
      {error && <p className="alert alert-error">{error}</p>}
      {restaurants?.length === 0 && <p className="empty">Add your first restaurant below, then set up its tables and menu.</p>}
      <div className="list">
        {restaurants?.map((r) => (
          <div key={r.restaurant_id} className="list-row">
            <div>
              <strong>{r.name}</strong>
              <p className="muted">{r.cuisine} · {r.location}</p>
              <p className="muted">{r.table_count} tables · {r.upcoming} upcoming reservations</p>
            </div>
            <div className="list-actions">
              <span className={`badge badge-${r.status === 'active' ? 'confirmed' : 'cancelled'}`}>{r.status}</span>
              <Link className="btn btn-primary" to={`/dashboard/${r.restaurant_id}`}>Manage</Link>
            </div>
          </div>
        ))}
      </div>

      <form className="panel stack add-form" onSubmit={add}>
        <h3>Add a restaurant</h3>
        <div className="row">
          <label className="field grow">Name<input value={form.name} onChange={set('name')} required /></label>
          <label className="field grow">Cuisine<input value={form.cuisine} onChange={set('cuisine')} required /></label>
        </div>
        <label className="field">Location<input value={form.location} onChange={set('location')} required /></label>
        <label className="field">Description (optional)<input value={form.description} onChange={set('description')} /></label>
        <button className="btn btn-primary">Add restaurant</button>
      </form>
    </>
  );
}
