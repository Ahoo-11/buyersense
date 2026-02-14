import React, { useState, useEffect } from 'react';
import axios from 'axios';
import LeadScrapeForm from '../components/LeadScrapeForm';
import LeadTable from '../components/LeadTable';

function Dashboard() {
  const [leads, setLeads] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Mock data for demo - replace with real API calls when backend is ready
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay
      
      const mockLeads = [
        {
          _id: '1',
          company: { name: 'TechCorp Inc', domain: 'techcorp.com', industry: 'technology' },
          scoring: { totalScore: 85, classification: 'hot' },
          technologies: ['React', 'Node.js', 'AWS', 'Kubernetes'],
          createdAt: new Date().toISOString()
        },
        {
          _id: '2', 
          company: { name: 'StartupXYZ', domain: 'startupxyz.io', industry: 'saas' },
          scoring: { totalScore: 72, classification: 'warm' },
          technologies: ['Python', 'Django', 'PostgreSQL', 'Redis'],
          createdAt: new Date(Date.now() - 24*60*60*1000).toISOString()
        },
        {
          _id: '3',
          company: { name: 'BigEnterprise LLC', domain: 'bigenterprise.com', industry: 'finance' },
          scoring: { totalScore: 45, classification: 'cold' },
          technologies: ['Java', 'Spring', 'Oracle'],
          createdAt: new Date(Date.now() - 2*24*60*60*1000).toISOString()
        },
        {
          _id: '4',
          company: { name: 'InnovaCorp', domain: 'innovacorp.com', industry: 'healthcare' },
          scoring: { totalScore: 91, classification: 'hot' },
          technologies: ['React', 'GraphQL', 'AWS', 'Docker', 'Stripe'],
          createdAt: new Date(Date.now() - 3*24*60*60*1000).toISOString()
        }
      ];

      const mockAnalytics = {
        summary: {
          totalLeads: mockLeads.length,
          hotLeads: mockLeads.filter(l => l.scoring.classification === 'hot').length,
          warmLeads: mockLeads.filter(l => l.scoring.classification === 'warm').length,
          coldLeads: mockLeads.filter(l => l.scoring.classification === 'cold').length,
          unqualifiedLeads: mockLeads.filter(l => l.scoring.classification === 'unqualified').length,
          averageScore: Math.round(
            mockLeads.reduce((sum, l) => sum + l.scoring.totalScore, 0) / mockLeads.length
          )
        }
      };

      setLeads(mockLeads);
      setAnalytics(mockAnalytics);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLeadCreated = (newLead) => {
    setLeads(prevLeads => [newLead, ...prevLeads]);
    fetchDashboardData(); // Refresh analytics
  };

  const renderOverview = () => (
    <div className="overview-tab">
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

      <div className="recent-leads">
        <h3>🚀 Recent High-Value Leads</h3>
        <LeadTable 
          leads={leads.filter(l => l.scoring.totalScore >= 70).slice(0, 3)} 
          loading={loading} 
        />
      </div>
    </div>
  );

  const renderLeads = () => (
    <div className="leads-tab">
      <LeadTable leads={leads} loading={loading} />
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
        </ul>
      </div>
    </div>
  );

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>🎯 BuyerSense Dashboard</h1>
        <div className="user-info">
          Welcome back, {user.name || 'User'}!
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
          📋 All Leads
        </button>
        <button 
          className={`tab-btn ${activeTab === 'scraping' ? 'active' : ''}`}
          onClick={() => setActiveTab('scraping')}
        >
          🕷️ Scrape Leads
        </button>
      </div>

      <div className="dashboard-content">
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'leads' && renderLeads()}
        {activeTab === 'scraping' && renderScraping()}
      </div>
    </div>
  );
}

export default Dashboard;
