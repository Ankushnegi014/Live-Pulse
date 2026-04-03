import './ActivityFeed.css';

function ActivityFeed({ checkins }) {
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Activity Feed</h2>
      </div>
      <div className="activity-feed">
        {checkins.length === 0 ? (
          <div className="activity-empty">No recent activity</div>
        ) : (
          <div className="activity-list">
            {checkins.map((checkin) => (
              <div key={checkin.id} className="activity-item">
                <div className={`activity-icon ${checkin.checked_out ? 'checkout' : 'checkin'}`}>
                  {checkin.checked_out ? '←' : '→'}
                </div>
                <div className="activity-content">
                  <div className="activity-member">{checkin.member_name}</div>
                  <div className="activity-time">
                    {checkin.checked_out 
                      ? `Checked out at ${formatTime(checkin.checked_out)}`
                      : `Checked in at ${formatTime(checkin.checked_in)}`
                    }
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ActivityFeed;
