import { Link } from 'react-router-dom';

export default function RestaurantCard({ r, query = '' }) {
  return (
    <Link to={`/restaurants/${r.restaurant_id}${query}`} className="rcard">
      <div className="rcard-mark" aria-hidden="true">{r.name.charAt(0)}</div>
      <div className="rcard-body">
        <h3>{r.name}</h3>
        <p className="muted">{r.cuisine} · {r.location}</p>
        {r.description && <p className="rcard-desc">{r.description}</p>}
        <p className="rcard-meta">
          {r.table_count} {r.table_count === 1 ? 'table' : 'tables'}, up to {r.max_capacity} guests
        </p>
      </div>
    </Link>
  );
}
