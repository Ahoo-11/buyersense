import React from 'react';
import { Link } from 'react-router-dom';

function Landing() {
  return (
    <div className="landing">
      <div className="hero">
        <div className="hero-content">
          <h1>BuyerSense</h1>
          <p>AI-powered lead generation and buyer intent detection platform</p>
          <p>Identify high-value prospects before your competitors do</p>
          <div style={{ marginTop: '2rem' }}>
            <Link to="/dashboard" className="cta-button" style={{ marginRight: '1rem' }}>
              Try Dashboard
            </Link>
            <Link to="/pricing" className="cta-button">
              View Pricing
            </Link>
          </div>
        </div>
      </div>
      
      <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '2rem' }}>Key Features</h2>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '2rem',
          maxWidth: '1000px',
          margin: '0 auto'
        }}>
          <div>
            <h3>🎯 Lead Scoring Engine</h3>
            <p>Advanced AI algorithms score leads based on company size, industry, technology stack, and buying signals.</p>
          </div>
          <div>
            <h3>🕸️ Web Scraping API</h3>
            <p>Automatically gather company information, job postings, and technology stacks from public sources.</p>
          </div>
          <div>
            <h3>📊 Real-time Dashboard</h3>
            <p>Visualize your lead pipeline with intuitive charts and actionable insights.</p>
          </div>
          <div>
            <h3>💳 Flexible Pricing</h3>
            <p>Scalable pricing plans from startups to enterprise. Pay only for what you use.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Landing;
