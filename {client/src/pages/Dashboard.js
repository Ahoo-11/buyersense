import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import LeadScrapeForm from '../components/LeadScrapeForm';
import LeadTable from '../components/LeadTable';
import ExportLeads from '../components/ExportLeads';
import ImportLeads from '../components/ImportLeads';
import SocialListening from '../components/SocialListening';
import { leadsAPI, authAPI } from '../services/api';

function Dashboard() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    // Check authentication
    if (!authAPI.isAuthenticated()) {
      navigate('/login');
      return;
    }
    
    fetchDashboardData();
  }, [navigate]);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Fetch all leads
      const response = await leadsAPI.getLeads({ limit: 100 });
      const fetchedLeads = response.data || response.leads || [];
      
      // Calculate analytics from fetched leads
      const analytics = {
        summary: {
          totalLeads: fetchedLeads.length,
          hotLeads: fetchedLeads.filter(l => l.scoring?.classification === 'hot').length,
          warmLeads: fetchedLeads.filter(l => l.scoring?.classification === 'warm').length,
          coldLeads: fetchedLeads.filter(l => l.scoring?.classification === 'cold').length,
          unqualifiedLeads: fetchedLeads.filter(l => l.scoring?.classification === 'unqualified').length,
          averageScore: fetchedLeads.length > 0 
            ? Math.round(fetchedLeads.reduce((sum, l) => sum + (l.scoring?.totalScore || 0), 0) / fetchedLeads.length)
            : 0
        }
      };

      setLeads(fetchedLeads);
      setAnalytics(analytics);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError(error.message || 'Failed to load dashboard data');
      
      // If unauthorized, redirect to login
      if (error.message?.includes('401') || error.message?.includes('Unauthorized')) {
        authAPI.logout();
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLeadCreated = (newLead) => {
    setLeads(prevLeads => [newLead, ...prevLeads]);
    fetchDashboardData(); // Refresh analytics
  };

  const handleImportSuccess = (result) => {
    // Refresh leads after successful import
    fetchDashboardData();
  };

  const handleLogout = () => {
    authAPI.logout();
    navigate('/login');
  };

  const renderOverview = () => (
    <div className="overview-tab">
      {error && (
        <div className="error-banner">
          ⚠️ {error}
          <button onClick={fetchDashboardData}>Retry</button>
        </div>
      )}
      
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-number">{analytics?.summary.totalLeads || 0}</div>
          <div className="stat-label">Total Leads</div>
        </div>
        <div className="stat-card hot">
          <div className="stat-number">{analytics?.summary.hotLeads || 0}</div>
          <div className="stat-label">🔥 Hot Leads</div>
        </div>
        <div className="stat-card warm">
          <div className="stat-number">{analytics?.summary.warmLeads || 0}</div>
          <div className="stat-label">⚡ Warm Leads</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{analytics?.summary.averageScore || 0}</div>
          <div className="stat-label">Avg Score</div>
        </div>
      </div>

      <div style={{ textAlign: 'center', margin: '20px 0' }}>
        <Link to="/analytics" style={{
          padding: '10px 20px',
          backgroundColor: '#1976d2',
          color: 'white',
          textDecoration: 'none',
          borderRadius: '4px',
          display: 'inline-block'
        }}>
          📊 View Full Analytics Dashboard
        </Link>
      </div>

      <div className="recent-leads">
        <h3>🚀 Recent High-Value Leads</h3>
        <LeadTable 
          leads={leads.filter(l => (l.scoring?.totalScore || 0) >= 70).slice(0, 5)} 
          loading={loading}
          onRefresh={fetchDashboardData}
        />
      </div>

      {leads.length === 0 && !loading && (
        <div className="empty-state">
          <h3>👋 Welcome to BuyerSense!</h3>
          <p>You don't have any leads yet. Get started by:</p>
          <ol>
            <li>Click the "🕷️ Scrape Leads" tab to add leads automatically</li>
            <li>Or use "📥 Import/Export" to upload a CSV file</li>
          </ol>
          <div style={{ marginTop: '15px' }}>
            <button onClick={() => setActiveTab('scraping')} className="cta-btn" style={{ marginRight: '10px' }}>
              Start Scraping →
            </button>
            <button onClick={() => setActiveTab('import')} className="cta-btn">
              Import CSV →
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const renderLeads = () => (
    <div className="leads-tab">
      {error && (
        <div className="error-banner">
          ⚠️ {error}
          <button onClick={fetchDashboardData}>Retry</button>
        </div>
      )}
      <LeadTable 
        leads={leads} 
        loading={loading}
        onRefresh={fetchDashboardData}
      />
    </div>
  );

  const renderScraping = () => (
    <div className="scraping-tab">
      <LeadScrapeForm onLeadCreated={handleLeadCreated} />
      
      <div className="scraping-tips">
        <h4>💡 Scraping Tips</h4>
        <ul>
          <li>Enter domains without "www" or "https://" (e.g., "stripe.com")</li>
          <li>Company name will be auto-detected from website if left empty</li>
          <li>Industry and size help improve lead scoring accuracy</li>
          <li>Scraping takes 5-10 seconds per company</li>
          <li>Rate limit: 50 scrapes per hour</li>
        </ul>
      </div>
    </div>
  );

  const renderImportExport = () => (
    <div className="import-export-tab">
      <ImportLeads onImportSuccess={handleImportSuccess} />
      <ExportLeads />
    </div>
  );

  const user = authAPI.getCurrentUser() || {};

  return (
  const renderSocialListening = () => (
    <div className="social-listening-tab">
      <SocialListening />
    </div>
  );

    <div className="dashboard">
      <div className="dashboard-header">
        <h1>🎯 BuyerSense Dashboard</h1>
        <div className="user-info">
          <span>Welcome back, {user.name || 'User'}!</span>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </div>

      <div className="dashboard-nav">
        <button 
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📊 Overview
        </button>
        <button 
          className={`tab-btn ${activeTab === 'leads' ? 'active' : ''}`}
          onClick={() => setActiveTab('leads')}
        >
          📋 All Leads ({leads.length})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'scraping' ? 'active' : ''}`}
          onClick={() => setActiveTab('scraping')}
        >
          🕷️ Scrape Leads
        </button>
        <button 
          className={`tab-btn ${activeTab === 'import' ? 'active' : ''}`}
          onClick={() => setActiveTab('import')}
        >
          📥 Import/Export
        </button>
        <button 
          className={`tab-btn ${activeTab === "social" ? "active" : ""}`}
          onClick={() => setActiveTab("social")}
        >
          🌐 Social Listening
        </button>
      </div>

      <div className="dashboard-content">
        {activeTab === "social" && renderSocialListening()}
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'leads' && renderLeads()}
        {activeTab === 'scraping' && renderScraping()}
        {activeTab === 'import' && renderImportExport()}
      </div>
    </div>
  );
}

export default Dashboard;
