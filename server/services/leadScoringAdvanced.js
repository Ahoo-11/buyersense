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
      recommendations: {
        nextBestAction,
        urgency: this.calculateUrgency(features),
        dealSize: this.estimateDealSize(features)
      },
      confidence: this.calculateConfidence(features)
    };
  }

  /**
   * Feature extraction and engineering
   */
  extractFeatures(leadData) {
    return {
      firmographic: {
        companySize: leadData.companySize || 'unknown',
        industry: leadData.industry || 'unknown',
        revenue: leadData.revenue || null,
        employeeCount: this.parseEmployeeCount(leadData.companySize),
        location: leadData.location || 'unknown',
        businessModel: this.inferBusinessModel(leadData)
      },
      technographic: {
        technologies: leadData.technologies || [],
        digitalMaturity: this.assessDigitalMaturity(leadData.technologies || []),
        techStackSize: (leadData.technologies || []).length,
        hasModernStack: this.hasModernTechStack(leadData.technologies || []),
        apiUsage: leadData.apiUsage || 0
      },
      behavioral: {
        signals: leadData.signals || [],
        engagement: leadData.engagement || {},
        recentActivity: this.analyzeRecentActivity(leadData.signals || []),
        engagementVelocity: this.calculateEngagementVelocity(leadData.engagement || {}),
        touchPoints: this.countTouchPoints(leadData)
      },
      contextual: {
        timestamp: Date.now(),
        dayOfWeek: new Date().getDay(),
        timeOfDay: new Date().getHours(),
        seasonality: this.getSeasonality(),
        marketTrends: this.getMarketTrends(leadData.industry)
      },
      social: {
        intentScore: leadData.socialIntentScore || 0,
        platformEngagement: leadData.socialPlatforms || [],
        sentimentScore: leadData.sentimentScore || 0.5,
        influencerScore: leadData.influencerScore || 0,
        communityActivity: leadData.communityActivity || 0
      }
    };
  }

  /**
   * Firmographic scoring (company attributes)
   */
  scoreFirmographic(firmographic) {
    let score = 0;

    // Company size scoring
    const sizeScore = this.conversionPatterns.companySizes[firmographic.companySize] || 0.6;
    score += sizeScore * 0.4;

    // Industry scoring
    const industryScore = this.conversionPatterns.industries[firmographic.industry.toLowerCase()] || 0.6;
    score += industryScore * 0.35;

    // Revenue potential
    if (firmographic.revenue) {
      const revenueScore = Math.min(firmographic.revenue / 10000000, 1.0); // Cap at $10M
      score += revenueScore * 0.15;
    } else {
      score += 0.5 * 0.15; // Default if unknown
    }

    // Business model fit
    const businessModelScore = firmographic.businessModel === 'saas' ? 0.9 : 0.6;
    score += businessModelScore * 0.1;

    return Math.min(score, 1.0);
  }

  /**
   * Technographic scoring (tech stack)
   */
  scoreTechnographic(technographic) {
    let score = 0;

    // Digital maturity (0-1)
    score += technographic.digitalMaturity * 0.4;

    // Modern tech stack bonus
    if (technographic.hasModernStack) {
      score += 0.3;
    }

    // Tech stack diversity
    const diversityScore = Math.min(technographic.techStackSize / 10, 1.0);
    score += diversityScore * 0.2;

    // API usage indicator
    if (technographic.apiUsage > 0) {
      score += 0.1;
    }

    return Math.min(score, 1.0);
  }

  /**
   * Behavioral scoring (engagement and signals)
   */
  scoreBehavioral(behavioral) {
    let score = 0;

    // Buying signals (weighted by type and recency)
    const signalScore = this.scoreBuyingSignalsAdvanced(behavioral.signals);
    score += signalScore * 0.5;

    // Engagement velocity (increasing engagement = higher score)
    score += behavioral.engagementVelocity * 0.3;

    // Touch points (multi-channel = higher score)
    const touchPointScore = Math.min(behavioral.touchPoints / 5, 1.0);
    score += touchPointScore * 0.2;

    return Math.min(score, 1.0);
  }

  /**
   * Contextual scoring (timing and market factors)
   */
  scoreContextual(contextual) {
    let score = 0.5; // Base score

    // Time of day (business hours = higher score)
    if (contextual.timeOfDay >= 9 && contextual.timeOfDay <= 17) {
      score += 0.2;
    }

    // Day of week (Tuesday-Thursday = highest)
    if (contextual.dayOfWeek >= 2 && contextual.dayOfWeek <= 4) {
      score += 0.2;
    }

    // Seasonality (Q4 = budget season)
    score += contextual.seasonality * 0.1;

    return Math.min(score, 1.0);
  }

  /**
   * Social scoring (social listening signals)
   */
  scoreSocial(social) {
    let score = 0;

    // Intent score from social listening (0-100 -> 0-1)
    score += (social.intentScore / 100) * 0.5;

    // Multi-platform presence
    const platformScore = Math.min(social.platformEngagement.length / 3, 1.0);
    score += platformScore * 0.2;

    // Sentiment (positive = higher)
    score += social.sentimentScore * 0.2;

    // Community activity
    const activityScore = Math.min(social.communityActivity / 10, 1.0);
    score += activityScore * 0.1;

    return Math.min(score, 1.0);
  }

  /**
   * Advanced buying signals scoring with temporal decay
   */
  scoreBuyingSignalsAdvanced(signals) {
    const signalWeights = {
      'demo_request': 0.95,
      'pricing_inquiry': 0.90,
      'trial_signup': 0.85,
      'competitor_research': 0.80,
      'integration_inquiry': 0.75,
      'feature_request': 0.70,
      'funding_round': 0.65,
      'job_posting': 0.60,
      'team_expansion': 0.55,
      'product_launch': 0.50,
      'tech_adoption': 0.45,
      'website_redesign': 0.40,
      'api_exploration': 0.60,
      'security_audit': 0.70,
      'compliance_requirement': 0.75
    };

    let totalScore = 0;
    let signalCount = 0;

    signals.forEach(signal => {
      let baseWeight = signalWeights[signal.type] || 0.3;
      
      // Temporal decay (signals lose value over time)
      if (signal.detected) {
        const ageInDays = (Date.now() - new Date(signal.detected)) / (1000 * 60 * 60 * 24);
        const decayFactor = Math.exp(-ageInDays / 30); // Exponential decay
        baseWeight *= decayFactor;
      }

      // Confidence multiplier
      baseWeight *= (signal.confidence || 1.0);

      totalScore += baseWeight;
      signalCount++;
    });

    // Normalize by signal count (but don't penalize too much for few signals)
    return signalCount > 0 ? Math.min(totalScore / signalCount, 1.0) : 0;
  }

  /**
   * Predict conversion probability using features
   */
  predictConversionProbability(features, totalScore) {
    let probability = totalScore / 100; // Base from score

    // Adjust based on buying stage
    const buyingStage = this.identifyBuyingStage(features);
    const stageMultiplier = this.conversionPatterns.buyingStages[buyingStage] || 0.5;
    probability *= stageMultiplier;

    // Industry adjustment
    const industryFactor = this.conversionPatterns.industries[features.firmographic.industry.toLowerCase()] || 0.65;
    probability *= industryFactor;

    // Size adjustment
    const sizeFactor = this.conversionPatterns.companySizes[features.firmographic.companySize] || 0.6;
    probability *= sizeFactor;

    // Engagement velocity boost
    if (features.behavioral.engagementVelocity > 0.7) {
      probability *= 1.2;
    }

    // Social intent boost
    if (features.social.intentScore > 80) {
      probability *= 1.15;
    }

    return Math.round(Math.min(probability * 100, 99)); // Cap at 99%
  }

  /**
   * Estimate time to conversion in days
   */
  estimateTimeToConversion(features, totalScore) {
    // Base estimate (high score = faster conversion)
    let days = 90 - (totalScore * 0.8); // 90 days max

    // Adjust by buying stage
    const buyingStage = this.identifyBuyingStage(features);
    const stageAdjustments = {
      'awareness': 1.5,
      'consideration': 1.2,
      'evaluation': 0.8,
      'decision': 0.4,
      'purchase': 0.1
    };
    days *= (stageAdjustments[buyingStage] || 1.0);

    // Urgency signals reduce time
    const urgencySignals = features.behavioral.signals.filter(s => 
      ['demo_request', 'pricing_inquiry', 'trial_signup'].includes(s.type)
    ).length;
    days -= (urgencySignals * 10);

    // Engagement velocity impact
    if (features.behavioral.engagementVelocity > 0.8) {
      days *= 0.7; // Fast engagement = faster conversion
    }

    return {
      estimate: Math.max(Math.round(days), 1),
      confidence: totalScore > 70 ? 'high' : totalScore > 50 ? 'medium' : 'low'
    };
  }

  /**
   * Identify current buying stage
   */
  identifyBuyingStage(features) {
    const signals = features.behavioral.signals;
    
    // Purchase stage signals
    if (signals.some(s => ['trial_signup', 'pricing_inquiry', 'demo_request'].includes(s.type))) {
      return 'decision';
    }

    // Evaluation stage
    if (signals.some(s => ['integration_inquiry', 'feature_request', 'competitor_research'].includes(s.type))) {
      return 'evaluation';
    }

    // Consideration stage
    if (signals.some(s => ['api_exploration', 'tech_adoption'].includes(s.type))) {
      return 'consideration';
    }

    // Default to awareness
    return 'awareness';
  }

  /**
   * Detect anomalies (unusually high intent)
   */
  detectAnomalies(features) {
    const anomalies = [];

    // Rapid engagement
    const recentSignals = features.behavioral.signals.filter(s => {
      const age = (Date.now() - new Date(s.detected || Date.now())) / (1000 * 60 * 60);
      return age <= 24;
    });
    if (recentSignals.length >= this.anomalyThresholds.rapidEngagement) {
      anomalies.push({
        type: 'rapid_engagement',
        severity: 'high',
        message: `${recentSignals.length} buying signals in 24 hours - act fast!`
      });
    }

    // Multiple budget signals
    const budgetSignals = features.behavioral.signals.filter(s => 
      ['pricing_inquiry', 'demo_request'].includes(s.type)
    );
    if (budgetSignals.length >= this.anomalyThresholds.budgetSignalStrength) {
      anomalies.push({
        type: 'strong_budget_intent',
        severity: 'high',
        message: 'Multiple pricing discussions - ready to buy'
      });
    }

    // Very high social intent
    if (features.social.intentScore >= 90) {
      anomalies.push({
        type: 'extreme_social_intent',
        severity: 'critical',
        message: 'Actively searching for solution RIGHT NOW'
      });
    }

    return anomalies;
  }

  /**
   * Recommend next best action
   */
  recommendAction(features, totalScore) {
    const buyingStage = this.identifyBuyingStage(features);
    
    // High score + decision stage = immediate call
    if (totalScore >= 80 && buyingStage === 'decision') {
      return {
        action: 'immediate_call',
        priority: 'critical',
        message: 'Schedule call within 24 hours - high purchase intent',
        channel: 'phone'
      };
    }

    // Demo request signal
    if (features.behavioral.signals.some(s => s.type === 'demo_request')) {
      return {
        action: 'schedule_demo',
        priority: 'high',
        message: 'Demo requested - book slot ASAP',
        channel: 'email'
      };
    }

    // Pricing inquiry
    if (features.behavioral.signals.some(s => s.type === 'pricing_inquiry')) {
      return {
        action: 'send_pricing',
        priority: 'high',
        message: 'Send customized pricing proposal',
        channel: 'email'
      };
    }

    // Evaluation stage
    if (buyingStage === 'evaluation') {
      return {
        action: 'share_case_study',
        priority: 'medium',
        message: 'Share relevant case studies and ROI data',
        channel: 'email'
      };
    }

    // Default nurture
    return {
      action: 'nurture_sequence',
      priority: 'low',
      message: 'Add to nurture campaign',
      channel: 'email'
    };
  }

  /**
   * Calculate urgency level
   */
  calculateUrgency(features) {
    let urgency = 0;

    // Anomalies increase urgency
    const anomalies = this.detectAnomalies(features);
    urgency += anomalies.length * 0.3;

    // High intent score
    if (features.social.intentScore >= 85) urgency += 0.3;

    // Recent high-value signals
    const recentHighValueSignals = features.behavioral.signals.filter(s => {
      const isRecent = (Date.now() - new Date(s.detected || Date.now())) / (1000 * 60 * 60 * 24) <= 2;
      const isHighValue = ['demo_request', 'pricing_inquiry', 'trial_signup'].includes(s.type);
      return isRecent && isHighValue;
    });
    urgency += Math.min(recentHighValueSignals.length * 0.2, 0.4);

    const urgencyLevel = Math.min(urgency, 1.0);
    
    if (urgencyLevel >= 0.8) return 'critical';
    if (urgencyLevel >= 0.6) return 'high';
    if (urgencyLevel >= 0.4) return 'medium';
    return 'low';
  }

  /**
   * Estimate potential deal size
   */
  estimateDealSize(features) {
    let baseSize = 5000; // Base deal size

    // Company size multiplier
    const sizeMultipliers = {
      '1-10': 0.5,
      '11-50': 1.0,
      '51-200': 2.5,
      '201-500': 5.0,
      '501-1000': 8.0,
      '1000+': 12.0
    };
    baseSize *= (sizeMultipliers[features.firmographic.companySize] || 1.0);

    // Industry multiplier
    const highValueIndustries = ['finance', 'healthcare', 'saas', 'technology'];
    if (highValueIndustries.includes(features.firmographic.industry.toLowerCase())) {
      baseSize *= 1.5;
    }

    return {
      estimate: Math.round(baseSize),
      range: {
        min: Math.round(baseSize * 0.7),
        max: Math.round(baseSize * 1.3)
      }
    };
  }

  /**
   * Calculate confidence in the score
   */
  calculateConfidence(features) {
    let confidence = 0.5; // Base confidence

    // More data points = higher confidence
    const dataPoints = 
      features.behavioral.signals.length +
      features.technographic.technologies.length +
      (features.social.intentScore > 0 ? 1 : 0) +
      (features.firmographic.revenue ? 1 : 0);
    
    confidence += Math.min(dataPoints / 20, 0.3);

    // Recent activity increases confidence
    if (features.behavioral.recentActivity > 0) {
      confidence += 0.1;
    }

    // Multi-source data increases confidence
    const sources = [
      features.behavioral.signals.length > 0,
      features.social.intentScore > 0,
      features.technographic.technologies.length > 0
    ].filter(Boolean).length;
    confidence += (sources / 3) * 0.1;

    const confidenceLevel = Math.min(confidence, 1.0);
    
    if (confidenceLevel >= 0.8) return 'very_high';
    if (confidenceLevel >= 0.65) return 'high';
    if (confidenceLevel >= 0.5) return 'medium';
    return 'low';
  }

  // Helper methods
  parseEmployeeCount(companySize) {
    const ranges = {
      '1-10': 5,
      '11-50': 30,
      '51-200': 125,
      '201-500': 350,
      '501-1000': 750,
      '1000+': 2000
    };
    return ranges[companySize] || 100;
  }

  inferBusinessModel(leadData) {
    const saasKeywords = ['saas', 'software', 'cloud', 'api'];
    const industry = (leadData.industry || '').toLowerCase();
    const techs = (leadData.technologies || []).map(t => t.toLowerCase()).join(' ');
    
    if (saasKeywords.some(kw => industry.includes(kw) || techs.includes(kw))) {
      return 'saas';
    }
    return 'traditional';
  }

  assessDigitalMaturity(technologies) {
    const modernTechs = ['react', 'vue', 'angular', 'node.js', 'python', 'kubernetes', 'aws', 'docker'];
    const matches = technologies.filter(tech => 
      modernTechs.some(modern => tech.toLowerCase().includes(modern))
    ).length;
    return Math.min(matches / 5, 1.0);
  }

  hasModernTechStack(technologies) {
    const modernIndicators = ['react', 'kubernetes', 'aws', 'microservices', 'api'];
    return technologies.some(tech => 
      modernIndicators.some(indicator => tech.toLowerCase().includes(indicator))
    );
  }

  analyzeRecentActivity(signals) {
    const last7Days = signals.filter(s => {
      const age = (Date.now() - new Date(s.detected || Date.now())) / (1000 * 60 * 60 * 24);
      return age <= 7;
    }).length;
    return last7Days;
  }

  calculateEngagementVelocity(engagement) {
    // Simple velocity: total engagements / time period
    const total = Object.values(engagement).reduce((sum, val) => sum + (val || 0), 0);
    return Math.min(total / 20, 1.0); // Normalize
  }

  countTouchPoints(leadData) {
    const touchPoints = new Set();
    if ((leadData.engagement?.emailOpens || 0) > 0) touchPoints.add('email');
    if ((leadData.engagement?.websiteVisits || 0) > 0) touchPoints.add('website');
    if ((leadData.socialPlatforms || []).length > 0) touchPoints.add('social');
    if ((leadData.technologies || []).length > 0) touchPoints.add('tech');
    return touchPoints.size;
  }

  getSeasonality() {
    const month = new Date().getMonth();
    // Q4 (Oct-Dec) is typically budget season
    return month >= 9 ? 0.8 : 0.5;
  }

  getMarketTrends(industry) {
    // Mock - would pull from real market data
    return { growth: 'stable', demand: 'medium' };
  }

  classifyLead(score) {
    if (score >= 80) return 'hot';
    if (score >= 60) return 'warm';
    if (score >= 40) return 'cold';
    return 'unqualified';
  }

  calculatePriority(score, conversionProbability) {
    // Combine score and conversion probability
    const combined = (score + conversionProbability) / 2;
    
    if (combined >= 75) return 'critical';
    if (combined >= 60) return 'high';
    if (combined >= 40) return 'medium';
    return 'low';
  }
}

module.exports = AdvancedLeadScoringEngine;
