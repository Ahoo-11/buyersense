import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Dashboard() {
  const [leads, setLeads] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Mock data for demo (replace with real API calls)
      const mockLeads = [
        {
          _id: '1',
          company: { name: 'TechCorp Inc', domain: 'techcorp.com' },
          scoring: { totalScore: 85, classification: 'hot' },
          technologies: ['React', 'Node.js', 'AWS'],
          createdAt: new Date().toISOString()
        },
        {
          _id: '2', 
          company: { name: 'StartupXYZ', domain: 'startupxyz.io' },
          scoring: { totalScore: 72, classification: 'warm' },
          technologies: ['Python', 'Django', 'PostgreSQL'],
          createdAt: new Date().toISOString()
        },
        {
          _id: '3',
          company: { name: 'BigEnterprise LLC', domain: 'bigenterprise.com' },
          scoring: { totalScore: 45, classification: 'cold' },
          technologies: ['Java', 'Spring', 'Oracle'],
          createdAt: new Date().toISOString()
        }
      ];

      const mockAnalytics = {
        summary: {
          totalLeads: 156,
          hotLeads: 23,
          warmLeads: 45,
          coldLeads: 67,
          unqualifiedLeads: 21,
          averageScore: 62.5
        }
      };

      setLeads(mockLeads);
      setAnalytics(mockAnalytics);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  const getScoreClass = (classification) => {
    return `score-badge score-${classification}`;
  };

  if (loading) {
    return (
      <div className="dashboard">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
          <h2>Loading dashboard...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>BuyerSense Dashboard</h1>
        <div>
          <button onClick={fetchDashboardData} style={{ marginRight: '1rem', padding: '0.5rem 1rem', background: '#667eea', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
            Refresh
          </button>
          <button style={{ padding: '0.5rem 1rem', background: '#ff6b6b', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
            Add Lead
          </button>
        </div>
      </div>

      <div className="dashboard-content">
        {analytics && (
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Total Leads</h3>
              <div className="value">{analytics.summary.totalLeads}</div>
            </div>
            <div className="stat-card">
              <h3>Hot Leads</h3>
              <div className="value">{analytics.summary.hotLeads}</div>
            </div>
            <div className="stat-card">
              <h3>Warm Leads</h3>
              <div className="value">{analytics.summary.warmLeads}</div>
            </div>
            <div className="stat-card">
              <h3>Average Score</h3>
              <div className="value">{Math.round(analytics.summary.averageScore)}</div>
            </div>
          </div>
        )}

        <div className="leads-section">
          <h2>Recent Leads</h2>
          <table className="leads-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Domain</th>
                <th>Score</th>
                <th>Classification</th>
                <th>Technologies</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {leads.map(lead => (
                <tr key={lead._id}>
                  <td>{lead.company.name}</td>
                  <td>{lead.company.domain}</td>
                  <td>{lead.scoring.totalScore}</td>
                  <td>
                    <span className={getScoreClass(lead.scoring.classification)}>
                      {lead.scoring.classification.toUpperCase()}
                    </span>
                  </td>
                  <td>{lead.technologies.join(', ')}</td>
                  <td>{new Date(lead.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
