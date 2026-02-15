const express = require('express');
const router = express.Router();
const AdvancedLeadScoringEngine = require('../services/leadScoringAdvanced');
const { authMiddleware } = require('./auth');

const scoringEngine = new AdvancedLeadScoringEngine();

/**
 * POST /api/scoring/advanced
 * Calculate advanced lead score with ML features
 */
router.post('/advanced', authMiddleware, async (req, res) => {
  try {
    const leadData = req.body;
    
    if (!leadData) {
      return res.status(400).json({
        success: false,
        error: 'Lead data required'
      });
    }

    const analysis = scoringEngine.calculateAdvancedScore(leadData);

    res.json({
      success: true,
      analysis,
      message: 'Advanced scoring complete'
    });
  } catch (error) {
    console.error('Advanced scoring error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/scoring/batch
 * Score multiple leads at once
 */
router.post('/batch', authMiddleware, async (req, res) => {
  try {
    const { leads } = req.body;
    
    if (!Array.isArray(leads)) {
      return res.status(400).json({
        success: false,
        error: 'leads array required'
      });
    }

    const results = leads.map(lead => ({
      leadId: lead._id || lead.id,
      companyName: lead.companyName,
      analysis: scoringEngine.calculateAdvancedScore(lead)
    }));

    // Sort by score descending
    results.sort((a, b) => b.analysis.totalScore - a.analysis.totalScore);

    res.json({
      success: true,
      count: results.length,
      results,
      summary: {
        hot: results.filter(r => r.analysis.classification === 'hot').length,
        warm: results.filter(r => r.analysis.classification === 'warm').length,
        cold: results.filter(r => r.analysis.classification === 'cold').length,
        averageScore: Math.round(results.reduce((sum, r) => sum + r.analysis.totalScore, 0) / results.length),
        criticalPriority: results.filter(r => r.analysis.priority === 'critical').length
      }
    });
  } catch (error) {
    console.error('Batch scoring error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/scoring/predict-conversion
 * Get conversion prediction for a lead
 */
router.post('/predict-conversion', authMiddleware, async (req, res) => {
  try {
    const leadData = req.body;
    const analysis = scoringEngine.calculateAdvancedScore(leadData);

    res.json({
      success: true,
      leadId: leadData._id || leadData.id,
      companyName: leadData.companyName,
      prediction: {
        conversionProbability: analysis.conversionProbability,
        timeToConversion: analysis.timeToConversion,
        buyingStage: analysis.buyingStage,
        confidence: analysis.confidence
      },
      recommendations: analysis.recommendations,
      anomalies: analysis.anomalies
    });
  } catch (error) {
    console.error('Conversion prediction error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/scoring/pipeline-insights
 * Analyze entire pipeline
 */
router.post('/pipeline-insights', authMiddleware, async (req, res) => {
  try {
    const { leads } = req.body;
    
    if (!Array.isArray(leads)) {
      return res.status(400).json({
        success: false,
        error: 'leads array required'
      });
    }

    const analyses = leads.map(lead => scoringEngine.calculateAdvancedScore(lead));

    // Pipeline insights
    const insights = {
      totalLeads: leads.length,
      averageScore: Math.round(analyses.reduce((sum, a) => sum + a.totalScore, 0) / analyses.length),
      averageConversionProbability: Math.round(
        analyses.reduce((sum, a) => sum + a.conversionProbability, 0) / analyses.length
      ),
      distribution: {
        hot: analyses.filter(a => a.classification === 'hot').length,
        warm: analyses.filter(a => a.classification === 'warm').length,
        cold: analyses.filter(a => a.classification === 'cold').length,
        unqualified: analyses.filter(a => a.classification === 'unqualified').length
      },
      priorities: {
        critical: analyses.filter(a => a.priority === 'critical').length,
        high: analyses.filter(a => a.priority === 'high').length,
        medium: analyses.filter(a => a.priority === 'medium').length,
        low: analyses.filter(a => a.priority === 'low').length
      },
      buyingStages: {
        decision: analyses.filter(a => a.buyingStage === 'decision').length,
        evaluation: analyses.filter(a => a.buyingStage === 'evaluation').length,
        consideration: analyses.filter(a => a.buyingStage === 'consideration').length,
        awareness: analyses.filter(a => a.buyingStage === 'awareness').length
      },
      totalAnomalies: analyses.reduce((sum, a) => sum + a.anomalies.length, 0),
      criticalAnomalies: analyses.filter(a => 
        a.anomalies.some(anomaly => anomaly.severity === 'critical')
      ).length,
      estimatedRevenue: analyses.reduce((sum, a) => sum + a.recommendations.dealSize.estimate, 0),
      averageTimeToConversion: Math.round(
        analyses.reduce((sum, a) => sum + a.timeToConversion.estimate, 0) / analyses.length
      ),
      topOpportunities: analyses
        .filter(a => a.totalScore >= 75)
        .map(a => ({
          score: a.totalScore,
          probability: a.conversionProbability,
          dealSize: a.recommendations.dealSize.estimate,
          urgency: a.recommendations.urgency,
          nextAction: a.recommendations.nextBestAction.action
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10)
    };

    res.json({
      success: true,
      insights,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Pipeline insights error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/scoring/model-info
 * Get information about the scoring model
 */
router.get('/model-info', (req, res) => {
  res.json({
    success: true,
    model: {
      name: 'Advanced Lead Scoring Engine v2',
      version: '2.0.0',
      features: [
        'Machine learning-inspired scoring',
        'Predictive conversion probability',
        'Time-to-conversion estimation',
        'Multi-dimensional feature engineering',
        'Dynamic weight adjustment',
        'Anomaly detection',
        'Buying stage identification',
        'Deal size estimation',
        'Next best action recommendations'
      ],
      dimensions: {
        firmographic: 'Company size, industry, revenue, business model',
        technographic: 'Tech stack, digital maturity, API usage',
        behavioral: 'Engagement, buying signals, velocity',
        contextual: 'Timing, seasonality, market trends',
        social: 'Social intent, sentiment, community activity'
      },
      weights: scoringEngine.weights,
      conversionPatterns: {
        industries: Object.keys(scoringEngine.conversionPatterns.industries),
        companySizes: Object.keys(scoringEngine.conversionPatterns.companySizes),
        buyingStages: Object.keys(scoringEngine.conversionPatterns.buyingStages)
      }
    }
  });
});

module.exports = router;
