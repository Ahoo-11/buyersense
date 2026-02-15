const express = require('express');
const router = express.Router();
const Lead = require('../models/Lead');
const auth = require('../middleware/auth');
const { Parser } = require('json2csv');

/**
 * @route   GET /api/export/leads/csv
 * @desc    Export leads to CSV
 * @access  Private
 */
router.get('/leads/csv', auth, async (req, res) => {
  try {
    const { status, minScore, maxScore } = req.query;
    
    // Build query
    const query = { user: req.user.id };
    
    if (status) {
      query.status = status;
    }
    
    if (minScore || maxScore) {
      query['scoring.totalScore'] = {};
      if (minScore) query['scoring.totalScore'].$gte = parseInt(minScore);
      if (maxScore) query['scoring.totalScore'].$lte = parseInt(maxScore);
    }
    
    // Fetch leads
    const leads = await Lead.find(query).sort({ 'scoring.totalScore': -1 });
    
    if (leads.length === 0) {
      return res.status(404).json({ message: 'No leads found to export' });
    }
    
    // Transform data for CSV
    const csvData = leads.map(lead => ({
      'Company Name': lead.companyName,
      'Domain': lead.domain,
      'Industry': lead.industry || 'N/A',
      'Company Size': lead.companySize || 'N/A',
      'Contact Name': lead.contactName || 'N/A',
      'Contact Email': lead.contactEmail || 'N/A',
      'Contact Phone': lead.contactPhone || 'N/A',
      'Total Score': lead.scoring?.totalScore || 0,
      'Classification': lead.scoring?.classification || 'N/A',
      'Priority': lead.scoring?.priority || 'N/A',
      'Status': lead.status,
      'Technologies': lead.enrichment?.technologies?.join(', ') || 'N/A',
      'Job Postings': lead.enrichment?.jobPostings || 0,
      'LinkedIn': lead.enrichment?.socialProfiles?.linkedin || 'N/A',
      'Twitter': lead.enrichment?.socialProfiles?.twitter || 'N/A',
      'Created Date': lead.createdAt?.toISOString().split('T')[0] || 'N/A',
      'Last Updated': lead.updatedAt?.toISOString().split('T')[0] || 'N/A',
    }));
    
    // Convert to CSV
    const parser = new Parser();
    const csv = parser.parse(csvData);
    
    // Set headers for download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="buyersense-leads-${Date.now()}.csv"`);
    
    res.send(csv);
    
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ message: 'Server error during export', error: error.message });
  }
});

/**
 * @route   GET /api/export/leads/json
 * @desc    Export leads to JSON
 * @access  Private
 */
router.get('/leads/json', auth, async (req, res) => {
  try {
    const { status, minScore, maxScore } = req.query;
    
    // Build query
    const query = { user: req.user.id };
    
    if (status) {
      query.status = status;
    }
    
    if (minScore || maxScore) {
      query['scoring.totalScore'] = {};
      if (minScore) query['scoring.totalScore'].$gte = parseInt(minScore);
      if (maxScore) query['scoring.totalScore'].$lte = parseInt(maxScore);
    }
    
    // Fetch leads
    const leads = await Lead.find(query).sort({ 'scoring.totalScore': -1 });
    
    if (leads.length === 0) {
      return res.status(404).json({ message: 'No leads found to export' });
    }
    
    // Set headers for download
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="buyersense-leads-${Date.now()}.json"`);
    
    res.json({
      exportDate: new Date().toISOString(),
      totalLeads: leads.length,
      leads: leads
    });
    
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ message: 'Server error during export', error: error.message });
  }
});

module.exports = router;
