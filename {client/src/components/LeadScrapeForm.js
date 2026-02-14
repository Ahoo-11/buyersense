import React, { useState } from 'react';
import { scrapingAPI, leadsAPI } from '../services/api';

function LeadScrapeForm({ onLeadCreated }) {
  const [formData, setFormData] = useState({
    domain: '',
    companyName: '',
    industry: 'technology',
    companySize: 'medium'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      // Step 1: Scrape company data
      const scrapeResponse = await scrapingAPI.scrapeCompany(formData.domain);

      // Step 2: Create lead with scraped data
      const leadData = {
        company: {
          name: formData.companyName || scrapeResponse.data?.basicInfo?.title || formData.domain,
          domain: formData.domain,
          industry: formData.industry,
          companySize: formData.companySize,
          website: `https://${formData.domain}`
        },
        technologies: scrapeResponse.data?.technologies || [],
        signals: scrapeResponse.data?.signals || [],
        socialProfiles: scrapeResponse.data?.socialProfiles || {},
        contact: {
          email: scrapeResponse.data?.contact?.email || '',
          phone: scrapeResponse.data?.contact?.phone || ''
        }
      };

      const leadResponse = await leadsAPI.createLead(leadData);

      // Success!
      const score = leadResponse.data?.scoring?.totalScore || leadResponse.scoring?.totalScore || 'N/A';
      const classification = leadResponse.data?.scoring?.classification || leadResponse.scoring?.classification || 'unknown';
      
      setSuccess(`✅ Lead created! Score: ${score}/100 (${classification})`);
      
      // Reset form
      setFormData({ 
        domain: '', 
        companyName: '', 
        industry: 'technology', 
        companySize: 'medium' 
      });
      
      // Notify parent component
      if (onLeadCreated) {
        onLeadCreated(leadResponse.data || leadResponse);
      }
    } catch (err) {
      console.error('Scrape error:', err);
      setError(err.message || 'Failed to scrape and create lead. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lead-scrape-form">
      <h3>🕷️ Scrape New Lead</h3>
      
      {error && (
        <div className="alert alert-error">
          ⚠️ {error}
        </div>
      )}
      
      {success && (
        <div className="alert alert-success">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="domain">Company Domain *</label>
            <input
              type="text"
              id="domain"
              name="domain"
              value={formData.domain}
              onChange={handleChange}
              placeholder="example.com"
              required
              disabled={loading}
            />
            <small>Enter without "https://" or "www"</small>
          </div>

          <div className="form-group">
            <label htmlFor="companyName">Company Name (optional)</label>
            <input
              type="text"
              id="companyName"
              name="companyName"
              value={formData.companyName}
              onChange={handleChange}
              placeholder="Will be auto-detected if empty"
              disabled={loading}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="industry">Industry</label>
            <select
              id="industry"
              name="industry"
              value={formData.industry}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="technology">Technology</option>
              <option value="saas">SaaS</option>
              <option value="finance">Finance</option>
              <option value="healthcare">Healthcare</option>
              <option value="e-commerce">E-commerce</option>
              <option value="manufacturing">Manufacturing</option>
              <option value="consulting">Consulting</option>
              <option value="education">Education</option>
              <option value="retail">Retail</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="companySize">Company Size</label>
            <select
              id="companySize"
              name="companySize"
              value={formData.companySize}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="startup">Startup (1-10)</option>
              <option value="small">Small (11-50)</option>
              <option value="medium">Medium (51-200)</option>
              <option value="large">Large (201-1000)</option>
              <option value="enterprise">Enterprise (1000+)</option>
            </select>
          </div>
        </div>

        <button 
          type="submit" 
          className="scrape-button"
          disabled={loading || !formData.domain}
        >
          {loading ? '🔄 Scraping & Analyzing...' : '🕷️ Scrape & Score Lead'}
        </button>
        
        {loading && (
          <div className="loading-info">
            <p>⏳ This may take 5-10 seconds. Please wait...</p>
          </div>
        )}
      </form>
    </div>
  );
}

export default LeadScrapeForm;
