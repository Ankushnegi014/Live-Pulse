import './LiveIndicator.css';

function LiveIndicator({ isLive = true }) {
  return (
    <div className={`live-indicator ${isLive ? 'active' : ''}`}>
      <span className="live-dot"></span>
      <span className="live-text">LIVE</span>
    </div>
  );
}

export default LiveIndicator;
