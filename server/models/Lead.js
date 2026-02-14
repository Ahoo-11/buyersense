const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  company: {
    name: { type: String, required: true },
    domain: { type: String, required: true, unique: true },
    industry: String,
    companySize: {
      type: String,
      enum: ['startup', 'small', 'medium', 'large', 'enterprise', 'unknown'],
      default: 'unknown'
    },
    location: String,
    description: String
  },
  
  contact: {
    name: String,
    email: String,
    title: String,
    linkedinUrl: String,
    phone: String
  },
  
  technologies: [String],
  
  scoring: {
    totalScore: { type: Number, default: 0 },
    classification: {
      type: String,
      enum: ['hot', 'warm', 'cold', 'unqualified'],
      default: 'unqualified'
    },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'low'
    },
    breakdown: {
      companySize: Number,
      industry: Number,
      techStack: Number,
      buyingSignals: Number,
      engagement: Number
    },
    lastCalculated: Date
  },
  
  buyingSignals: [{
    type: {
      type: String,
      enum: ['job_posting', 'funding_round', 'product_launch', 'team_expansion', 
             'competitor_research', 'pricing_inquiry', 'demo_request', 'trial_signup']
    },
    confidence: { type: Number, min: 0, max: 1 },
    description: String,
    detected: { type: Date, default: Date.now },
    source: String
  }],
  
  engagement: {
    emailOpens: { type: Number, default: 0 },
    linkClicks: { type: Number, default: 0 },
    websiteVisits: { type: Number, default: 0 },
    contentDownloads: { type: Number, default: 0 },
    socialEngagement: { type: Number, default: 0 },
    lastEngagement: Date
  },
  
  socialMedia: {
    twitter: String,
    linkedin: String,
    facebook: String,
    instagram: String,
    youtube: String
  },
  
  jobPostings: [{
    title: String,
    department: String,
    url: String,
    detected: { type: Date, default: Date.now }
  }],
  
  metadata: {
    source: { type: String, default: 'web_scraping' },
    lastUpdated: { type: Date, default: Date.now },
    scrapedAt: Date,
    tags: [String],
    notes: String
  },
  
  status: {
    type: String,
    enum: ['new', 'contacted', 'qualified', 'opportunity', 'customer', 'lost'],
    default: 'new'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
leadSchema.index({ 'company.domain': 1 });
leadSchema.index({ 'scoring.classification': 1 });
leadSchema.index({ 'scoring.totalScore': -1 });
leadSchema.index({ status: 1 });
leadSchema.index({ createdAt: -1 });

// Virtual for company URL
leadSchema.virtual('companyUrl').get(function() {
  return `https://${this.company.domain}`;
});

// Method to update lead score
leadSchema.methods.updateScore = function(scoreData) {
  this.scoring.totalScore = scoreData.totalScore;
  this.scoring.classification = scoreData.classification;
  this.scoring.priority = scoreData.priority;
  this.scoring.breakdown = scoreData.breakdown;
  this.scoring.lastCalculated = new Date();
  this.metadata.lastUpdated = new Date();
};

// Method to add buying signal
leadSchema.methods.addBuyingSignal = function(signal) {
  this.buyingSignals.push({
    ...signal,
    detected: new Date()
  });
  this.metadata.lastUpdated = new Date();
};

// Method to update engagement data
leadSchema.methods.updateEngagement = function(engagementData) {
  Object.keys(engagementData).forEach(key => {
    if (this.engagement[key] !== undefined) {
      this.engagement[key] = engagementData[key];
    }
  });
  this.engagement.lastEngagement = new Date();
  this.metadata.lastUpdated = new Date();
};

// Static method to find high-value leads
leadSchema.statics.findHighValue = function() {
  return this.find({
    'scoring.classification': { $in: ['hot', 'warm'] },
    'scoring.totalScore': { $gte: 60 }
  }).sort({ 'scoring.totalScore': -1 });
};

// Static method to find leads needing follow-up
leadSchema.statics.findNeedingFollowUp = function() {
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  
  return this.find({
    status: { $in: ['new', 'contacted'] },
    'scoring.classification': { $in: ['hot', 'warm'] },
    $or: [
      { 'engagement.lastEngagement': { $lt: threeDaysAgo } },
      { 'engagement.lastEngagement': { $exists: false } }
    ]
  }).sort({ 'scoring.totalScore': -1 });
};

module.exports = mongoose.model('Lead', leadSchema);