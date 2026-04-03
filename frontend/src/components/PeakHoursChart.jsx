import { useState, useEffect } from 'react';
import { Bar } from 'react-chartjs-2';
import { getPeakHours } from '../services/api';

function PeakHoursChart({ gymId }) {
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (gymId) {
      loadData();
    }
  }, [gymId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const response = await getPeakHours(gymId);
      const data = response.data;

      const labels = data.map(d => `${d.hour}:00`);
      const counts = data.map(d => parseInt(d.checkin_count));

      setChartData({
        labels,
        datasets: [
          {
            label: 'Check-ins',
            data: counts,
            backgroundColor: 'rgba(16, 185, 129, 0.8)',
            borderColor: 'rgba(16, 185, 129, 1)',
            borderWidth: 1
          }
        ]
      });
    } catch (error) {
      console.error('Error loading peak hours:', error);
    } finally {
      setLoading(false);
    }
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      title: {
        display: false
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0
        }
      }
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Peak Hours Analysis (Last 7 Days)</h2>
      </div>
      <div style={{ height: '300px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>Loading...</div>
        ) : chartData ? (
          <Bar data={chartData} options={options} />
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem' }}>No data available</div>
        )}
      </div>
    </div>
  );
}

export default PeakHoursChart;
