/**
 * Seed Demo Data for BuyerSense
 * Creates sample leads and demo user
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models (we'll need to adjust paths)
const Lead = require('../server/models/Lead');

const demoCompanies = [
  {
    company: {
      name: 'Stripe',
      domain: 'stripe.com',
      industry: 'technology',
      companySize: 'enterprise',
      location: 'San Francisco, CA'
    },
    technologies: ['React', 'Node.js', 'AWS', 'Kubernetes', 'PostgreSQL'],
    buyingSignals: [
      { type: 'demo_request', detectedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
      { type: 'pricing_page_visit', detectedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) }
    ],
    engagement: {
      emailOpens: 5,
      emailClicks: 3,
      websiteVisits: 12
    },
    socialProfiles: {
      linkedin: 'https://linkedin.com/company/stripe',
      twitter: 'https://twitter.com/stripe'
    }
  },
  {
    company: {
      name: 'Shopify',
      domain: 'shopify.com',
      industry: 'ecommerce',
      companySize: 'enterprise',
      location: 'Ottawa, Canada'
    },
    technologies: ['Ruby on Rails', 'React', 'MySQL', 'Redis'],
    buyingSignals: [
      { type: 'trial_signup', detectedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) }
    ],
    engagement: {
      emailOpens: 8,
      emailClicks: 6,
      websiteVisits: 20
    }
  },
  {
    company: {
      name: 'Notion',
      domain: 'notion.so',
      industry: 'technology',
      companySize: 'large',
      location: 'San Francisco, CA'
    },
    technologies: ['TypeScript', 'Next.js', 'PostgreSQL'],
    buyingSignals: [
      { type: 'content_download', detectedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) }
    ],
    engagement: {
      emailOpens: 3,
      emailClicks: 2,
      websiteVisits: 7
    }
  },
  {
    company: {
      name: 'Figma',
      domain: 'figma.com',
      industry: 'technology',
      companySize: 'large',
      location: 'San Francisco, CA'
    },
    technologies: ['React', 'TypeScript', 'AWS', 'WebAssembly'],
    buyingSignals: [
      { type: 'demo_request', detectedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) }
    ],
    engagement: {
      emailOpens: 10,
      emailClicks: 7,
      websiteVisits: 25
    }
  },
  {
    company: {
      name: 'Airtable',
      domain: 'airtable.com',
      industry: 'technology',
      companySize: 'medium',
      location: 'San Francisco, CA'
    },
    technologies: ['React', 'Node.js', 'PostgreSQL'],
    buyingSignals: [],
    engagement: {
      emailOpens: 2,
      emailClicks: 1,
      websiteVisits: 4
    }
  },
  {
    company: {
      name: 'Zapier',
      domain: 'zapier.com',
      industry: 'technology',
      companySize: 'medium',
      location: 'Remote'
    },
    technologies: ['Python', 'Django', 'React', 'PostgreSQL'],
    buyingSignals: [
      { type: 'webinar_attendance', detectedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    ],
    engagement: {
      emailOpens: 6,
      emailClicks: 4,
      websiteVisits: 15
    }
  }
];

async function seedData() {
  try {
    console.log('🌱 Seeding BuyerSense demo data...\n');

    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/buyersense';
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB\n');

    // Clear existing demo data (optional)
    const deleteResult = await Lead.deleteMany({});
    console.log(`🗑️  Deleted ${deleteResult.deletedCount} existing leads\n`);

    // Insert demo companies
    console.log('📊 Creating demo leads...');
    const createdLeads = [];
    
    for (const companyData of demoCompanies) {
      const lead = new Lead(companyData);
      await lead.save();
      createdLeads.push(lead);
      
      const emoji = lead.scoring.classification === 'hot' ? '🔥' : 
                   lead.scoring.classification === 'warm' ? '⚡' : 
                   lead.scoring.classification === 'cold' ? '❄️' : '💤';
      
      console.log(`  ${emoji} ${lead.company.name} - Score: ${lead.scoring.totalScore} (${lead.scoring.classification})`);
    }

    console.log(`\n✅ Successfully created ${createdLeads.length} demo leads`);
    
    // Stats
    const stats = {
      hot: createdLeads.filter(l => l.scoring.classification === 'hot').length,
      warm: createdLeads.filter(l => l.scoring.classification === 'warm').length,
      cold: createdLeads.filter(l => l.scoring.classification === 'cold').length,
      unqualified: createdLeads.filter(l => l.scoring.classification === 'unqualified').length
    };
    
    console.log('\n📈 Lead Distribution:');
    console.log(`  🔥 Hot: ${stats.hot}`);
    console.log(`  ⚡ Warm: ${stats.warm}`);
    console.log(`  ❄️  Cold: ${stats.cold}`);
    console.log(`  💤 Unqualified: ${stats.unqualified}`);

    console.log('\n🎉 Demo data seeded successfully!');
    
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n👋 Database connection closed');
  }
}

// Run if called directly
if (require.main === module) {
  seedData();
}

module.exports = seedData;
