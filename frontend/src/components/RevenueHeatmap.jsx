import { useState, useEffect } from 'react';
import { Bar } from 'react-chartjs-2';
import { getRevenueHeatmap } from '../services/api';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function RevenueHeatmap({ gymId }) {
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
      const response = await getRevenueHeatmap(gymId);
      const data = response.data;

      const labels = data.map(d => {
        const date = new Date(d.date);
        return `${daysOfWeek[d.day_of_week]} ${date.getMonth() + 1}/${date.getDate()}`;
      });
      
      const revenues = data.map(d => parseFloat(d.revenue));

      setChartData({
        labels,
        datasets: [
          {
            label: 'Daily Revenue',
            data: revenues,
            backgroundColor: 'rgba(99, 102, 241, 0.8)',
            borderColor: 'rgba(99, 102, 241, 1)',
            borderWidth: 1
          }
        ]
      });
    } catch (error) {
      console.error('Error loading revenue heatmap:', error);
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
      },
      tooltip: {
        callbacks: {
          label: (context) => `Revenue: $${context.parsed.y.toFixed(2)}`
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value) => `$${value}`
        }
      }
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">7-Day Revenue Heatmap</h2>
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

export default RevenueHeatmap;
