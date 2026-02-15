/**
 * Advanced Lead Scoring Engine v2
 * 
 * Features:
 * - Machine learning-inspired scoring
 * - Predictive conversion probability
 * - Time-to-conversion estimation
 * - Multi-dimensional feature engineering
 * - Dynamic weight adjustment
 * - Anomaly detection for high-intent leads
 */

class AdvancedLeadScoringEngine {
  constructor() {
    // Base weights (can be trained/adjusted based on conversion data)
    this.weights = {
      firmographic: 0.20,      // Company size, industry, revenue
      technographic: 0.15,     // Tech stack, digital maturity
      behavioral: 0.30,        // Engagement, buying signals
      contextual: 0.20,        // Timing, seasonality, market trends
      social: 0.15             // Social listening signals, intent
    };

    // Historical conversion data (mock - would be learned from real data)
    this.conversionPatterns = {
      industries: {
        'saas': 0.85,
        'technology': 0.80,
        'finance': 0.75,
        'healthcare': 0.70,
        'e-commerce': 0.78,
        'manufacturing': 0.65,
        'consulting': 0.72,
        'education': 0.60,
        'retail': 0.68
      },
      companySizes: {
        '1-10': 0.55,
        '11-50': 0.70,
        '51-200': 0.80,
        '201-500': 0.85,
        '501-1000': 0.82,
        '1000+': 0.75
      },
      buyingStages: {
        'awareness': 0.20,
        'consideration': 0.50,
        'evaluation': 0.75,
        'decision': 0.90,
        'purchase': 0.95
      }
    };

    // Anomaly detection thresholds
    this.anomalyThresholds = {
      rapidEngagement: 5,      // 5+ actions in 24h
      budgetSignalStrength: 3, // Multiple budget discussions
      urgencyLevel: 4          // High urgency signals
    };
  }

  /**
   * Calculate comprehensive lead score with ML features
   */
  calculateAdvancedScore(leadData) {
    // Extract multi-dimensional features
    const features = this.extractFeatures(leadData);
    
    // Calculate component scores
    const scores = {
      firmographic: this.scoreFirmographic(features.firmographic),
      technographic: this.scoreTechnographic(features.technographic),
      behavioral: this.scoreBehavioral(features.behavioral),
      contextual: this.scoreContextual(features.contextual),
      social: this.scoreSocial(features.social)
    };

    // Calculate weighted total
    const rawScore = Object.keys(scores).reduce((total, dimension) => {
      return total + (scores[dimension] * this.weights[dimension]);
    }, 0);

    const totalScore = Math.round(rawScore * 100);

    // Advanced analytics
    const conversionProbability = this.predictConversionProbability(features, totalScore);
    const timeToConversion = this.estimateTimeToConversion(features, totalScore);
    const buyingStage = this.identifyBuyingStage(features);
    const anomalies = this.detectAnomalies(features);
    const nextBestAction = this.recommendAction(features, totalScore);

    return {
      totalScore,
      conversionProbability,
      timeToConversion,
      buyingStage,
      classification: this.classifyLead(totalScore),
      priority: this.calculatePriority(totalScore, conversionProbability),
      breakdown: scores,
      features,
      anomalies,
      nextBestAction,
      confidence: this.calculateConfidence(features)
    };
  }

  /**
   * Extract features from lead data
   * Handles both flat MongoDB schema and nested test data
   */
  extractFeatures(leadData) {
    const company = leadData.company || {};
    const socialSignals = leadData.socialSignals || {};
    
    return {
      firmographic: {
        companySize: company.companySize || leadData.companySize || 'unknown',
        industry: company.industry || leadData.industry || 'unknown',
        revenue: company.revenue || leadData.revenue || null,
        employeeCount: this.parseEmployeeCount(company.companySize || leadData.companySize),
        location: company.location || leadData.location || 'unknown',
        funding: company.funding || leadData.funding || null
      },
      technographic: {
        techStack: leadData.technologies || [],
        digitalMaturity: this.assessDigitalMaturity(leadData.technologies || []),
        techStackSize: (leadData.technologies || []).length,
        modernStack: this.hasModernTechStack(leadData.technologies || []),
        apiUsage: leadData.apiUsage || 0
      },
      behavioral: {
        buyingSignals: leadData.buyingSignals || [],
        engagement: leadData.engagement || {},
        engagementScore: this.calculateEngagementScoreFromSignals(leadData.buyingSignals || []),
        urgencyLevel: this.assessUrgencyLevel(leadData.buyingSignals || []),
        touchPoints: (leadData.buyingSignals || []).length
      },
      contextual: {
        timestamp: Date.now(),
        dayOfWeek: new Date().getDay(),
        timeOfDay: new Date().getHours(),
        seasonality: this.getSeasonality(),
        marketTrends: 0.5 // Neutral
      },
      social: {
        intentScore: socialSignals.intentScore || leadData.socialIntentScore || 0,
        platform: socialSignals.platform || null,
        urgency: socialSignals.urgency || null,
        budgetMentioned: socialSignals.budgetMentioned || false,
        communityActivity: 0
      }
    };
  }

