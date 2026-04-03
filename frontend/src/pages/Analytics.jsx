import { useState, useEffect } from 'react';
import { getGyms } from '../services/api';
import RevenueHeatmap from '../components/RevenueHeatmap';
import MembershipDistribution from '../components/MembershipDistribution';
import PeakHoursChart from '../components/PeakHoursChart';
import RevenueVolatility from '../components/RevenueVolatility';
import ChurnRiskTable from '../components/ChurnRiskTable';
import './Analytics.css';

function Analytics() {
  const [gyms, setGyms] = useState([]);
  const [selectedGymId, setSelectedGymId] = useState(null);

  useEffect(() => {
    loadGyms();
  }, []);

  const loadGyms = async () => {
    try {
      const response = await getGyms();
      setGyms(response.data);
      if (response.data.length > 0) {
        setSelectedGymId(response.data[0].id);
      }
    } catch (error) {
      console.error('Error loading gyms:', error);
    }
  };

  return (
    <div className="analytics">
      <div className="analytics-header">
        <h1>Analytics Dashboard</h1>
        <select 
          value={selectedGymId || ''} 
          onChange={(e) => setSelectedGymId(e.target.value)}
          className="gym-select"
        >
          {gyms.map(gym => (
            <option key={gym.id} value={gym.id}>
              {gym.name} - {gym.city}
            </option>
          ))}
        </select>
      </div>

      {selectedGymId && (
        <div className="analytics-content">
          {/* Row 1: Revenue Heatmap & Membership Distribution */}
          <div className="grid grid-cols-2">
            <RevenueHeatmap gymId={selectedGymId} />
            <MembershipDistribution gymId={selectedGymId} />
          </div>

          {/* Row 2: Peak Hours & Revenue Volatility */}
          <div className="grid grid-cols-2">
            <PeakHoursChart gymId={selectedGymId} />
            <RevenueVolatility gymId={selectedGymId} />
          </div>

          {/* Row 3: Churn Risk Table */}
          <ChurnRiskTable gymId={selectedGymId} />
        </div>
      )}
    </div>
  );
}

export default Analytics;
