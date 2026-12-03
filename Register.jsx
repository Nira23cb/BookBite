import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'customer' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api('/auth/register', { method: 'POST', body: form });
      login(data);
      navigate(data.user.role === 'owner' ? '/dashboard' : '/restaurants', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel auth stack" onSubmit={submit}>
      <h2>Create your account</h2>
      <fieldset className="choice">
        <legend>I want to</legend>
        <label><input type="radio" name="role" value="customer" checked={form.role === 'customer'} onChange={set('role')} /> Book tables</label>
        <label><input type="radio" name="role" value="owner" checked={form.role === 'owner'} onChange={set('role')} /> Manage a restaurant</label>
      </fieldset>
      <label className="field">Full name<input value={form.name} onChange={set('name')} required /></label>
      <label className="field">Email<input type="email" value={form.email} onChange={set('email')} required /></label>
      <label className="field">Phone (optional)<input value={form.phone} onChange={set('phone')} /></label>
      <label className="field">Password (6 characters or more)
        <input type="password" minLength="6" value={form.password} onChange={set('password')} required />
      </label>
      {error && <p className="alert alert-error">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>Sign up</button>
      <p className="muted">Already have an account? <Link to="/login">Log in</Link></p>
    </form>
  );
}
