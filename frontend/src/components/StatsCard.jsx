import './StatsCard.css';

function StatsCard({ title, value, subtitle, trend, color = 'blue' }) {
  return (
    <div className={`stats-card stats-card-${color}`}>
      <div className="stats-card-header">
        <h3 className="stats-card-title">{title}</h3>
      </div>
      <div className="stats-card-body">
        <div className="stats-value">{value}</div>
        {subtitle && <div className="stats-subtitle">{subtitle}</div>}
        {trend && <div className="stats-trend">{trend}</div>}
      </div>
    </div>
  );
}

export default StatsCard;
