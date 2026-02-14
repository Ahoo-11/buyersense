const puppeteer = require('puppeteer');
const cheerio = require('cheerio');
const axios = require('axios');

class WebScrapingService {
  constructor() {
    this.browser = null;
  }

  async initialize() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
    }
  }

  async scrapeCompanyInfo(domain) {
    try {
      await this.initialize();
      
      const companyData = await Promise.allSettled([
        this.scrapeWebsiteBasicInfo(domain),
        this.scrapeTechnologies(domain),
        this.scrapeJobPostings(domain),
        this.scrapeSocialMedia(domain)
      ]);

      return {
        domain,
        basicInfo: companyData[0].status === 'fulfilled' ? companyData[0].value : null,
        technologies: companyData[1].status === 'fulfilled' ? companyData[1].value : [],
        jobPostings: companyData[2].status === 'fulfilled' ? companyData[2].value : [],
        socialMedia: companyData[3].status === 'fulfilled' ? companyData[3].value : {},
        scrapedAt: new Date()
      };
    } catch (error) {
      console.error(`Error scraping ${domain}:`, error);
      throw error;
    }
  }

  async scrapeWebsiteBasicInfo(domain) {
    const page = await this.browser.newPage();
    
    try {
      await page.goto(`https://${domain}`, { waitUntil: 'networkidle2', timeout: 10000 });
      
      const info = await page.evaluate(() => {
        const title = document.title || '';
        const description = document.querySelector('meta[name="description"]')?.content || '';
        const keywords = document.querySelector('meta[name="keywords"]')?.content || '';
        
        // Look for company info in common selectors
        const aboutText = Array.from(document.querySelectorAll('p, div'))
          .map(el => el.textContent)
          .join(' ')
          .toLowerCase();
        
        // Detect company size hints
        let companySize = 'unknown';
        if (aboutText.includes('enterprise') || aboutText.includes('fortune')) {
          companySize = 'enterprise';
        } else if (aboutText.includes('startup') || aboutText.includes('founded 20')) {
          companySize = 'startup';
        }

        return {
          title,
          description,
          keywords,
          companySize,
          pageText: aboutText.substring(0, 1000) // First 1000 chars for analysis
        };
      });

      return info;
    } finally {
      await page.close();
    }
  }

  async scrapeTechnologies(domain) {
    try {
      const response = await axios.get(`https://api.wappalyzer.com/v2/lookup/?urls=https://${domain}`, {
        headers: {
          'X-Api-Key': process.env.WAPPALYZER_API_KEY || 'demo'
        },
        timeout: 5000
      });
      
      if (response.data && response.data[0] && response.data[0].technologies) {
        return response.data[0].technologies.map(tech => tech.name);
      }
    } catch (error) {
      console.log('Wappalyzer API failed, using fallback detection');
    }

    // Fallback: basic technology detection
    return await this.detectTechnologiesFromHTML(domain);
  }

  async detectTechnologiesFromHTML(domain) {
    const page = await this.browser.newPage();
    
    try {
      await page.goto(`https://${domain}`, { waitUntil: 'networkidle2', timeout: 10000 });
      
      const technologies = await page.evaluate(() => {
        const techs = [];
        
        // Check for common frameworks/libraries
        if (window.React) techs.push('React');
        if (window.Vue) techs.push('Vue.js');
        if (window.angular) techs.push('Angular');
        if (window.jQuery || window.$) techs.push('jQuery');
        
        // Check script sources
        const scripts = Array.from(document.querySelectorAll('script[src]'));
        scripts.forEach(script => {
          const src = script.src.toLowerCase();
          if (src.includes('react')) techs.push('React');
          if (src.includes('vue')) techs.push('Vue.js');
          if (src.includes('angular')) techs.push('Angular');
          if (src.includes('bootstrap')) techs.push('Bootstrap');
        });

        // Check for analytics/tracking
        if (document.querySelector('script[src*="google-analytics"]') || 
            document.querySelector('script[src*="gtag"]')) {
          techs.push('Google Analytics');
        }
        
        if (document.querySelector('script[src*="facebook.net"]')) {
          techs.push('Facebook Pixel');
        }

        return [...new Set(techs)]; // Remove duplicates
      });

      return technologies;
    } finally {
      await page.close();
    }
  }

  async scrapeJobPostings(domain) {
    const jobUrls = [
      `https://${domain}/careers`,
      `https://${domain}/jobs`,
      `https://${domain}/about/careers`
    ];

    for (const url of jobUrls) {
      try {
        const response = await axios.get(url, { timeout: 5000 });
        const $ = cheerio.load(response.data);
        
        const jobs = [];
        
        // Common job posting selectors
        $('.job, .position, .career, [class*="job"]').each((i, el) => {
          const title = $(el).find('h2, h3, h4, .title, .job-title').text().trim();
          const department = $(el).find('.department, .team').text().trim();
          
          if (title && title.length > 5) {
            jobs.push({
              title,
              department,
              url
            });
          }
        });

        if (jobs.length > 0) {
          return jobs;
        }
      } catch (error) {
        continue; // Try next URL
      }
    }

    return [];
  }

  async scrapeSocialMedia(domain) {
    const page = await this.browser.newPage();
    
    try {
      await page.goto(`https://${domain}`, { waitUntil: 'networkidle2', timeout: 10000 });
      
      const socialLinks = await page.evaluate(() => {
        const links = {};
        
        // Find social media links
        const socialSelectors = {
          twitter: 'a[href*="twitter.com"], a[href*="x.com"]',
          linkedin: 'a[href*="linkedin.com"]',
          facebook: 'a[href*="facebook.com"]',
          instagram: 'a[href*="instagram.com"]',
          youtube: 'a[href*="youtube.com"]'
        };

        Object.keys(socialSelectors).forEach(platform => {
          const element = document.querySelector(socialSelectors[platform]);
          if (element) {
            links[platform] = element.href;
          }
        });

        return links;
      });

      return socialLinks;
    } finally {
      await page.close();
    }
  }

  async detectBuyingSignals(domain, companyInfo) {
    const signals = [];

    // Job posting signals
    if (companyInfo.jobPostings && companyInfo.jobPostings.length > 0) {
      const techJobs = companyInfo.jobPostings.filter(job => 
        job.title.toLowerCase().includes('engineer') ||
        job.title.toLowerCase().includes('developer') ||
        job.title.toLowerCase().includes('technical')
      );

      if (techJobs.length > 0) {
        signals.push({
          type: 'team_expansion',
          confidence: 0.8,
          description: `Hiring ${techJobs.length} technical positions`,
          detected: new Date()
        });
      }
    }

    // Technology adoption signals
    if (companyInfo.technologies && companyInfo.technologies.length > 5) {
      signals.push({
        type: 'tech_adoption',
        confidence: 0.6,
        description: 'Active technology stack suggests growth',
        detected: new Date()
      });
    }

    return signals;
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

module.exports = WebScrapingService;