import React from 'react';

function LeadTable({ leads, loading }) {
  const getScoreColor = (score, classification) => {
    switch (classification) {
      case 'hot': return '#ff4444';
      case 'warm': return '#ff8800';
      case 'cold': return '#4488ff';
      default: return '#888888';
    }
  };

  const getClassificationEmoji = (classification) => {
    switch (classification) {
      case 'hot': return '🔥';
      case 'warm': return '⚡';
      case 'cold': return '❄️';
      default: return '💤';
    }
  };

  if (loading) {
    return (
      <div className="lead-table-loading">
        <div className="spinner"></div>
        <p>Loading leads...</p>
      </div>
    );
  }

  if (!leads || leads.length === 0) {
    return (
      <div className="lead-table-empty">
        <h3>No leads found</h3>
        <p>Start by scraping some companies to see your leads here.</p>
      </div>
    );
  }

  return (
    <div className="lead-table">
      <table>
        <thead>
          <tr>
            <th>Company</th>
            <th>Score</th>
            <th>Classification</th>
            <th>Technologies</th>
            <th>Added</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead._id}>
              <td>
                <div className="company-info">
                  <strong>{lead.company.name}</strong>
                  <div className="domain">{lead.company.domain}</div>
                  <div className="industry">{lead.company.industry}</div>
                </div>
              </td>
              <td>
                <div 
                  className="score-badge"
                  style={{ 
                    backgroundColor: getScoreColor(
                      lead.scoring?.totalScore, 
                      lead.scoring?.classification
                    )
                  }}
                >
                  {lead.scoring?.totalScore || 'N/A'}
                </div>
              </td>
              <td>
                <div className="classification">
                  {getClassificationEmoji(lead.scoring?.classification)}
                  <span className={`classification-text ${lead.scoring?.classification}`}>
                    {lead.scoring?.classification || 'unscored'}
                  </span>
                </div>
              </td>
              <td>
                <div className="tech-stack">
                  {(lead.technologies || []).slice(0, 3).map((tech, index) => (
                    <span key={index} className="tech-tag">{tech}</span>
                  ))}
                  {lead.technologies && lead.technologies.length > 3 && (
                    <span className="tech-more">+{lead.technologies.length - 3}</span>
                  )}
                </div>
              </td>
              <td>
                <div className="date">
                  {new Date(lead.createdAt).toLocaleDateString()}
                </div>
              </td>
              <td>
                <div className="actions">
                  <button 
                    className="action-btn view"
                    onClick={() => console.log('View lead', lead._id)}
                  >
                    👁️
                  </button>
                  <button 
                    className="action-btn export"
                    onClick={() => console.log('Export lead', lead._id)}
                  >
                    📤
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default LeadTable;
