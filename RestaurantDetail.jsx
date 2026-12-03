import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Seats from '../components/Seats.jsx';
import { TIME_SLOTS, todayISO, formatPrice, formatDateTime } from '../utils.js';

export default function RestaurantDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [restaurant, setRestaurant] = useState(null);
  const [error, setError] = useState('');
  const [date, setDate] = useState(params.get('date') || todayISO());
  const [time, setTime] = useState(params.get('time') || '19:00');
  const [guests, setGuests] = useState(params.get('guests') || 2);
  const [special, setSpecial] = useState('');
  const [available, setAvailable] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/restaurants/${id}`).then(setRestaurant).catch((e) => setError(e.message));
  }, [id]);

  const checkTables = async (e) => {
    e?.preventDefault();
    setMessage({ type: '', text: '' });
    setBusy(true);
    try {
      setAvailable(await api(`/restaurants/${id}/availability?date=${date}&time=${time}&guests=${guests}`));
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const reserve = async (table) => {
    if (!user) return navigate('/login', { state: { from: location.pathname + location.search } });
    if (user.role !== 'customer') {
      return setMessage({ type: 'error', text: 'Log in with a customer account to book a table.' });
    }
    setBusy(true);
    try {
      await api('/reservations', {
        method: 'POST',
        body: { table_id: table.table_id, date, time, no_of_guests: Number(guests), special_request: special },
      });
      setMessage({ type: 'success', text: `Booked: table ${table.table_name} on ${formatDateTime(`${date} ${time}:00`)}.` });
      setAvailable(null);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
      checkTables();
    } finally {
      setBusy(false);
    }
  };

  if (error) return <p className="alert alert-error">{error}</p>;
  if (!restaurant) return <p className="muted">Loading…</p>;

  const byCategory = restaurant.menu.reduce((acc, m) => ((acc[m.category] ||= []).push(m), acc), {});

  return (
    <div className="detail">
      <div>
        <Link to="/restaurants" className="muted">Back to restaurants</Link>
        <h1 className="detail-title">{restaurant.name}</h1>
        <p className="muted">{restaurant.cuisine} · {restaurant.location}</p>
        {restaurant.description && <p className="lead">{restaurant.description}</p>}

        <h2>Menu</h2>
        {restaurant.menu.length === 0 && <p className="empty">This restaurant has not added a menu yet.</p>}
        {Object.entries(byCategory).map(([cat, items]) => (
          <section key={cat} className="menu-group">
            <h3>{cat}</h3>
            {items.map((m) => (
              <div key={m.item_id} className="menu-row">
                <div>
                  <strong>{m.name}</strong>
                  {m.description && <p className="muted">{m.description}</p>}
                </div>
                <span>{formatPrice(m.price)}</span>
              </div>
            ))}
          </section>
        ))}
      </div>

      <aside className="panel booking">
        <h2>Book a table</h2>
        <form onSubmit={checkTables} className="stack">
          <label className="field">Date
            <input type="date" value={date} min={todayISO()} onChange={(e) => { setDate(e.target.value); setAvailable(null); }} required />
          </label>
          <div className="row">
            <label className="field grow">Time
              <select value={time} onChange={(e) => { setTime(e.target.value); setAvailable(null); }}>
                {TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className="field narrow">Guests
              <input type="number" min="1" max="50" value={guests} onChange={(e) => { setGuests(e.target.value); setAvailable(null); }} required />
            </label>
          </div>
          <label className="field">Special request (optional)
            <input value={special} maxLength="300" onChange={(e) => setSpecial(e.target.value)} placeholder="Birthday, window seat…" />
          </label>
          <button className="btn btn-primary" disabled={busy}>Check free tables</button>
        </form>

        {message.text && (
          <p className={`alert alert-${message.type}`}>
            {message.text} {message.type === 'success' && <Link to="/my-reservations">View my reservations</Link>}
          </p>
        )}

        {available && available.length === 0 && (
          <p className="empty">No tables are free for {guests} guests at that time. Try another time or date.</p>
        )}
        {available?.map((t) => (
          <div key={t.table_id} className="table-row">
            <div>
              <strong>Table {t.table_name}</strong>
              <Seats count={t.capacity} />
            </div>
            <button className="btn btn-primary" disabled={busy} onClick={() => reserve(t)}>Reserve</button>
          </div>
        ))}
      </aside>
    </div>
  );
}
