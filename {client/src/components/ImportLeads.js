import React, { useState } from 'react';
import { api } from '../services/api';

function ImportLeads({ onImportSuccess }) {
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'text/csv') {
      setFile(selectedFile);
      setError(null);
      setResult(null);
    } else {
      setFile(null);
      setError('Please select a valid CSV file');
    }
  };

  const handleImport = async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    try {
      setImporting(true);
      setError(null);
      setResult(null);

      const formData = new FormData();
      formData.append('file', file);

      const response = await api.post('/import/leads/csv', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setResult(response.data);
      setFile(null);
      
      // Reset file input
      const fileInput = document.getElementById('csv-file-input');
      if (fileInput) fileInput.value = '';

      // Notify parent component
      if (onImportSuccess) {
        onImportSuccess(response.data);
      }
    } catch (err) {
      console.error('Import error:', err);
      setError(err.response?.data?.message || 'Import failed');
      if (err.response?.data?.errors) {
        setResult({ errors: err.response.data.errors });
      }
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      const response = await api.get('/import/template/csv', {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'leads-import-template.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Template download error:', err);
      setError('Failed to download template');
    }
  };

  return (
    <div className="import-leads" style={{
      padding: '20px',
      border: '1px solid #ddd',
      borderRadius: '8px',
      marginTop: '20px'
    }}>
      <h3>Import Leads from CSV</h3>
      
      <div style={{ marginTop: '15px' }}>
        <p style={{ color: '#666', marginBottom: '10px' }}>
          Upload a CSV file to bulk import leads. Use our template to ensure proper formatting.
        </p>

        <button
          onClick={downloadTemplate}
          style={{
            padding: '8px 16px',
            backgroundColor: '#f5f5f5',
            border: '1px solid #ddd',
            borderRadius: '4px',
            cursor: 'pointer',
            marginBottom: '15px'
          }}
        >
          📥 Download CSV Template
        </button>

        <div style={{ marginTop: '15px' }}>
          <label style={{ display: 'block', marginBottom: '10px' }}>
            <strong>Select CSV File:</strong>
          </label>
          <input
            id="csv-file-input"
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            style={{
              display: 'block',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              width: '100%',
              maxWidth: '400px'
            }}
          />
          {file && (
            <div style={{ marginTop: '5px', fontSize: '14px', color: '#666' }}>
              Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
            </div>
          )}
        </div>

        <button
          onClick={handleImport}
          disabled={!file || importing}
          style={{
            marginTop: '15px',
            padding: '10px 20px',
            backgroundColor: '#4caf50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: !file || importing ? 'not-allowed' : 'pointer',
            opacity: !file || importing ? 0.6 : 1
          }}
        >
          {importing ? 'Importing...' : 'Import Leads'}
        </button>

        {error && (
          <div style={{
            marginTop: '15px',
            padding: '10px',
            borderRadius: '4px',
            backgroundColor: '#ffebee',
            color: '#c62828'
          }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        {result && (
          <div style={{
            marginTop: '15px',
            padding: '15px',
            borderRadius: '4px',
            backgroundColor: result.errors && result.errors.length > 0 ? '#fff3e0' : '#e8f5e9',
            color: result.errors && result.errors.length > 0 ? '#e65100' : '#2e7d32'
          }}>
            <h4 style={{ marginTop: 0 }}>Import Results</h4>
            <ul style={{ marginBottom: 0, paddingLeft: '20px' }}>
              <li><strong>Imported:</strong> {result.imported || 0} leads</li>
              <li><strong>Skipped:</strong> {result.skipped || 0} duplicates</li>
              {result.errors && result.errors.length > 0 && (
                <li><strong>Errors:</strong> {result.errors.length}</li>
              )}
            </ul>
            
            {result.errors && result.errors.length > 0 && (
              <div style={{ marginTop: '15px' }}>
                <strong>Error Details:</strong>
                <div style={{
                  maxHeight: '200px',
                  overflowY: 'auto',
                  backgroundColor: 'white',
                  padding: '10px',
                  borderRadius: '4px',
                  marginTop: '5px',
                  fontSize: '12px'
                }}>
                  {result.errors.slice(0, 20).map((err, idx) => (
                    <div key={idx} style={{ marginBottom: '5px' }}>
                      Line {err.line}: {err.error}
                    </div>
                  ))}
                  {result.errors.length > 20 && (
                    <div style={{ marginTop: '5px', fontStyle: 'italic' }}>
                      ... and {result.errors.length - 20} more errors
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ImportLeads;
