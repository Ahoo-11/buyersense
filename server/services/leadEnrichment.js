/**
 * Lead Enrichment Service
 * Automatically converts social signals into enriched leads
 * Uses web scraping and third-party APIs to gather additional data
 */

const webScraper = require('./webScraper');
const Lead = require('../models/Lead');

class LeadEnrichmentService {
  /**
   * Convert social signal to enriched lead
   * @param {Object} signal - Social listening signal
   * @param {String} userId - User ID to associate lead with
   * @returns {Object} Enriched lead object
   */
  async enrichFromSocialSignal(signal, userId) {
    try {
      // Extract key information from the signal
      const leadData = {
        userId,
        companyName: this._extractCompanyName(signal),
        contactName: this._extractContactName(signal),
        email: this._extractEmail(signal),
        phone: this._extractPhone(signal),
        website: this._extractWebsite(signal),
        industry: this._inferIndustry(signal),
        companySize: this._inferCompanySize(signal),
        buyingSignals: this._extractBuyingSignals(signal),
        source: `social_listening_${signal.platform}`,
        sourceUrl: signal.url,
        notes: this._generateNotes(signal),
        status: 'new',
        tags: this._generateTags(signal)
      };

      // If we found a website, scrape for additional data
      if (leadData.website) {
        try {
          const scrapedData = await webScraper.scrapeCompany(leadData.website);
          
          // Merge scraped data
          if (scrapedData.technologies) {
            leadData.techStack = scrapedData.technologies;
          }
          
          if (scrapedData.jobPostings && scrapedData.jobPostings.length > 0) {
            leadData.buyingSignals.push({
              type: 'job_posting',
              description: `Hiring for ${scrapedData.jobPostings.length} position(s)`,
              timestamp: new Date()
            });
          }

          if (scrapedData.socialMedia) {
            leadData.linkedin = scrapedData.socialMedia.linkedin;
            leadData.twitter = scrapedData.socialMedia.twitter;
          }
        } catch (scrapeError) {
          console.error('Error scraping company data:', scrapeError.message);
          // Continue without scraped data
        }
      }

      return leadData;
    } catch (error) {
      console.error('Error enriching lead from social signal:', error);
      throw error;
    }
  }

  /**
   * Batch enrich multiple social signals
   * @param {Array} signals - Array of social signals
   * @param {String} userId - User ID
   * @returns {Array} Array of enriched leads
   */
  async batchEnrich(signals, userId) {
    const enrichedLeads = [];
    
    for (const signal of signals) {
      try {
        const lead = await this.enrichFromSocialSignal(signal, userId);
        enrichedLeads.push(lead);
        
        // Rate limiting between enrichments
        await this._sleep(1000);
      } catch (error) {
        console.error(`Error enriching signal ${signal.id}:`, error.message);
        // Continue with next signal
      }
    }
    
    return enrichedLeads;
  }

  /**
   * Create leads from enriched data
   * @param {Array} enrichedData - Array of enriched lead objects
   * @returns {Array} Created lead records
   */
  async createLeadsFromEnriched(enrichedData) {
    const createdLeads = [];
    
    for (const data of enrichedData) {
      try {
        // Check for duplicates based on company name or website
        const existingLead = await Lead.findOne({
          userId: data.userId,
          $or: [
            { companyName: data.companyName },
            { website: data.website }
          ]
        });

        if (existingLead) {
          // Update existing lead with new buying signals
          if (data.buyingSignals && data.buyingSignals.length > 0) {
            existingLead.buyingSignals.push(...data.buyingSignals);
            existingLead.notes += `\n\n[${new Date().toISOString()}] New social signal detected: ${data.sourceUrl}`;
            await existingLead.save();
            createdLeads.push({ lead: existingLead, status: 'updated' });
          }
        } else {
          // Create new lead
          const newLead = new Lead(data);
          await newLead.save();
          createdLeads.push({ lead: newLead, status: 'created' });
        }
      } catch (error) {
        console.error('Error creating lead:', error.message);
        createdLeads.push({ error: error.message, data });
      }
    }
    
    return createdLeads;
  }

