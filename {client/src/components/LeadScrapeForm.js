import React, { useState } from 'react';
import axios from 'axios';

function LeadScrapeForm({ onLeadCreated }) {
  const [formData, setFormData] = useState({
    domain: '',
    companyName: '',
    industry: 'technology',
    companySize: 'medium'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Step 1: Scrape company data
      const scrapeResponse = await axios.post(
        '/api/scraping/company',
        { domain: formData.domain },
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      // Step 2: Create lead with scraped data
      const leadData = {
        company: {
          name: formData.companyName || scrapeResponse.data.basicInfo?.title || formData.domain,
          domain: formData.domain,
          industry: formData.industry,
          companySize: formData.companySize
        },
        technologies: scrapeResponse.data.technologies || [],
        signals: scrapeResponse.data.signals || []
      };

      const leadResponse = await axios.post(
        '/api/leads',
        leadData,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      // Reset form and notify parent
      setFormData({ domain: '', companyName: '', industry: 'technology', companySize: 'medium' });
      if (onLeadCreated) {
        onLeadCreated(leadResponse.data);
      }

      alert(`Lead created successfully! Score: ${leadResponse.data.scoring?.totalScore || 'N/A'}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to scrape and create lead');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lead-scrape-form">
      <h3>🕷️ Scrape New Lead</h3>
      
      {error && <div className="error-message">{error}</div>}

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
            />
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
            >
              <option value="startup">Startup</option>
              <option value="small">Small (1-50)</option>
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
          {loading ? '🔄 Scraping...' : '🕷️ Scrape & Score Lead'}
        </button>
      </form>
    </div>
  );
}

export default LeadScrapeForm;