  /**
   * Score firmographic dimension (0-1)
   */
  scoreFirmographic(features) {
    let score = 0;
    
    // Industry score
    const industryScore = this.conversionPatterns.industries[features.industry] || 0.5;
    score += industryScore * 0.4;
    
    // Company size score
    const companySizeScore = this.conversionPatterns.companySizes[features.companySize] || 0.5;
    score += companySizeScore * 0.35;
    
    // Funding/revenue indicator (bonus)
    if (features.funding || features.revenue) {
      score += 0.15;
    }
    
    // Location bonus (can be expanded)
    if (features.location !== 'unknown') {
      score += 0.1;
    }
    
    return Math.min(score, 1);
  }

  /**
   * Score technographic dimension (0-1)
   */
  scoreTechnographic(features) {
    let score = 0;
    
    // Tech stack size
    if (features.techStackSize > 0) {
      score += Math.min(features.techStackSize / 10, 0.3);
    }
    
    // Modern stack bonus
    if (features.modernStack) {
      score += 0.4;
    }
    
    // Digital maturity
    const maturityScore = features.digitalMaturity === 'high' ? 0.3 : 
                         features.digitalMaturity === 'medium' ? 0.2 : 0.1;
    score += maturityScore;
    
    return Math.min(score, 1);
  }

  /**
   * Score behavioral dimension (0-1)
   */
  scoreBehavioral(features) {
    let score = 0;
    const signals = features.buyingSignals || [];
    
    if (signals.length === 0) {
      return 0.1; // Base score
    }
    
    // Signal weights
    const signalWeights = {
      'demo_request': 0.95,
      'pricing_inquiry': 0.90,
      'contract_discussion': 0.95,
      'budget_discussion': 0.85,
      'competitor_research': 0.80,
      'pricing_page_view': 0.70,
      'case_study_download': 0.60,
      'webinar_attendance': 0.55,
      'content_download': 0.40,
      'blog_read': 0.20,
      'page_view': 0.10
    };
    
    signals.forEach(signal => {
      const baseWeight = signalWeights[signal.type] || 0.3;
      const confidence = signal.confidence || 0.5;
      
      // Temporal decay (signals older than 30 days lose value)
      let decay = 1;
      if (signal.detected) {
        const daysSince = (Date.now() - new Date(signal.detected).getTime()) / (1000 * 60 * 60 * 24);
        decay = daysSince < 7 ? 1 : daysSince < 30 ? 0.8 : 0.5;
      }
      
      score += baseWeight * confidence * decay * 0.3; // Each signal contributes up to 30%
    });
    
    // Urgency bonus
    if (features.urgencyLevel > 3) {
      score += 0.2;
    }
    
    // Engagement score
    score += (features.engagementScore || 0) * 0.1;
    
    return Math.min(score, 1);
  }

  /**
   * Score contextual dimension (0-1)
   */
  scoreContextual(features) {
    let score = 0.5; // Base score
    
    // Time-based scoring (business hours)
    const hour = features.timeOfDay;
    if (hour >= 9 && hour <= 17) {
      score += 0.2;
    }
    
    // Day of week (weekdays better)
    const day = features.dayOfWeek;
    if (day >= 1 && day <= 5) {
      score += 0.2;
    }
    
    // Seasonality
    score += features.seasonality * 0.1;
    
    return Math.min(score, 1);
  }

  /**
   * Score social listening dimension (0-1)
   */
  scoreSocial(features) {
    let score = 0;
    
    // Intent score (0-100 → 0-1)
    score += (features.intentScore / 100) * 0.5;
    
    // Budget mentioned
    if (features.budgetMentioned) {
      score += 0.25;
    }
    
    // Urgency level
    if (features.urgency === 'high') {
      score += 0.25;
    } else if (features.urgency === 'medium') {
      score += 0.15;
    }
    
    return Math.min(score, 1);
  }

