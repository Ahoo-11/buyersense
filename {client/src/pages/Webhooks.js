import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/Webhooks.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function Webhooks() {
  const [webhooks, setWebhooks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    events: [],
    secret: '',
    platform: 'generic'
  });
  const [testing, setTesting] = useState(null);
  const [testResult, setTestResult] = useState(null);

  const availableEvents = [
    { value: 'lead.created', label: 'New Lead Created' },
    { value: 'signals.high_intent', label: 'High Intent Signals Detected' },
    { value: 'lead.score_updated', label: 'Lead Score Updated' },
    { value: 'leads.bulk_import', label: 'Bulk Import Completed' },
    { value: 'enrichment.complete', label: 'Enrichment Completed' }
  ];

  const platforms = [
    { value: 'generic', label: 'Generic HTTP' },
    { value: 'slack', label: 'Slack' },
    { value: 'discord', label: 'Discord' },
    { value: 'zapier', label: 'Zapier' },
    { value: 'make', label: 'Make (Integromat)' }
  ];

  useEffect(() => {
    loadWebhooks();
  }, []);

  const loadWebhooks = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/webhooks`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWebhooks(res.data.webhooks || []);
    } catch (error) {
      console.error('Failed to load webhooks:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/webhooks`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowForm(false);
      setFormData({ name: '', url: '', events: [], secret: '', platform: 'generic' });
      loadWebhooks();
    } catch (error) {
      alert('Failed to create webhook: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this webhook?')) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/webhooks/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      loadWebhooks();
    } catch (error) {
      alert('Failed to delete webhook: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleTest = async (webhook) => {
    setTesting(webhook._id);
    setTestResult(null);
    
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_URL}/webhooks/${webhook._id}/test`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTestResult({ success: true, message: 'Test webhook sent successfully!' });
    } catch (error) {
      setTestResult({ 
        success: false, 
        message: error.response?.data?.message || error.message 
      });
    } finally {
      setTesting(null);
    }
  };

  const handleEventToggle = (eventValue) => {
    setFormData(prev => ({
      ...prev,
      events: prev.events.includes(eventValue)
        ? prev.events.filter(e => e !== eventValue)
        : [...prev.events, eventValue]
    }));
  };

  return (
    <div className="webhooks-page">
      <div className="webhooks-header">
        <h1>🔔 Webhook Integrations</h1>
        <p className="subtitle">Connect BuyerSense to external tools via webhooks</p>
      </div>

      <div className="webhooks-actions">
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ Add Webhook'}
        </button>
      </div>

      {showForm && (
        <div className="webhook-form-card">
          <h2>Create New Webhook</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="My Slack Webhook"
                required
              />
            </div>

            <div className="form-group">
              <label>Platform</label>
              <select
                value={formData.platform}
                onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
              >
                {platforms.map(p => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Webhook URL</label>
              <input
                type="url"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="https://hooks.slack.com/services/..."
                required
              />
              <small className="help-text">
                {formData.platform === 'slack' && 'Get your webhook URL from Slack App Settings → Incoming Webhooks'}
                {formData.platform === 'discord' && 'Get from Discord Server Settings → Integrations → Webhooks'}
                {formData.platform === 'generic' && 'Any HTTP endpoint that accepts POST requests'}
              </small>
            </div>

            <div className="form-group">
              <label>Events to Subscribe</label>
              <div className="event-checkboxes">
                {availableEvents.map(event => (
                  <label key={event.value} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.events.includes(event.value)}
                      onChange={() => handleEventToggle(event.value)}
                    />
                    <span>{event.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Secret (Optional)</label>
              <input
                type="password"
                value={formData.secret}
                onChange={(e) => setFormData({ ...formData, secret: e.target.value })}
                placeholder="Leave empty to auto-generate"
              />
              <small className="help-text">
                Used for HMAC signature verification. Auto-generated if left empty.
              </small>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary">Create Webhook</button>
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="webhooks-list">
        {webhooks.length === 0 && !showForm && (
          <div className="empty-state">
            <p>🔌 No webhooks configured yet</p>
            <p className="text-muted">Add your first webhook to start receiving real-time notifications</p>
          </div>
        )}

        {webhooks.map(webhook => (
          <div key={webhook._id} className="webhook-card">
            <div className="webhook-header">
              <div>
                <h3>{webhook.name}</h3>
                <span className="platform-badge">{webhook.platform}</span>
              </div>
              <div className="webhook-actions">
                <button 
                  className="btn-test"
                  onClick={() => handleTest(webhook)}
                  disabled={testing === webhook._id}
                >
                  {testing === webhook._id ? 'Testing...' : 'Test'}
                </button>
                <button 
                  className="btn-delete"
                  onClick={() => handleDelete(webhook._id)}
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="webhook-details">
              <div className="detail-row">
                <span className="label">URL:</span>
                <code className="url-display">{webhook.url}</code>
              </div>
              
              <div className="detail-row">
                <span className="label">Events:</span>
                <div className="event-tags">
                  {webhook.events.map(event => (
                    <span key={event} className="event-tag">{event}</span>
                  ))}
                </div>
              </div>

              {webhook.lastTriggered && (
                <div className="detail-row">
                  <span className="label">Last Triggered:</span>
                  <span>{new Date(webhook.lastTriggered).toLocaleString()}</span>
                </div>
              )}

              {webhook.stats && (
                <div className="webhook-stats">
                  <div className="stat">
                    <span className="stat-value">{webhook.stats.totalDeliveries || 0}</span>
                    <span className="stat-label">Total</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value success">{webhook.stats.successful || 0}</span>
                    <span className="stat-label">Success</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value error">{webhook.stats.failed || 0}</span>
                    <span className="stat-label">Failed</span>
                  </div>
                </div>
              )}
            </div>

            {testResult && testing === null && (
              <div className={`test-result ${testResult.success ? 'success' : 'error'}`}>
                {testResult.message}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="webhooks-help">
        <h3>📖 How to Use Webhooks</h3>
        <div className="help-grid">
          <div className="help-card">
            <h4>1. Choose Your Platform</h4>
            <p>Select Slack, Discord, or generic HTTP for custom integrations.</p>
          </div>
          <div className="help-card">
            <h4>2. Configure Events</h4>
            <p>Subscribe to the events you care about (new leads, high intent signals, etc.)</p>
          </div>
          <div className="help-card">
            <h4>3. Test It</h4>
            <p>Use the "Test" button to verify your webhook is working correctly.</p>
          </div>
          <div className="help-card">
            <h4>4. Monitor Deliveries</h4>
            <p>Track webhook delivery stats and troubleshoot failures.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
