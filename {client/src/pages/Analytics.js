import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

function Analytics() {
  const [overview, setOverview] = useState(null);
  const [distribution, setDistribution] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const [overviewRes, distributionRes, performanceRes] = await Promise.all([
        api.get('/analytics/overview'),
        api.get('/analytics/scoring-distribution'),
        api.get('/analytics/performance')
      ]);

      setOverview(overviewRes.data);
      setDistribution(distributionRes.data);
      setPerformance(performanceRes.data);
    } catch (err) {
      console.error('Analytics fetch error:', err);
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h2>Loading Analytics...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h2 style={{ color: '#d32f2f' }}>Error</h2>
        <p>{error}</p>
        <button onClick={fetchAnalytics} style={{ marginTop: '10px', padding: '8px 16px' }}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="analytics-container" style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Analytics Dashboard</h1>

      {/* Overview Stats */}
      {overview && (
        <div style={{ marginBottom: '30px' }}>
          <h2>Overview</h2>
          <div className="stats-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '15px',
            marginTop: '15px'
          }}>
            <StatCard title="Total Leads" value={overview.totalLeads} />
            <StatCard title="Hot Leads" value={overview.hotLeads} color="#d32f2f" />
            <StatCard title="Warm Leads" value={overview.warmLeads} color="#f57c00" />
            <StatCard title="Cold Leads" value={overview.coldLeads} color="#1976d2" />
            <StatCard title="Avg Score" value={overview.averageScore.toFixed(1)} />
            <StatCard title="This Week" value={overview.leadsThisWeek} />
            <StatCard title="This Month" value={overview.leadsThisMonth} />
          </div>
        </div>
      )}

      {/* Distribution Charts */}
      {distribution && (
        <div style={{ marginBottom: '30px' }}>
          <h2>Lead Distribution</h2>
          
          {/* Status Distribution */}
          <div style={{ marginTop: '20px' }}>
            <h3>By Status</h3>
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
              {distribution.byStatus.map(item => (
                <div key={item._id} style={{
                  padding: '15px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  minWidth: '150px'
                }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{item.count}</div>
                  <div style={{ color: '#666', textTransform: 'capitalize' }}>{item._id}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Industries */}
          <div style={{ marginTop: '30px' }}>
            <h3>Top Industries</h3>
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
              {distribution.topIndustries.slice(0, 5).map(item => (
                <div key={item._id} style={{
                  padding: '15px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  minWidth: '150px'
                }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{item.count}</div>
                  <div style={{ color: '#666' }}>{item._id}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Technologies */}
          <div style={{ marginTop: '30px' }}>
            <h3>Top Technologies</h3>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {distribution.topTechnologies.slice(0, 10).map(item => (
                <div key={item._id} style={{
                  padding: '10px 15px',
                  border: '1px solid #1976d2',
                  borderRadius: '20px',
                  backgroundColor: '#e3f2fd',
                  fontSize: '14px'
                }}>
                  {item._id} ({item.count})
                </div>
              ))}
            </div>
          </div>

          {/* Company Size Distribution */}
          <div style={{ marginTop: '30px' }}>
            <h3>Company Size</h3>
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
              {distribution.companySize.map(item => (
                <div key={item._id} style={{
                  padding: '15px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  minWidth: '120px'
                }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{item.count}</div>
                  <div style={{ color: '#666', textTransform: 'capitalize' }}>{item._id}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Performance Metrics */}
      {performance && (
        <div style={{ marginBottom: '30px' }}>
          <h2>Performance</h2>
          <div className="stats-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '15px',
            marginTop: '15px'
          }}>
            <StatCard
              title="MoM Growth"
              value={`${performance.monthOverMonthGrowth > 0 ? '+' : ''}${performance.monthOverMonthGrowth.toFixed(1)}%`}
              color={performance.monthOverMonthGrowth > 0 ? '#4caf50' : '#d32f2f'}
            />
            <StatCard
              title="Conversion Rate"
              value={`${performance.conversionRate.toFixed(1)}%`}
            />
            <StatCard
              title="Avg Time to Convert"
              value={`${performance.averageTimeToConversion.toFixed(1)} days`}
            />
          </div>

          {/* 30-Day Trend */}
          {performance.last30Days && performance.last30Days.length > 0 && (
            <div style={{ marginTop: '30px' }}>
              <h3>Last 30 Days</h3>
              <div style={{
                display: 'flex',
                gap: '5px',
                height: '100px',
                alignItems: 'flex-end',
                marginTop: '15px'
              }}>
                {performance.last30Days.map((day, index) => {
                  const maxCount = Math.max(...performance.last30Days.map(d => d.count));
                  const height = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
                  return (
                    <div
                      key={index}
                      title={`${day.date}: ${day.count} leads`}
                      style={{
                        flex: 1,
                        height: `${height}%`,
                        backgroundColor: '#1976d2',
                        borderRadius: '2px 2px 0 0',
                        minHeight: day.count > 0 ? '2px' : '0'
                      }}
                    />
                  );
                })}
              </div>
              <div style={{ fontSize: '12px', color: '#666', marginTop: '5px', textAlign: 'center' }}>
                Daily lead activity (last 30 days)
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, color = '#333' }) {
  return (
    <div style={{
      padding: '20px',
      border: '1px solid #ddd',
      borderRadius: '8px',
      textAlign: 'center'
    }}>
      <div style={{ fontSize: '32px', fontWeight: 'bold', color, marginBottom: '5px' }}>
        {value}
      </div>
      <div style={{ color: '#666', fontSize: '14px' }}>{title}</div>
    </div>
  );
}

export default Analytics;