  /**
   * Predict conversion probability (0-1)
   */
  /**
   * Predict conversion probability (0-1)
   */
  predictConversionProbability(features, score) {
    let probability = score / 100; // Base from score
    
    // Boost for high scores
    if (score >= 75) {
      probability = Math.min(probability * 1.3, 1);
    }
    
    // Industry factor
    const industryMod = this.conversionPatterns.industries[features.firmographic.industry] || 0.7;
    probability = probability * 0.6 + industryMod * 0.2;
    
    // Company size factor
    const sizeMod = this.conversionPatterns.companySizes[features.firmographic.companySize] || 0.7;
    probability = probability * 0.7 + sizeMod * 0.2;
    
    // Buying stage factor (strong influence)
    const stage = this.identifyBuyingStage(features);
    const stageMod = this.conversionPatterns.buyingStages[stage] || 0.5;
    probability = probability * 0.6 + stageMod * 0.4;
    
    return Math.min(Math.max(probability, 0), 1);
  }

  /**
   * Estimate time to conversion
   */
  estimateTimeToConversion(features, score) {
    const stage = this.identifyBuyingStage(features);
    
    // Base estimates by stage
    const stageDays = {
      'awareness': 90,
      'consideration': 60,
      'evaluation': 30,
      'decision': 14,
      'purchase': 7
    };
    
    let days = stageDays[stage] || 60;
    
    // Urgency modifier
    if (features.behavioral.urgencyLevel > 3) {
      days = Math.floor(days * 0.5);
    }
    
    // Score modifier (higher score = faster)
    if (score > 80) {
      days = Math.floor(days * 0.7);
    }
    
    return {
      days,
      range: `${Math.floor(days * 0.7)}-${Math.floor(days * 1.3)} days`
    };
  }

  /**
   * Identify buying stage
   */
  identifyBuyingStage(features) {
    const signals = features.behavioral.buyingSignals || [];
    
    if (signals.length === 0) {
      return 'awareness';
    }
    
    // Check for late-stage signals
    const lateStageTypes = ['demo_request', 'contract_discussion', 'pricing_inquiry'];
    const hasLateStage = signals.some(s => lateStageTypes.includes(s.type));
    
    if (hasLateStage) {
      return signals.some(s => s.type === 'contract_discussion') ? 'purchase' : 'decision';
    }
    
    // Check for mid-stage
    const midStageTypes = ['pricing_page_view', 'case_study_download', 'competitor_research'];
    const hasMidStage = signals.some(s => midStageTypes.includes(s.type));
    
    if (hasMidStage) {
      return 'evaluation';
    }
    
    // Check for early engagement
    if (signals.length > 2) {
      return 'consideration';
    }
    
    return 'awareness';
  }

  /**
   * Detect anomalies/special patterns
   */
  detectAnomalies(features) {
    const anomalies = [];
    const signals = features.behavioral.buyingSignals || [];
    
    // Rapid engagement
    if (signals.length >= this.anomalyThresholds.rapidEngagement) {
      const recent = signals.filter(s => {
        if (!s.detected) return false;
        const hoursSince = (Date.now() - new Date(s.detected).getTime()) / (1000 * 60 * 60);
        return hoursSince < 24;
      });
      
      if (recent.length >= this.anomalyThresholds.rapidEngagement) {
        anomalies.push(`🔥 Rapid engagement: ${recent.length} actions in 24h`);
      }
    }
    
    // Multiple budget discussions
    const budgetSignals = signals.filter(s => 
      ['pricing_inquiry', 'budget_discussion', 'pricing_page_view'].includes(s.type)
    );
    
    if (budgetSignals.length >= this.anomalyThresholds.budgetSignalStrength) {
      anomalies.push(`💰 Strong budget interest: ${budgetSignals.length} pricing-related actions`);
    }
    
    // High urgency
    if (features.behavioral.urgencyLevel >= this.anomalyThresholds.urgencyLevel) {
      anomalies.push(`⚡ High urgency detected`);
    }
    
    return anomalies;
  }

