const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  
  // Subscription details
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'starter', 'professional', 'enterprise'],
      default: 'free'
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'canceled', 'past_due', 'trialing'],
      default: 'inactive'
    },
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: Boolean,
    trialEnd: Date
  },
  
  // Usage tracking
  usage: {
    leadsThisMonth: { type: Number, default: 0 },
    scrapingRequestsToday: { type: Number, default: 0 },
    lastLeadReset: Date,
    lastScrapingReset: Date
  },
  
  // Plan limits
  limits: {
    leads: { type: Number, default: 50 },      // Free: 50, Starter: 500, Pro: 2000
    scrapingDaily: { type: Number, default: 10 } // Free: 10, Starter: 50, Pro: 200
  },
  
  // Webhooks
  webhooks: [{
    name: String,
    url: String,
    events: [String],
    secret: String,
    platform: {
      type: String,
      enum: ['generic', 'slack', 'discord', 'zapier', 'make'],
      default: 'generic'
    },
    enabled: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
  }],
  
  // Preferences
  preferences: {
    emailNotifications: { type: Boolean, default: true },
    webhookNotifications: { type: Boolean, default: true },
    weeklyReports: { type: Boolean, default: true }
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: Date
}, {
  timestamps: true
});

// Method to check if user has reached usage limits
userSchema.methods.hasReachedLimit = function(type) {
  if (type === 'leads') {
    return this.usage.leadsThisMonth >= this.limits.leads;
  }
  if (type === 'scraping') {
    return this.usage.scrapingRequestsToday >= this.limits.scrapingDaily;
  }
  return false;
};

// Method to increment usage
userSchema.methods.incrementUsage = async function(type) {
  if (type === 'leads') {
    this.usage.leadsThisMonth += 1;
  } else if (type === 'scraping') {
    this.usage.scrapingRequestsToday += 1;
  }
  return this.save();
};

// Reset usage counters (called by cron job)
userSchema.methods.resetUsageIfNeeded = async function() {
  const now = new Date();
  let changed = false;
  
  // Reset monthly lead counter
  if (!this.usage.lastLeadReset || 
      now.getMonth() !== this.usage.lastLeadReset.getMonth() ||
      now.getFullYear() !== this.usage.lastLeadReset.getFullYear()) {
    this.usage.leadsThisMonth = 0;
    this.usage.lastLeadReset = now;
    changed = true;
  }
  
  // Reset daily scraping counter
  if (!this.usage.lastScrapingReset || 
      now.toDateString() !== this.usage.lastScrapingReset.toDateString()) {
    this.usage.scrapingRequestsToday = 0;
    this.usage.lastScrapingReset = now;
    changed = true;
  }
  
  if (changed) {
    return this.save();
  }
  return this;
};

// Update plan limits based on subscription
userSchema.methods.updateLimitsForPlan = function() {
  const planLimits = {
    free: { leads: 50, scrapingDaily: 10 },
    starter: { leads: 500, scrapingDaily: 50 },
    professional: { leads: 2000, scrapingDaily: 200 },
    enterprise: { leads: 10000, scrapingDaily: 1000 }
  };
  
  const limits = planLimits[this.subscription.plan] || planLimits.free;
  this.limits.leads = limits.leads;
  this.limits.scrapingDaily = limits.scrapingDaily;
};

module.exports = mongoose.model('User', userSchema);
