import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="nav">
      <Link to="/" className="brand">BookBite</Link>
      <nav className="nav-links">
        <NavLink to="/restaurants">Restaurants</NavLink>
        {user?.role === 'customer' && <NavLink to="/my-reservations">My reservations</NavLink>}
        {user?.role === 'owner' && <NavLink to="/dashboard">Dashboard</NavLink>}
        {user ? (
          <>
            <span className="nav-user">{user.name}</span>
            <button className="btn btn-quiet" onClick={handleLogout}>Log out</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <Link to="/register" className="btn btn-primary">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