  /**
   * Recommend next best action
   */
  recommendAction(features, score) {
    const stage = this.identifyBuyingStage(features);
    
    const recommendations = {
      'purchase': {
        action: 'Send contract and pricing proposal',
        timing: 'immediate',
        priority: 'critical'
      },
      'decision': {
        action: 'Schedule product demo or trial',
        timing: 'within 24 hours',
        priority: 'critical'
      },
      'evaluation': {
        action: 'Share case studies and ROI calculator',
        timing: 'within 2-3 days',
        priority: 'high'
      },
      'consideration': {
        action: 'Send educational content and invite to webinar',
        timing: 'within 1 week',
        priority: 'medium'
      },
      'awareness': {
        action: 'Nurture with email sequence',
        timing: 'weekly touchpoints',
        priority: 'low'
      }
    };
    
    return recommendations[stage] || recommendations['awareness'];
  }

  /**
   * Calculate confidence in scoring
   */
  calculateConfidence(features) {
    let confidence = 0;
    
    // More signals = higher confidence
    const signalCount = (features.behavioral.buyingSignals || []).length;
    confidence += Math.min(signalCount / 10, 0.4);
    
    // Known industry
    if (features.firmographic.industry !== 'unknown') {
      confidence += 0.2;
    }
    
    // Known company size
    if (features.firmographic.companySize !== 'unknown') {
      confidence += 0.2;
    }
    
    // Tech stack data
    if (features.technographic.techStackSize > 0) {
      confidence += 0.2;
    }
    
    return Math.min(confidence, 1);
  }

  /**
   * Classify lead by score
   */
  classifyLead(score) {
    if (score >= 80) return 'hot';
    if (score >= 60) return 'warm';
    if (score >= 40) return 'cold';
    return 'unqualified';
  }

  /**
   * Calculate priority
   */
  calculatePriority(score, probability) {
    if (score >= 85 && probability >= 0.75) return 'critical';
    if (score >= 70 && probability >= 0.60) return 'high';
    if (score >= 50 && probability >= 0.40) return 'medium';
    return 'low';
  }

  /**
   * Batch score multiple leads
   */
  batchScore(leads) {
    return leads
      .map(lead => ({
        leadId: lead.id || lead._id,
        ...this.calculateAdvancedScore(lead)
      }))
      .sort((a, b) => b.totalScore - a.totalScore);
  }

  // ============================================
  // Helper Methods
  // ============================================

  parseEmployeeCount(companySize) {
    const mapping = {
      '1-10': 5,
      '11-50': 30,
      '51-200': 125,
      '201-500': 350,
      '501-1000': 750,
      '1000+': 2000
    };
    return mapping[companySize] || 50;
  }

  assessDigitalMaturity(technologies) {
    if (technologies.length === 0) return 'low';
    if (technologies.length < 3) return 'medium';
    
    const modernTech = ['React', 'Vue', 'Angular', 'Node.js', 'AWS', 'GCP', 'Azure', 
                        'Kubernetes', 'Docker', 'GraphQL', 'TypeScript'];
    const hasModern = technologies.some(tech => modernTech.includes(tech));
    
    return hasModern && technologies.length >= 4 ? 'high' : 'medium';
  }

  hasModernTechStack(technologies) {
    const modernTech = ['React', 'Vue', 'Angular', 'Node.js', 'AWS', 'GCP', 'Azure', 
                        'Kubernetes', 'Docker', 'GraphQL', 'TypeScript', 'PostgreSQL'];
    return technologies.some(tech => modernTech.includes(tech));
  }

  calculateEngagementScoreFromSignals(signals) {
    if (!signals || signals.length === 0) return 0;
    
    const avgConfidence = signals.reduce((sum, s) => sum + (s.confidence || 0.5), 0) / signals.length;
    return avgConfidence * Math.min(signals.length / 10, 1);
  }

  assessUrgencyLevel(signals) {
    const urgentTypes = ['demo_request', 'pricing_inquiry', 'contract_discussion', 'urgent_timeline'];
    const urgentSignals = signals.filter(s => urgentTypes.includes(s.type));
    return urgentSignals.length;
  }

  getSeasonality() {
    // Simple seasonal factor (can be expanded)
    const month = new Date().getMonth();
    // Q4 (Oct-Dec) typically strong for B2B
    if (month >= 9) return 0.8;
    // Q1 slow, Q2-Q3 moderate
    return month < 3 ? 0.4 : 0.6;
  }
}

module.exports = AdvancedLeadScoringEngine;
