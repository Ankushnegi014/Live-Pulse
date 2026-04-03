import { useState, useEffect } from 'react';
import { getRevenueVolatility } from '../services/api';
import './RevenueVolatility.css';

function RevenueVolatility({ gymId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (gymId) {
      loadData();
    }
  }, [gymId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const response = await getRevenueVolatility(gymId);
      setData(response.data);
    } catch (error) {
      console.error('Error loading revenue volatility:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Revenue Volatility</h2>
        </div>
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Revenue Volatility</h2>
        </div>
        <div style={{ textAlign: 'center', padding: '3rem' }}>No data available</div>
      </div>
    );
  }

  const changePercent = parseFloat(data.changePercentage);
  const isPositive = changePercent >= 0;

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Revenue Volatility (7 Days Comparison)</h2>
      </div>
      <div className="revenue-volatility">
        <div className="revenue-comparison">
          <div className="revenue-period">
            <div className="period-label">Last 7 Days</div>
            <div className="period-value">${parseFloat(data.lastWeek.total_revenue).toFixed(2)}</div>
            <div className="period-avg">Avg: ${parseFloat(data.lastWeek.avg_daily_revenue).toFixed(2)}/day</div>
          </div>
          
          <div className="revenue-arrow">
            <div className={`arrow-icon ${isPositive ? 'up' : 'down'}`}>
              {isPositive ? '↑' : '↓'}
            </div>
            <div className={`change-percent ${isPositive ? 'positive' : 'negative'}`}>
              {isPositive ? '+' : ''}{changePercent.toFixed(1)}%
            </div>
          </div>
          
          <div className="revenue-period">
            <div className="period-label">Previous 7 Days</div>
            <div className="period-value">${parseFloat(data.previousWeek.total_revenue).toFixed(2)}</div>
            <div className="period-avg">Avg: ${parseFloat(data.previousWeek.avg_daily_revenue).toFixed(2)}/day</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RevenueVolatility;
