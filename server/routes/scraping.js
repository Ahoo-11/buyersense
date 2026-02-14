const express = require('express');
const WebScrapingService = require('../services/webScraper');
const Lead = require('../models/Lead');
const LeadScoringEngine = require('../services/leadScoring');
const { authMiddleware } = require('./auth');
const router = express.Router();

const scrapingService = new WebScrapingService();
const scoringEngine = new LeadScoringEngine();

// Scrape single company
router.post('/company', authMiddleware, async (req, res) => {
  try {
    const { domain } = req.body;
    
    if (!domain) {
      return res.status(400).json({ error: 'Domain is required' });
    }

    const companyData = await scrapingService.scrapeCompanyInfo(domain);
    
    // Detect buying signals
    const buyingSignals = await scrapingService.detectBuyingSignals(domain, companyData);
    
    // Create or update lead
    let lead = await Lead.findOne({ 'company.domain': domain });
    
    if (lead) {
      // Update existing lead
      lead.technologies = companyData.technologies;
      lead.jobPostings = companyData.jobPostings;
      lead.socialMedia = companyData.socialMedia;
      lead.buyingSignals.push(...buyingSignals);
      
      if (companyData.basicInfo) {
        lead.company.description = companyData.basicInfo.description;
        if (companyData.basicInfo.companySize !== 'unknown') {
          lead.company.companySize = companyData.basicInfo.companySize;
        }
      }
      
      lead.metadata.scrapedAt = companyData.scrapedAt;
      lead.metadata.lastUpdated = new Date();
    } else {
      // Create new lead
      lead = new Lead({
        company: {
          name: companyData.basicInfo?.title || domain,
          domain: domain,
          description: companyData.basicInfo?.description,
          companySize: companyData.basicInfo?.companySize || 'unknown'
        },
        technologies: companyData.technologies,
        jobPostings: companyData.jobPostings,
        socialMedia: companyData.socialMedia,
        buyingSignals: buyingSignals,
        metadata: {
          source: 'web_scraping',
          scrapedAt: companyData.scrapedAt
        }
      });
    }
    
    // Calculate score
    const scoreData = scoringEngine.calculateScore({
      companySize: lead.company.companySize,
      industry: lead.company.industry,
      technologies: lead.technologies,
      signals: lead.buyingSignals,
      engagement: lead.engagement
    });
    
    lead.updateScore(scoreData);
    await lead.save();
    
    res.json({
      lead,
      scrapedData: companyData,
      detectedSignals: buyingSignals,
      score: scoreData
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Bulk scraping
router.post('/bulk', authMiddleware, async (req, res) => {
  try {
    const { domains } = req.body;
    
    if (!domains || !Array.isArray(domains)) {
      return res.status(400).json({ error: 'Domains array is required' });
    }
    
    const results = [];
    
    for (const domain of domains.slice(0, 10)) { // Limit to 10 domains per batch
      try {
        const companyData = await scrapingService.scrapeCompanyInfo(domain);
        const buyingSignals = await scrapingService.detectBuyingSignals(domain, companyData);
        
        // Create or update lead
        let lead = await Lead.findOne({ 'company.domain': domain });
        
        if (!lead) {
          lead = new Lead({
            company: {
              name: companyData.basicInfo?.title || domain,
              domain: domain,
              description: companyData.basicInfo?.description,
              companySize: companyData.basicInfo?.companySize || 'unknown'
            },
            technologies: companyData.technologies,
            jobPostings: companyData.jobPostings,
            socialMedia: companyData.socialMedia,
            buyingSignals: buyingSignals,
            metadata: {
              source: 'web_scraping',
              scrapedAt: companyData.scrapedAt
            }
          });
          
          // Calculate score
          const scoreData = scoringEngine.calculateScore({
            companySize: lead.company.companySize,
            industry: lead.company.industry,
            technologies: lead.technologies,
            signals: lead.buyingSignals,
            engagement: lead.engagement
          });
          
          lead.updateScore(scoreData);
          await lead.save();
        }
        
        results.push({
          domain,
          status: 'success',
          leadId: lead._id,
          score: lead.scoring.totalScore,
          classification: lead.scoring.classification
        });
        
      } catch (error) {
        results.push({
          domain,
          status: 'error',
          error: error.message
        });
      }
      
      // Add delay between requests to be respectful
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    res.json({ results });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get scraping status
router.get('/status', authMiddleware, (req, res) => {
  res.json({
    status: 'operational',
    timestamp: new Date().toISOString(),
    limits: {
      maxDomainsPerBatch: 10,
      delayBetweenRequests: '2 seconds'
    }
  });
});

module.exports = router;
