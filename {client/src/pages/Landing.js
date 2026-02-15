import React from 'react';
import { Link } from 'react-router-dom';

function Landing() {
  return (
    <div className="landing">
      {/* Hero Section */}
      <div className="hero">
        <div className="hero-content">
          <div className="hero-badge">🚀 Stop Wasting Time on Cold Leads</div>
          <h1 className="hero-title">
            Find Buyers Who Are <span className="highlight">Already Looking</span>
          </h1>
          <p className="hero-subtitle">
            BuyerSense identifies prospects actively researching solutions like yours—RIGHT NOW. 
            No more cold outreach. No more guessing. Just qualified buyers ready to talk.
          </p>
          
          <div className="hero-cta">
            <Link to="/dashboard" className="cta-button cta-primary">
              Start Free Trial →
            </Link>
            <Link to="/pricing" className="cta-button cta-secondary">
              View Pricing
            </Link>
          </div>
          
          <div className="hero-proof">
            ✅ No credit card required · ✅ 50 free qualified leads · ✅ Setup in 5 minutes
          </div>
        </div>
      </div>

      {/* Problem Section */}
      <section className="problem-section">
        <div className="container">
          <h2 className="section-title">The Lead Gen Industry Has A Problem</h2>
          <div className="problem-grid">
            <div className="problem-card">
              <div className="problem-icon">📧</div>
              <h3>70% Bounce Rate</h3>
              <p>Most "leads" are scraped emails that don't exist or never check their inbox</p>
            </div>
            <div className="problem-card">
              <div className="problem-icon">❌</div>
              <h3>2% Reply Rate</h3>
              <p>Cold outreach to people who never asked to hear from you gets ignored</p>
            </div>
            <div className="problem-card">
              <div className="problem-icon">💸</div>
              <h3>$2-5 Per Contact</h3>
              <p>You're paying for volume, not quality. Most will never convert</p>
            </div>
            <div className="problem-card">
              <div className="problem-icon">⏰</div>
              <h3>80% Time Wasted</h3>
              <p>Sales teams spend most of their time on people who will never buy</p>
            </div>
          </div>
          
          <div className="problem-quote">
            <p>"Traditional lead gen optimizes for <strong>volume</strong>. We optimize for <strong>readiness</strong>."</p>
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section className="solution-section">
        <div className="container">
          <h2 className="section-title">How BuyerSense Works</h2>
          <p className="section-subtitle">We don't generate leads. We identify buyers.</p>
          
          <div className="solution-steps">
            <div className="step">
              <div className="step-number">1</div>
              <div className="step-content">
                <h3>🔍 Monitor Buyer Signals</h3>
                <p>Our AI scans Reddit, Twitter, Discord, forums, and community discussions where buyers ask for recommendations</p>
                <div className="step-example">
                  <em>"Looking for an alternative to [competitor] - their pricing is insane..."</em>
                </div>
              </div>
            </div>
            
            <div className="step">
              <div className="step-number">2</div>
              <div className="step-content">
                <h3>🎯 Enrich with Contact Data</h3>
                <p>We identify the person, find their email, LinkedIn, and company info—all automatically</p>
                <div className="step-tags">
                  <span>Email</span>
                  <span>LinkedIn</span>
                  <span>Job Title</span>
                  <span>Company</span>
                  <span>Tech Stack</span>
                </div>
              </div>
            </div>
            
            <div className="step">
              <div className="step-number">3</div>
              <div className="step-content">
                <h3>📊 Score Intent & Fit</h3>
                <p>Multi-factor AI algorithm scores each buyer on timing, pain level, budget signals, and company fit</p>
                <div className="step-score">
                  <div className="score-bar hot">
                    <span>🔥 Hot: 94/100</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="step">
              <div className="step-number">4</div>
              <div className="step-content">
                <h3>⚡ Reach Out FAST</h3>
                <p>Get notified instantly when high-intent buyers appear. Reply to their question. Start a conversation.</p>
                <div className="step-cta">
                  Not in 3 months. In 37 minutes.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="features-section">
        <div className="container">
          <h2 className="section-title">Everything You Need to Close More Deals</h2>
          
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🧠</div>
              <h3>AI Lead Scoring</h3>
              <p>Multi-factor algorithm analyzes company size, tech stack, buying signals, and engagement to prioritize your hottest prospects</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">🔔</div>
              <h3>Real-Time Alerts</h3>
              <p>Get notified the moment a qualified buyer shows intent. Email + Slack + webhook integration</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">🕸️</div>
              <h3>Auto-Enrichment</h3>
              <p>Automatically scrape company data, job postings, tech stacks, and social profiles—no manual research needed</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">📊</div>
              <h3>Analytics Dashboard</h3>
              <p>Track conversion funnels, lead distribution, and performance metrics to optimize your sales process</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">📥</div>
              <h3>Export Anywhere</h3>
              <p>CSV/JSON export to your CRM. Or use our API to build custom integrations with Salesforce, HubSpot, and more</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">🔒</div>
              <h3>Enterprise Security</h3>
              <p>SOC 2 compliance, data encryption, and GDPR-ready. Your data stays private and secure</p>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="proof-section">
        <div className="container">
          <h2 className="section-title">Results That Speak for Themselves</h2>
          
          <div className="stats-grid">
            <div className="stat">
              <div className="stat-number">4x</div>
              <div className="stat-label">Higher Conversion vs Cold Outbound</div>
            </div>
            <div className="stat">
              <div className="stat-number">&lt;24h</div>
              <div className="stat-label">Time to First Qualified Lead</div>
            </div>
            <div className="stat">
              <div className="stat-number">10x</div>
              <div className="stat-label">Better Email Reply Rates</div>
            </div>
            <div className="stat">
              <div className="stat-number">2-3wk</div>
              <div className="stat-label">Faster Deal Closing Time</div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Teaser */}
      <section className="pricing-teaser">
        <div className="container">
          <h2 className="section-title">Pricing That Actually Makes Sense</h2>
          <p className="section-subtitle">No annual contracts. No seat minimums. No enterprise sales calls.</p>
          
          <div className="pricing-preview">
            <div className="price-card">
              <div className="price-tier">Starter</div>
              <div className="price-amount">$297<span>/mo</span></div>
              <div className="price-desc">100 qualified leads/month</div>
            </div>
            <div className="price-card featured">
              <div className="price-badge">Most Popular</div>
              <div className="price-tier">Professional</div>
              <div className="price-amount">$797<span>/mo</span></div>
              <div className="price-desc">500 qualified leads/month</div>
            </div>
            <div className="price-card">
              <div className="price-tier">Enterprise</div>
              <div className="price-amount">$1,997<span>/mo</span></div>
              <div className="price-desc">2,000 qualified leads/month</div>
            </div>
          </div>
          
          <div className="pricing-cta">
            <Link to="/pricing" className="cta-button cta-primary">
              View Full Pricing →
            </Link>
          </div>
          
          <div className="pricing-comparison">
            <p><strong>Current lead gen spend:</strong> $10k/month @ 2% conversion</p>
            <p><strong>With BuyerSense:</strong> $797/month @ 10-15% conversion</p>
            <p className="comparison-result">Save $9,203/month. Close more deals. Math is simple.</p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="final-cta">
        <div className="container">
          <h2 className="cta-title">Stop Chasing Cold Leads. Start Talking to Buyers.</h2>
          <p className="cta-subtitle">Join the growing number of B2B companies using buyer identification to close deals faster.</p>
          
          <div className="cta-actions">
            <Link to="/dashboard" className="cta-button cta-primary cta-large">
              Start Your Free Trial →
            </Link>
          </div>
          
          <div className="cta-proof">
            ✅ 50 free qualified leads · ✅ No credit card required · ✅ Cancel anytime
          </div>
        </div>
      </section>
    </div>
  );
}

export default Landing;