  // ===== EXTRACTION METHODS =====

  _extractCompanyName(signal) {
    const text = signal.content || signal.title || '';
    
    // Look for common company patterns
    const patterns = [
      /(?:at|for|with|@)\s+([A-Z][A-Za-z0-9\s&]+?)(?:\s+(?:Inc|LLC|Ltd|Corp|Company))/,
      /([A-Z][A-Za-z0-9]+(?:\s+[A-Z][A-Za-z0-9]+)*)\s+is\s+(?:looking|searching|hiring)/,
      /(?:our|my)\s+(?:company|startup|business)\s+([A-Z][A-Za-z0-9\s]+)/i
    ];
    
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1].trim();
      }
    }
    
    // Fallback: use author name if available
    if (signal.author) {
      // Clean Twitter/Reddit handles
      return signal.author.replace(/^@/, '').replace(/_/g, ' ');
    }
    
    return 'Unknown Company';
  }

  _extractContactName(signal) {
    // For Twitter, use the author handle
    if (signal.platform === 'twitter' && signal.author) {
      return signal.author.replace(/^@/, '');
    }
    
    // For Reddit, use username
    if (signal.platform === 'reddit' && signal.author) {
      return signal.author;
    }
    
    return null;
  }

  _extractEmail(signal) {
    const text = (signal.content || '') + ' ' + (signal.title || '');
    const emailPattern = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
    const match = text.match(emailPattern);
    return match ? match[0] : null;
  }

  _extractPhone(signal) {
    const text = (signal.content || '') + ' ' + (signal.title || '');
    const phonePatterns = [
      /\+?1?\s*\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/,
      /\+?([0-9]{1,3})\s?([0-9]{3,4})\s?([0-9]{4})/
    ];
    
    for (const pattern of phonePatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[0];
      }
    }
    
    return null;
  }

  _extractWebsite(signal) {
    const text = (signal.content || '') + ' ' + (signal.title || '');
    const urlPattern = /https?:\/\/(?:www\.)?([a-zA-Z0-9-]+\.[a-zA-Z]{2,})(?:\/[^\s]*)?/;
    const match = text.match(urlPattern);
    
    if (match) {
      // Extract domain
      return match[1];
    }
    
    // Try to infer from company name or author
    const companyName = this._extractCompanyName(signal);
    if (companyName && companyName !== 'Unknown Company') {
      const domain = companyName.toLowerCase()
        .replace(/\s+/g, '')
        .replace(/[^a-z0-9]/g, '');
      return `${domain}.com`; // This is a guess - may need validation
    }
    
    return null;
  }

  _inferIndustry(signal) {
    const text = ((signal.content || '') + ' ' + (signal.title || '')).toLowerCase();
    
    const industryKeywords = {
      'SaaS': ['saas', 'software as a service', 'cloud software', 'b2b software'],
      'E-commerce': ['ecommerce', 'online store', 'shopify', 'woocommerce', 'online retail'],
      'Healthcare': ['healthcare', 'medical', 'hospital', 'clinic', 'patient'],
      'Finance': ['fintech', 'finance', 'banking', 'payments', 'accounting'],
      'Marketing': ['marketing', 'advertising', 'seo', 'content marketing', 'social media marketing'],
      'Real Estate': ['real estate', 'property', 'realtor', 'housing'],
      'Education': ['education', 'edtech', 'learning', 'training', 'course'],
      'Manufacturing': ['manufacturing', 'production', 'factory', 'industrial'],
      'Retail': ['retail', 'store', 'shop', 'merchandise'],
      'Technology': ['tech', 'technology', 'software development', 'IT', 'startup']
    };
    
    for (const [industry, keywords] of Object.entries(industryKeywords)) {
      if (keywords.some(keyword => text.includes(keyword))) {
        return industry;
      }
    }
    
    // Check subreddit for clues
    if (signal.subreddit) {
      const sub = signal.subreddit.toLowerCase();
      if (sub.includes('saas')) return 'SaaS';
      if (sub.includes('startup')) return 'Technology';
      if (sub.includes('ecommerce')) return 'E-commerce';
    }
    
    return 'Other';
  }

  _inferCompanySize(signal) {
    const text = ((signal.content || '') + ' ' + (signal.title || '')).toLowerCase();
    
    // Look for explicit size mentions
    const sizePatterns = [
      { pattern: /(\d+)\s*(?:person|people|employee|team member)/i, multiplier: 1 },
      { pattern: /(\d+)\s*(?:k|thousand)\s*employee/i, multiplier: 1000 },
      { pattern: /team of (\d+)/i, multiplier: 1 }
    ];
    
    for (const { pattern, multiplier } of sizePatterns) {
      const match = text.match(pattern);
      if (match) {
        const size = parseInt(match[1]) * multiplier;
        if (size <= 10) return '1-10';
        if (size <= 50) return '11-50';
        if (size <= 200) return '51-200';
        if (size <= 1000) return '201-1000';
        return '1000+';
      }
    }
    
    // Infer from keywords
    if (text.includes('startup') || text.includes('small business') || text.includes('small team')) {
      return '1-10';
    }
    
    if (text.includes('mid-size') || text.includes('growing company')) {
      return '11-50';
    }
    
    if (text.includes('enterprise') || text.includes('large company')) {
      return '201-1000';
    }
    
    return '11-50'; // Default assumption for most buyers
  }

  _extractBuyingSignals(signal) {
    const signals = [];
    
    // Main buying signal from the post itself
    signals.push({
      type: 'social_mention',
      description: `Mentioned on ${signal.platform}: ${(signal.title || signal.content || '').substring(0, 100)}...`,
      timestamp: signal.timestamp || new Date(),
      platform: signal.platform,
      url: signal.url,
      intentScore: signal.intentScore || 0
    });
    
    // Check for competitor mentions
    const text = ((signal.content || '') + ' ' + (signal.title || '')).toLowerCase();
    const competitors = ['salesforce', 'hubspot', 'pipedrive', 'zoho', 'freshsales'];
    const mentionedCompetitors = competitors.filter(comp => text.includes(comp));
    
    if (mentionedCompetitors.length > 0) {
      signals.push({
        type: 'competitor_research',
        description: `Researching alternatives to: ${mentionedCompetitors.join(', ')}`,
        timestamp: new Date()
      });
    }
    
    // Check for budget signals
    if (signal.budgetMentioned) {
      signals.push({
        type: 'budget_discussion',
        description: 'Discussed budget/pricing in post',
        timestamp: new Date()
      });
    }
    
    // Check for urgency
    if (signal.urgency) {
      signals.push({
        type: 'urgent_need',
        description: 'Expressed urgency in timeline',
        timestamp: new Date()
      });
    }
    
    return signals;
  }

  _generateNotes(signal) {
    let notes = `Lead discovered via ${signal.platform} social listening\n\n`;
    notes += `Original Post:\n`;
    notes += `Title: ${signal.title || 'N/A'}\n`;
    notes += `Content: ${signal.content || 'N/A'}\n`;
    notes += `URL: ${signal.url}\n`;
    notes += `Posted: ${new Date(signal.timestamp).toLocaleString()}\n`;
    notes += `Intent Score: ${signal.intentScore}/100\n`;
    
    if (signal.urgency) {
      notes += `⚠️ URGENT - Time-sensitive opportunity\n`;
    }
    
    if (signal.budgetMentioned) {
      notes += `💰 Budget discussed in post\n`;
    }
    
    return notes;
  }

  _generateTags(signal) {
    const tags = ['social-listening', signal.platform];
    
    if (signal.intentScore >= 90) tags.push('hot-lead');
    else if (signal.intentScore >= 70) tags.push('warm-lead');
    
    if (signal.urgency) tags.push('urgent');
    if (signal.budgetMentioned) tags.push('budget-aware');
    
    if (signal.subreddit) tags.push(`r-${signal.subreddit}`);
    
    return tags;
  }

  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new LeadEnrichmentService();
