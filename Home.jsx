import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TIME_SLOTS, todayISO } from '../utils.js';

export default function Home() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('19:00');
  const [guests, setGuests] = useState(2);

  const submit = (e) => {
    e.preventDefault();
    const q = new URLSearchParams({ date, time, guests });
    if (search.trim()) q.set('search', search.trim());
    navigate(`/restaurants?${q.toString()}`);
  };

  return (
    <section className="hero">
      <h1>Reserve a table without the phone call.</h1>
      <p className="hero-sub">
        Pick a restaurant, see which tables are free at your time, and book in one step.
      </p>
      <form className="hero-form" onSubmit={submit}>
        <label className="field grow">
          Restaurant, cuisine or area
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. Italian or Chennai" />
        </label>
        <label className="field">
          Date
          <input type="date" value={date} min={todayISO()} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label className="field">
          Time
          <select value={time} onChange={(e) => setTime(e.target.value)}>
            {TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="field narrow">
          Guests
          <input type="number" min="1" max="50" value={guests} onChange={(e) => setGuests(e.target.value)} required />
        </label>
        <button className="btn btn-primary btn-lg">Find tables</button>
      </form>
    </section>
  );
}
