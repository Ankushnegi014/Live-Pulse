import { useState, useEffect } from 'react';
import { getGyms, getGymStats, getCheckins, getAnomalies } from '../services/api';
import wsService from '../services/websocket';
import StatsCard from '../components/StatsCard';
import OccupancyHeatmap from '../components/OccupancyHeatmap';
import ActivityFeed from '../components/ActivityFeed';
import AnomalyAlerts from '../components/AnomalyAlerts';
import './Dashboard.css';

function Dashboard() {
  const [gyms, setGyms] = useState([]);
  const [selectedGymId, setSelectedGymId] = useState(null);
  const [stats, setStats] = useState(null);
  const [checkins, setCheckins] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load gyms on mount
  useEffect(() => {
    loadGyms();
  }, []);

  // Load data when gym is selected
  useEffect(() => {
    if (selectedGymId) {
      loadGymData();
      wsService.subscribeToGym(selectedGymId);
    }
    
    return () => {
      if (selectedGymId) {
        wsService.unsubscribeFromGym(selectedGymId);
      }
    };
  }, [selectedGymId]);

  // WebSocket event listeners
  useEffect(() => {
    const handleCheckin = (data) => {
      if (data.gym_id === selectedGymId) {
        loadGymData();
      }
    };

    const handleCheckout = (data) => {
      if (data.gym_id === selectedGymId) {
        loadGymData();
      }
    };

    const handleAnomaly = (data) => {
      if (data.gym_id === selectedGymId) {
        loadAnomalies();
      }
    };

    wsService.on('checkin:new', handleCheckin);
    wsService.on('checkout:complete', handleCheckout);
    wsService.on('anomaly:detected', handleAnomaly);

    return () => {
      wsService.off('checkin:new', handleCheckin);
      wsService.off('checkout:complete', handleCheckout);
      wsService.off('anomaly:detected', handleAnomaly);
    };
  }, [selectedGymId]);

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

  const loadGymData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadStats(),
        loadCheckins(),
        loadAnomalies()
      ]);
    } catch (error) {
      console.error('Error loading gym data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await getGymStats(selectedGymId);
      setStats(response.data);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadCheckins = async () => {
    try {
      const response = await getCheckins({ gym_id: selectedGymId, limit: 20 });
      setCheckins(response.data);
    } catch (error) {
      console.error('Error loading checkins:', error);
    }
  };

  const loadAnomalies = async () => {
    try {
      const response = await getAnomalies({ gym_id: selectedGymId, active_only: true });
      setAnomalies(response.data);
    } catch (error) {
      console.error('Error loading anomalies:', error);
    }
  };

  const selectedGym = gyms.find(g => g.id === selectedGymId);

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Live Operations Dashboard</h1>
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

      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-4">
            <StatsCard
              title="Current Occupancy"
              value={stats?.currentOccupancy || 0}
              subtitle={`/ ${selectedGym?.capacity || 0} capacity`}
              trend={`${Math.round((stats?.currentOccupancy / selectedGym?.capacity) * 100)}%`}
              color="blue"
            />
            <StatsCard
              title="Today's Check-ins"
              value={stats?.todayCheckins || 0}
              color="green"
            />
            <StatsCard
              title="Today's Revenue"
              value={`$${stats?.todayRevenue?.toFixed(2) || '0.00'}`}
              color="purple"
            />
            <StatsCard
              title="Active Alerts"
              value={anomalies.length}
              color={anomalies.length > 0 ? 'red' : 'gray'}
            />
          </div>

          {/* Anomaly Alerts */}
          {anomalies.length > 0 && (
            <AnomalyAlerts anomalies={anomalies} onUpdate={loadAnomalies} />
          )}

          {/* Heatmap and Activity Feed */}
          <div className="grid grid-cols-2">
            <OccupancyHeatmap gymId={selectedGymId} />
            <ActivityFeed checkins={checkins} />
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;
