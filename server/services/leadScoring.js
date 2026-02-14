class LeadScoringEngine {
  constructor() {
    this.weights = {
      companySize: 0.25,
      industry: 0.20,
      techStack: 0.15,
      buyingSignals: 0.25,
      engagement: 0.15
    };
  }

  /**
   * Calculate lead score based on multiple factors
   * @param {Object} leadData - Lead information
   * @returns {Object} Score and breakdown
   */
  calculateScore(leadData) {
    const scores = {
      companySize: this.scoreCompanySize(leadData.companySize),
      industry: this.scoreIndustry(leadData.industry),
      techStack: this.scoreTechStack(leadData.technologies || []),
      buyingSignals: this.scoreBuyingSignals(leadData.signals || []),
      engagement: this.scoreEngagement(leadData.engagement || {})
    };

    const weightedScore = Object.keys(scores).reduce((total, factor) => {
      return total + (scores[factor] * this.weights[factor]);
    }, 0);

    return {
      totalScore: Math.round(weightedScore * 100),
      breakdown: scores,
      classification: this.classifyLead(weightedScore * 100),
      priority: this.calculatePriority(weightedScore * 100)
    };
  }

  scoreCompanySize(size) {
    const sizeMapping = {
      'enterprise': 1.0,
      'large': 0.8,
      'medium': 0.6,
      'small': 0.4,
      'startup': 0.3
    };
    return sizeMapping[size?.toLowerCase()] || 0.5;
  }

  scoreIndustry(industry) {
    const highValueIndustries = [
      'technology', 'saas', 'finance', 'healthcare', 
      'e-commerce', 'manufacturing', 'consulting'
    ];
    return highValueIndustries.includes(industry?.toLowerCase()) ? 0.9 : 0.6;
  }

  scoreTechStack(technologies) {
    const preferredTechs = [
      'react', 'node.js', 'python', 'aws', 'kubernetes',
      'salesforce', 'hubspot', 'stripe', 'shopify'
    ];
    
    const matches = technologies.filter(tech => 
      preferredTechs.some(preferred => 
        tech.toLowerCase().includes(preferred.toLowerCase())
      )
    ).length;
    
    return Math.min(matches / 5, 1.0);
  }

  scoreBuyingSignals(signals) {
    const signalScores = {
      'job_posting': 0.3,
      'funding_round': 0.4,
      'product_launch': 0.2,
      'team_expansion': 0.3,
      'competitor_research': 0.5,
      'pricing_inquiry': 0.7,
      'demo_request': 0.9,
      'trial_signup': 0.8,
      'tech_adoption': 0.4,
      'website_redesign': 0.3,
      'security_audit': 0.6,
      'api_exploration': 0.5,
      'integration_inquiry': 0.7,
      'feature_request': 0.6,
      'compliance_requirement': 0.8
    };

    const totalScore = signals.reduce((sum, signal) => {
      let score = signalScores[signal.type] || 0.1;
      
      // Apply temporal decay (recent signals are more valuable)
      if (signal.detected) {
        const daysSince = (Date.now() - new Date(signal.detected)) / (1000 * 60 * 60 * 24);
        const temporalMultiplier = Math.max(0.3, 1 - (daysSince / 30)); // Decay over 30 days
        score *= temporalMultiplier;
      }
      
      return sum + score * (signal.confidence || 1);
    }, 0);

    return Math.min(totalScore, 1.0);
  }

  scoreEngagement(engagement) {
    const {
      emailOpens = 0,
      linkClicks = 0,
      websiteVisits = 0,
      contentDownloads = 0,
      socialEngagement = 0
    } = engagement;

    const engagementScore = (
      Math.min(emailOpens / 10, 0.2) +
      Math.min(linkClicks / 5, 0.3) +
      Math.min(websiteVisits / 20, 0.3) +
      Math.min(contentDownloads / 3, 0.1) +
      Math.min(socialEngagement / 10, 0.1)
    );

    return Math.min(engagementScore, 1.0);
  }

  classifyLead(score) {
    if (score >= 80) return 'hot';
    if (score >= 60) return 'warm';
    if (score >= 40) return 'cold';
    return 'unqualified';
  }

  calculatePriority(score) {
    if (score >= 80) return 'high';
    if (score >= 60) return 'medium';
    return 'low';
  }
}

module.exports = LeadScoringEngine;