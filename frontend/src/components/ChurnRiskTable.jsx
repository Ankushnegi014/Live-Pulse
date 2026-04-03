import { useState, useEffect } from 'react';
import { getChurnRisk } from '../services/api';
import './ChurnRiskTable.css';

const riskCategories = {
  'never_checked_in': { label: 'Never Checked In', color: '#ef4444' },
  '30_plus_days': { label: '30+ Days Inactive', color: '#f59e0b' },
  '21_30_days': { label: '21-30 Days Inactive', color: '#fbbf24' },
  '14_21_days': { label: '14-21 Days Inactive', color: '#fde047' }
};

function ChurnRiskTable({ gymId }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('days_inactive');
  const [filterCategory, setFilterCategory] = useState('all');

  useEffect(() => {
    if (gymId) {
      loadData();
    }
  }, [gymId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const response = await getChurnRisk(gymId);
      setMembers(response.data);
    } catch (error) {
      console.error('Error loading churn risk:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredMembers = filterCategory === 'all' 
    ? members 
    : members.filter(m => m.risk_category === filterCategory);

  const sortedMembers = [...filteredMembers].sort((a, b) => {
    if (sortBy === 'days_inactive') {
      return (b.days_inactive || 999) - (a.days_inactive || 999);
    } else if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    return 0;
  });

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Churn Risk Report</h2>
        <div className="churn-filters">
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
            <option value="all">All Categories</option>
            {Object.entries(riskCategories).map(([key, { label }]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="days_inactive">Sort by Days Inactive</option>
            <option value="name">Sort by Name</option>
          </select>
        </div>
      </div>
      
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading...</div>
      ) : sortedMembers.length === 0 ? (
        <div className="churn-empty">
          <div className="empty-icon">✓</div>
          <div className="empty-message">No members at risk!</div>
          <div className="empty-submessage">All active members have checked in within the last 14 days.</div>
        </div>
      ) : (
        <div className="churn-table-container">
          <table className="churn-table">
            <thead>
              <tr>
                <th>Member Name</th>
                <th>Email</th>
                <th>Plan Type</th>
                <th>Days Inactive</th>
                <th>Risk Category</th>
                <th>Last Check-in</th>
              </tr>
            </thead>
            <tbody>
              {sortedMembers.map((member) => (
                <tr key={member.id}>
                  <td className="member-name">{member.name}</td>
                  <td>{member.email || 'N/A'}</td>
                  <td>
                    <span className="plan-badge">{member.plan_type}</span>
                  </td>
                  <td className="days-inactive">{member.days_inactive || 'Never'}</td>
                  <td>
                    <span 
                      className="risk-badge"
                      style={{ 
                        backgroundColor: riskCategories[member.risk_category]?.color || '#gray',
                        color: 'white'
                      }}
                    >
                      {riskCategories[member.risk_category]?.label || member.risk_category}
                    </span>
                  </td>
                  <td>
                    {member.last_checkin_at 
                      ? new Date(member.last_checkin_at).toLocaleDateString()
                      : 'Never'
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ChurnRiskTable;
