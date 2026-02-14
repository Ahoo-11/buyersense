const express = require('express');
const Lead = require('../models/Lead');
const LeadScoringEngine = require('../services/leadScoring');
const { authMiddleware } = require('./auth');
const router = express.Router();

const scoringEngine = new LeadScoringEngine();

// Get all leads with filtering and pagination
router.get('/', authMiddleware, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      classification,
      priority,
      status,
      sortBy = 'scoring.totalScore',
      sortOrder = 'desc'
    } = req.query;

    const filter = {};
    if (classification) filter['scoring.classification'] = classification;
    if (priority) filter['scoring.priority'] = priority;
    if (status) filter.status = status;

    const sortObj = {};
    sortObj[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const leads = await Lead.find(filter)
      .sort(sortObj)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await Lead.countDocuments(filter);

    res.json({
      leads,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get high-value leads
router.get('/high-value', authMiddleware, async (req, res) => {
  try {
    const leads = await Lead.findHighValue().limit(50);
    res.json(leads);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new lead
router.post('/', authMiddleware, async (req, res) => {
  try {
    const leadData = req.body;
    
    // Check if lead already exists
    const existingLead = await Lead.findOne({ 'company.domain': leadData.company.domain });
    if (existingLead) {
      return res.status(409).json({ error: 'Lead already exists for this domain' });
    }

    const lead = new Lead(leadData);
    
    // Calculate initial score
    if (leadData.technologies || leadData.buyingSignals || leadData.engagement) {
      const scoreData = scoringEngine.calculateScore({
        companySize: leadData.company?.companySize,
        industry: leadData.company?.industry,
        technologies: leadData.technologies,
        signals: leadData.buyingSignals,
        engagement: leadData.engagement
      });
      
      lead.updateScore(scoreData);
    }

    await lead.save();
    res.status(201).json(lead);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
