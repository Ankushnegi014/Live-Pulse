import { useState, useEffect } from 'react';
import axios from 'axios';
import './OccupancyHeatmap.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const hours = Array.from({ length: 24 }, (_, i) => i);

function OccupancyHeatmap({ gymId }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (gymId) {
      loadHeatmap();
    }
  }, [gymId]);

  const loadHeatmap = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/api/analytics/peak-hours/${gymId}`);
      setData(response.data);
    } catch (error) {
      console.error('Error loading heatmap:', error);
    } finally {
      setLoading(false);
    }
  };

  const getColor = (count) => {
    if (!count || count === 0) return '#f3f4f6';
    if (count < 10) return '#dbeafe';
    if (count < 30) return '#93c5fd';
    if (count < 50) return '#60a5fa';
    if (count < 80) return '#f59e0b';
    return '#ef4444';
  };

  const getCountForHour = (hour) => {
    const item = data.find(d => parseInt(d.hour) === hour);
    return item ? parseInt(item.checkin_count) : 0;
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Peak Hours Heatmap (Last 7 Days)</h2>
      </div>
      {loading ? (
        <div className="heatmap-loading">Loading...</div>
      ) : (
        <div className="heatmap-container">
          <div className="heatmap-grid">
            <div className="heatmap-hours-label">Hours</div>
            <div className="heatmap-hours">
              {hours.map(hour => (
                <div key={hour} className="heatmap-hour-label">
                  {hour}
                </div>
              ))}
            </div>
            <div className="heatmap-cells">
              {hours.map(hour => {
                const count = getCountForHour(hour);
                return (
                  <div
                    key={hour}
                    className="heatmap-cell"
                    style={{ backgroundColor: getColor(count) }}
                    title={`${hour}:00 - ${count} check-ins`}
                  >
                    {count > 0 ? count : ''}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="heatmap-legend">
            <span className="legend-label">Less</span>
            <div className="legend-color" style={{ backgroundColor: '#f3f4f6' }}></div>
            <div className="legend-color" style={{ backgroundColor: '#dbeafe' }}></div>
            <div className="legend-color" style={{ backgroundColor: '#93c5fd' }}></div>
            <div className="legend-color" style={{ backgroundColor: '#60a5fa' }}></div>
            <div className="legend-color" style={{ backgroundColor: '#f59e0b' }}></div>
            <div className="legend-color" style={{ backgroundColor: '#ef4444' }}></div>
            <span className="legend-label">More</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default OccupancyHeatmap;
