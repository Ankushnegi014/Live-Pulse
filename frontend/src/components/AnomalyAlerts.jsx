import { dismissAnomaly, resolveAnomaly } from '../services/api';
import './AnomalyAlerts.css';

function AnomalyAlerts({ anomalies, onUpdate }) {
  const handleDismiss = async (id) => {
    try {
      await dismissAnomaly(id);
      onUpdate();
    } catch (error) {
      console.error('Error dismissing anomaly:', error);
    }
  };

  const handleResolve = async (id) => {
    try {
      await resolveAnomaly(id);
      onUpdate();
    } catch (error) {
      console.error('Error resolving anomaly:', error);
    }
  };

  return (
    <div className="anomaly-alerts">
      {anomalies.map((anomaly) => (
        <div key={anomaly.id} className={`anomaly-alert anomaly-${anomaly.severity}`}>
          <div className="anomaly-icon">
            {anomaly.severity === 'critical' ? '🚨' : '⚠️'}
          </div>
          <div className="anomaly-content">
            <div className="anomaly-header">
              <span className="anomaly-type">{anomaly.type.replace('_', ' ').toUpperCase()}</span>
              <span className="anomaly-severity">{anomaly.severity}</span>
            </div>
            <div className="anomaly-message">{anomaly.message}</div>
            <div className="anomaly-time">
              Detected: {new Date(anomaly.detected_at).toLocaleString()}
            </div>
          </div>
          <div className="anomaly-actions">
            <button 
              onClick={() => handleDismiss(anomaly.id)}
              className="btn-dismiss"
            >
              Dismiss
            </button>
            <button 
              onClick={() => handleResolve(anomaly.id)}
              className="btn-resolve"
            >
              Resolve
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default AnomalyAlerts;
