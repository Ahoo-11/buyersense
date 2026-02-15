import React, { useState } from 'react';
import { api } from '../services/api';

function ExportLeads() {
  const [format, setFormat] = useState('csv');
  const [filters, setFilters] = useState({
    status: '',
    minScore: '',
    maxScore: ''
  });
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState(null);

  const handleExport = async () => {
    try {
      setExporting(true);
      setMessage(null);

      // Build query params
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.minScore) params.append('minScore', filters.minScore);
      if (filters.maxScore) params.append('maxScore', filters.maxScore);

      const endpoint = format === 'csv' 
        ? `/export/leads/csv?${params.toString()}`
        : `/export/leads/json?${params.toString()}`;

      const response = await api.get(endpoint, {
        responseType: format === 'csv' ? 'blob' : 'json'
      });

      if (format === 'csv') {
        // Download CSV file
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `leads-export-${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        
        setMessage({ type: 'success', text: 'CSV exported successfully!' });
      } else {
        // Download JSON file
        const dataStr = JSON.stringify(response.data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = window.URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `leads-export-${Date.now()}.json`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        
        setMessage({ type: 'success', text: 'JSON exported successfully!' });
      }
    } catch (err) {
      console.error('Export error:', err);
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Export failed'
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="export-leads" style={{
      padding: '20px',
      border: '1px solid #ddd',
      borderRadius: '8px',
      marginTop: '20px'
    }}>
      <h3>Export Leads</h3>
      
      <div style={{ marginTop: '15px' }}>
        <label style={{ display: 'block', marginBottom: '10px' }}>
          <strong>Format:</strong>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            style={{
              marginLeft: '10px',
              padding: '5px',
              borderRadius: '4px',
              border: '1px solid #ddd'
            }}
          >
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </select>
        </label>

        <div style={{ marginTop: '15px' }}>
          <strong>Filters (optional):</strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', marginTop: '10px' }}>
            <label>
              Status:
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: '5px',
                  padding: '5px',
                  borderRadius: '4px',
                  border: '1px solid #ddd'
                }}
              >
                <option value="">All</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="converted">Converted</option>
                <option value="lost">Lost</option>
              </select>
            </label>

            <label>
              Min Score:
              <input
                type="number"
                min="0"
                max="100"
                value={filters.minScore}
                onChange={(e) => setFilters({ ...filters, minScore: e.target.value })}
                placeholder="0"
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: '5px',
                  padding: '5px',
                  borderRadius: '4px',
                  border: '1px solid #ddd'
                }}
              />
            </label>

            <label>
              Max Score:
              <input
                type="number"
                min="0"
                max="100"
                value={filters.maxScore}
                onChange={(e) => setFilters({ ...filters, maxScore: e.target.value })}
                placeholder="100"
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: '5px',
                  padding: '5px',
                  borderRadius: '4px',
                  border: '1px solid #ddd'
                }}
              />
            </label>
          </div>
        </div>

        <button
          onClick={handleExport}
          disabled={exporting}
          style={{
            marginTop: '15px',
            padding: '10px 20px',
            backgroundColor: '#1976d2',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: exporting ? 'not-allowed' : 'pointer',
            opacity: exporting ? 0.6 : 1
          }}
        >
          {exporting ? 'Exporting...' : `Export as ${format.toUpperCase()}`}
        </button>

        {message && (
          <div style={{
            marginTop: '15px',
            padding: '10px',
            borderRadius: '4px',
            backgroundColor: message.type === 'success' ? '#e8f5e9' : '#ffebee',
            color: message.type === 'success' ? '#2e7d32' : '#c62828'
          }}>
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
}

export default ExportLeads;
