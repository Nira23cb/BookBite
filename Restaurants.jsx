import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import RestaurantCard from '../components/RestaurantCard.jsx';

export default function Restaurants() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const cuisine = params.get('cuisine') || '';
  const [restaurants, setRestaurants] = useState(null);
  const [cuisines, setCuisines] = useState([]);
  const [error, setError] = useState('');
  const [text, setText] = useState(search);

  // Keep the booking details (date, time, guests) when moving to a restaurant page
  const carry = new URLSearchParams();
  ['date', 'time', 'guests'].forEach((k) => params.get(k) && carry.set(k, params.get(k)));
  const query = carry.toString() ? `?${carry.toString()}` : '';

  useEffect(() => {
    api('/restaurants/cuisines').then(setCuisines).catch(() => {});
  }, []);

  useEffect(() => {
    const q = new URLSearchParams();
    if (search) q.set('search', search);
    if (cuisine) q.set('cuisine', cuisine);
    setRestaurants(null);
    api(`/restaurants?${q.toString()}`).then(setRestaurants).catch((e) => setError(e.message));
  }, [search, cuisine]);

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next);
  };

  return (
    <>
      <h2>Restaurants</h2>
      <form className="filters" onSubmit={(e) => { e.preventDefault(); update('search', text.trim()); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search by name, cuisine or area" />
        <select value={cuisine} onChange={(e) => update('cuisine', e.target.value)} aria-label="Filter by cuisine">
          <option value="">All cuisines</option>
          {cuisines.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button className="btn btn-primary">Search</button>
      </form>

      {error && <p className="alert alert-error">{error}</p>}
      {!restaurants && !error && <p className="muted">Loading restaurants…</p>}
      {restaurants?.length === 0 && <p className="empty">No restaurants match your search. Try a different name or clear the cuisine filter.</p>}
      <div className="grid">
        {restaurants?.map((r) => <RestaurantCard key={r.restaurant_id} r={r} query={query} />)}
      </div>
    </>
  );
}
