const express = require('express');
const router = express.Router();
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const Lead = require('../models/Lead');
const auth = require('../middleware/auth');
const { scoreLead } = require('../services/leadScoring');

// Configure multer for file uploads
const upload = multer({ dest: 'uploads/' });

/**
 * @route   POST /api/import/leads/csv
 * @desc    Import leads from CSV file
 * @access  Private
 */
router.post('/leads/csv', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    const results = [];
    const errors = [];
    let lineNumber = 0;
    
    // Parse CSV
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (row) => {
        lineNumber++;
        
        try {
          // Map CSV columns to lead fields (flexible column names)
          const leadData = {
            companyName: row['Company Name'] || row['company_name'] || row['Company'],
            domain: row['Domain'] || row['domain'] || row['Website'],
            industry: row['Industry'] || row['industry'],
            companySize: row['Company Size'] || row['company_size'] || row['Size'],
            contactName: row['Contact Name'] || row['contact_name'] || row['Name'],
            contactEmail: row['Contact Email'] || row['contact_email'] || row['Email'],
            contactPhone: row['Contact Phone'] || row['contact_phone'] || row['Phone'],
            source: row['Source'] || row['source'] || 'csv_import',
            user: req.user.id
          };
          
          // Validate required fields
          if (!leadData.companyName || !leadData.domain) {
            errors.push({
              line: lineNumber,
              error: 'Missing required fields (Company Name and Domain)',
              data: row
            });
            return;
          }
          
          // Add buying signals if present
          if (row['Buying Signals'] || row['buying_signals']) {
            const signals = (row['Buying Signals'] || row['buying_signals']).split(',').map(s => s.trim());
            leadData.buyingSignals = signals.map(signal => ({
              signal,
              detectedAt: new Date()
            }));
          }
          
          results.push(leadData);
          
        } catch (error) {
          errors.push({
            line: lineNumber,
            error: error.message,
            data: row
          });
        }
      })
      .on('end', async () => {
        try {
          // Insert leads into database
          const insertedLeads = [];
          const duplicates = [];
          
          for (const leadData of results) {
            // Check for duplicates
            const existing = await Lead.findOne({
              domain: leadData.domain,
              user: req.user.id
            });
            
            if (existing) {
              duplicates.push(leadData.domain);
              continue;
            }
            
            // Score the lead
            const scoring = scoreLead(leadData);
            leadData.scoring = scoring;
            
            // Create lead
            const lead = await Lead.create(leadData);
            insertedLeads.push(lead);
          }
          
          // Clean up uploaded file
          fs.unlinkSync(req.file.path);
          
          // Send response
          res.json({
            success: true,
            message: 'Import completed',
            summary: {
              totalRows: lineNumber,
              successfulImports: insertedLeads.length,
              duplicates: duplicates.length,
              errors: errors.length
            },
            insertedLeads: insertedLeads.map(l => ({
              id: l._id,
              companyName: l.companyName,
              domain: l.domain,
              score: l.scoring.totalScore
            })),
            duplicateDomains: duplicates,
            errors: errors
          });
          
        } catch (error) {
          // Clean up uploaded file
          if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
          }
          
          console.error('Import database error:', error);
          res.status(500).json({
            message: 'Error saving imported leads',
            error: error.message
          });
        }
      })
      .on('error', (error) => {
        // Clean up uploaded file
        if (fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        
        console.error('CSV parsing error:', error);
        res.status(500).json({
          message: 'Error parsing CSV file',
          error: error.message
        });
      });
      
  } catch (error) {
    // Clean up uploaded file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    console.error('Import error:', error);
    res.status(500).json({
      message: 'Server error during import',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/import/template/csv
 * @desc    Download CSV template for importing leads
 * @access  Private
 */
router.get('/template/csv', auth, (req, res) => {
  const template = `Company Name,Domain,Industry,Company Size,Contact Name,Contact Email,Contact Phone,Source,Buying Signals
Acme Corp,acmecorp.com,Software,100-500,John Smith,john@acmecorp.com,555-0100,referral,"hiring engineers,tech blog"
Example Inc,example.com,E-commerce,50-100,Jane Doe,jane@example.com,555-0200,linkedin,"recent funding,product launch"`;
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="buyersense-import-template.csv"');
  res.send(template);
});

module.exports = router;
