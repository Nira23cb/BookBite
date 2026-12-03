// A row of dots, one per seat, so table size is readable at a glance
export default function Seats({ count }) {
  return (
    <span className="seats" aria-label={`${count} seats`}>
      {Array.from({ length: Math.min(count, 10) }, (_, i) => (
        <i key={i} />
      ))}
      {count > 10 && <b>+{count - 10}</b>}
    </span>
  );
}
