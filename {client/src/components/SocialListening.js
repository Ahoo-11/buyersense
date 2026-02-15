import React, { useState } from 'react';
import axios from 'axios';

function SocialListening() {
  const [signals, setSignals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [platform, setPlatform] = useState('all');
  const [keywords, setKeywords] = useState('');
  const [subreddits, setSubreddits] = useState('saas,startups,entrepreneur');

  const scanForBuyers = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      
      if (keywords) {
        params.append('keywords', keywords);
      }
      
      if (platform === 'reddit' || platform === 'all') {
        params.append('subreddits', subreddits);
      }
      
      const endpoint = platform === 'all' 
        ? '/api/social/all'
        : `/api/social/${platform}`;
      
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${endpoint}?${params}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      setSignals(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Error scanning social platforms');
    } finally {
      setLoading(false);
    }
  };

  const getIntentBadge = (score) => {
    if (score >= 90) return { label: '🔥 Hot', className: 'badge-hot' };
    if (score >= 70) return { label: '⚡ Warm', className: 'badge-warm' };
    if (score >= 50) return { label: '👀 Lukewarm', className: 'badge-lukewarm' };
    return { label: '❄️ Cold', className: 'badge-cold' };
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    
    if (diffHours === 0) {
      return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <div className="social-listening-container">
      <div className="social-header">
        <h2>🔍 Social Listening - Find Buyers in Real-Time</h2>
        <p>Monitor Reddit, Twitter, and Discord for people actively searching for solutions like yours</p>
      </div>

      <div className="social-controls">
        <div className="control-group">
          <label>Platform</label>
          <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
            <option value="all">All Platforms</option>
            <option value="reddit">Reddit Only</option>
            <option value="twitter">Twitter Only</option>
          </select>
        </div>

        {(platform === 'reddit' || platform === 'all') && (
          <div className="control-group">
            <label>Subreddits (comma-separated)</label>
            <input
              type="text"
              value={subreddits}
              onChange={(e) => setSubreddits(e.target.value)}
              placeholder="saas,startups,entrepreneur"
            />
          </div>
        )}

        <div className="control-group">
          <label>Custom Keywords (optional)</label>
          <input
            type="text"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="alternative to, looking for, recommendation"
          />
        </div>

        <button 
          onClick={scanForBuyers} 
          disabled={loading}
          className="scan-button"
        >
          {loading ? '🔄 Scanning...' : '🔍 Scan for Buyers'}
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {signals.length === 0 && !loading && !error && (
        <div className="empty-state">
          <p>👆 Click "Scan for Buyers" to find prospects actively searching for solutions</p>
          <div className="demo-note">
            <strong>💡 Demo Mode:</strong> Without API keys configured, you'll see sample data. 
            Set up Reddit/Twitter API keys in your .env file to enable real-time monitoring.
          </div>
        </div>
      )}

      {signals.length > 0 && (
        <div className="signals-list">
          <div className="signals-header">
            <h3>Found {signals.length} Buyer Signal{signals.length !== 1 ? 's' : ''}</h3>
            <p>Sorted by intent score (highest first)</p>
          </div>

          {signals.map((signal, index) => {
            const badge = getIntentBadge(signal.intentScore);
            return (
              <div key={index} className="signal-card">
                <div className="signal-header-row">
                  <div className="signal-meta">
                    <span className="platform-badge">{signal.platform}</span>
                    <span className={`intent-badge ${badge.className}`}>
                      {badge.label} ({signal.intentScore}/100)
                    </span>
                    {signal.urgency && <span className="urgency-badge">⚡ Urgent</span>}
                    {signal.budgetMentioned && <span className="budget-badge">💰 Budget</span>}
                  </div>
                  <div className="signal-time">{formatTimestamp(signal.timestamp)}</div>
                </div>

                <div className="signal-content">
                  {signal.title && <h4 className="signal-title">{signal.title}</h4>}
                  <p className="signal-text">{signal.content}</p>
                </div>

                <div className="signal-footer">
                  <div className="signal-author">
                    👤 {signal.author}
                    {signal.subreddit && <span> in r/{signal.subreddit}</span>}
                  </div>
                  <div className="signal-actions">
                    {signal.score !== undefined && (
                      <span className="signal-score">⬆️ {signal.score}</span>
                    )}
                    {signal.likes !== undefined && (
                      <span className="signal-likes">❤️ {signal.likes}</span>
                    )}
                    <a 
                      href={signal.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="view-link"
                    >
                      View Original →
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style jsx>{`
        .social-listening-container {
          padding: 2rem;
          max-width: 1200px;
          margin: 0 auto;
        }

        .social-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .social-header h2 {
          font-size: 2rem;
          margin-bottom: 0.5rem;
          color: #2d3748;
        }

        .social-header p {
          color: #718096;
          font-size: 1.1rem;
        }

        .social-controls {
          background: white;
          padding: 2rem;
          border-radius: 12px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          margin-bottom: 2rem;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1rem;
        }

        .control-group {
          display: flex;
          flex-direction: column;
        }

        .control-group label {
          font-weight: 600;
          margin-bottom: 0.5rem;
          color: #2d3748;
        }

        .control-group input,
        .control-group select {
          padding: 0.75rem;
          border: 2px solid #e2e8f0;
          border-radius: 6px;
          font-size: 1rem;
        }

        .scan-button {
          grid-column: 1 / -1;
          padding: 1rem 2rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 1.1rem;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s;
        }

        .scan-button:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        .scan-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .empty-state {
          text-align: center;
          padding: 3rem;
          background: #f7fafc;
          border-radius: 12px;
          color: #718096;
        }

        .demo-note {
          margin-top: 1.5rem;
          padding: 1rem;
          background: #fff3cd;
          border-left: 4px solid #ffc107;
          border-radius: 6px;
          text-align: left;
        }

        .signals-list {
          margin-top: 2rem;
        }

        .signals-header {
          margin-bottom: 1.5rem;
        }

        .signals-header h3 {
          font-size: 1.5rem;
          color: #2d3748;
          margin-bottom: 0.25rem;
        }

        .signals-header p {
          color: #718096;
        }

        .signal-card {
          background: white;
          border-radius: 12px;
          padding: 1.5rem;
          margin-bottom: 1rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          transition: transform 0.2s;
        }

        .signal-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }

        .signal-header-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .signal-meta {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .platform-badge {
          background: #667eea;
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.85rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .intent-badge {
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.85rem;
          font-weight: 600;
        }

        .badge-hot {
          background: linear-gradient(to right, #f56565, #ed8936);
          color: white;
        }

        .badge-warm {
          background: #ffc107;
          color: #000;
        }

        .badge-lukewarm {
          background: #90cdf4;
          color: #000;
        }

        .badge-cold {
          background: #e2e8f0;
          color: #4a5568;
        }

        .urgency-badge {
          background: #f56565;
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.85rem;
          font-weight: 600;
        }

        .budget-badge {
          background: #48bb78;
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.85rem;
          font-weight: 600;
        }

        .signal-time {
          color: #718096;
          font-size: 0.9rem;
        }

        .signal-content {
          margin-bottom: 1rem;
        }

        .signal-title {
          font-size: 1.2rem;
          color: #2d3748;
          margin-bottom: 0.5rem;
        }

        .signal-text {
          color: #4a5568;
          line-height: 1.6;
        }

        .signal-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 1rem;
          border-top: 1px solid #e2e8f0;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .signal-author {
          color: #718096;
          font-size: 0.9rem;
        }

        .signal-actions {
          display: flex;
          gap: 1rem;
          align-items: center;
        }

        .signal-score,
        .signal-likes {
          color: #718096;
          font-size: 0.9rem;
        }

        .view-link {
          color: #667eea;
          text-decoration: none;
          font-weight: 600;
        }

        .view-link:hover {
          text-decoration: underline;
        }

        .error-message {
          background: #fff5f5;
          border-left: 4px solid #f56565;
          color: #c53030;
          padding: 1rem;
          border-radius: 6px;
          margin-bottom: 1rem;
        }

        @media (max-width: 768px) {
          .social-controls {
            grid-template-columns: 1fr;
          }
          
          .signal-footer {
            flex-direction: column;
            align-items: flex-start;
          }
        }
      `}</style>
    </div>
  );
}

export default SocialListening;
