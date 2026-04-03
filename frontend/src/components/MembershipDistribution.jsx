import { useState, useEffect } from 'react';
import { Doughnut } from 'react-chartjs-2';
import { getMembershipDistribution } from '../services/api';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

function MembershipDistribution({ gymId }) {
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
      const response = await getMembershipDistribution(gymId);
      const data = response.data;

      setChartData({
        labels: data.map(d => d.plan_type.charAt(0).toUpperCase() + d.plan_type.slice(1)),
        datasets: [
          {
            label: 'Members',
            data: data.map(d => parseInt(d.member_count)),
            backgroundColor: [
              'rgba(99, 102, 241, 0.8)',
              'rgba(139, 92, 246, 0.8)',
              'rgba(236, 72, 153, 0.8)'
            ],
            borderColor: [
              'rgba(99, 102, 241, 1)',
              'rgba(139, 92, 246, 1)',
              'rgba(236, 72, 153, 1)'
            ],
            borderWidth: 2
          }
        ]
      });
    } catch (error) {
      console.error('Error loading membership distribution:', error);
    } finally {
      setLoading(false);
    }
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom'
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.label || '';
            const value = context.parsed || 0;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ${value} (${percentage}%)`;
          }
        }
      }
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Membership Distribution</h2>
      </div>
      <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {loading ? (
          <div>Loading...</div>
        ) : chartData ? (
          <Doughnut data={chartData} options={options} />
        ) : (
          <div>No data available</div>
        )}
      </div>
    </div>
  );
}

export default MembershipDistribution;
