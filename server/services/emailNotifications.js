const nodemailer = require('nodemailer');

// Create reusable transporter
let transporter = null;

const initializeTransporter = () => {
  if (transporter) return transporter;
  
  const emailConfig = {
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    }
  };
  
  // If using custom SMTP
  if (process.env.SMTP_HOST) {
    emailConfig.host = process.env.SMTP_HOST;
    emailConfig.port = process.env.SMTP_PORT || 587;
    emailConfig.secure = process.env.SMTP_SECURE === 'true';
    delete emailConfig.service;
  }
  
  transporter = nodemailer.createTransporter(emailConfig);
  return transporter;
};

/**
 * Send notification email for a hot lead
 */
const sendHotLeadNotification = async (userEmail, lead) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
      console.log('Email notifications not configured, skipping...');
      return { success: false, message: 'Email not configured' };
    }
    
    const transport = initializeTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: userEmail,
      subject: `🔥 Hot Lead Alert: ${lead.companyName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #e53e3e;">🔥 Hot Lead Detected!</h2>
          
          <div style="background-color: #f7fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">${lead.companyName}</h3>
            <p><strong>Domain:</strong> <a href="https://${lead.domain}">${lead.domain}</a></p>
            <p><strong>Industry:</strong> ${lead.industry || 'N/A'}</p>
            <p><strong>Company Size:</strong> ${lead.companySize || 'N/A'}</p>
            <p><strong>Lead Score:</strong> <span style="color: #e53e3e; font-size: 24px; font-weight: bold;">${lead.scoring?.totalScore || 0}/100</span></p>
            <p><strong>Classification:</strong> <span style="background-color: #e53e3e; color: white; padding: 4px 12px; border-radius: 4px;">${lead.scoring?.classification?.toUpperCase()}</span></p>
          </div>
          
          ${lead.contactEmail ? `
            <div style="margin: 20px 0;">
              <h4>Contact Information:</h4>
              <p><strong>Name:</strong> ${lead.contactName || 'N/A'}</p>
              <p><strong>Email:</strong> <a href="mailto:${lead.contactEmail}">${lead.contactEmail}</a></p>
              <p><strong>Phone:</strong> ${lead.contactPhone || 'N/A'}</p>
            </div>
          ` : ''}
          
          ${lead.buyingSignals && lead.buyingSignals.length > 0 ? `
            <div style="margin: 20px 0;">
              <h4>Buying Signals:</h4>
              <ul>
                ${lead.buyingSignals.map(s => `<li>${s.signal}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
          
          ${lead.enrichment?.technologies && lead.enrichment.technologies.length > 0 ? `
            <div style="margin: 20px 0;">
              <h4>Tech Stack:</h4>
              <p>${lead.enrichment.technologies.join(', ')}</p>
            </div>
          ` : ''}
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
            <p style="color: #718096; font-size: 14px;">
              This lead was automatically identified by BuyerSense. 
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard">View in Dashboard</a>
            </p>
          </div>
        </div>
      `
    };
    
    const info = await transport.sendMail(mailOptions);
    console.log('Hot lead notification sent:', info.messageId);
    
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending hot lead notification:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send weekly summary email
 */
const sendWeeklySummary = async (userEmail, stats) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
      console.log('Email notifications not configured, skipping...');
      return { success: false, message: 'Email not configured' };
    }
    
    const transport = initializeTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: userEmail,
      subject: '📊 BuyerSense Weekly Summary',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2d3748;">📊 Your Weekly Lead Summary</h2>
          
          <div style="background-color: #f7fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>This Week's Performance</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px 0;"><strong>New Leads:</strong></td>
                <td style="text-align: right; font-size: 24px; color: #4299e1;">${stats.newLeads}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0;"><strong>Hot Leads:</strong></td>
                <td style="text-align: right; font-size: 24px; color: #e53e3e;">${stats.hotLeads}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0;"><strong>Conversions:</strong></td>
                <td style="text-align: right; font-size: 24px; color: #48bb78;">${stats.conversions}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0;"><strong>Average Score:</strong></td>
                <td style="text-align: right; font-size: 24px; color: #805ad5;">${stats.averageScore}/100</td>
              </tr>
            </table>
          </div>
          
          ${stats.topLeads && stats.topLeads.length > 0 ? `
            <div style="margin: 20px 0;">
              <h3>Top Performing Leads</h3>
              <ul>
                ${stats.topLeads.map(lead => `
                  <li style="margin: 10px 0;">
                    <strong>${lead.companyName}</strong> - Score: ${lead.score}/100
                  </li>
                `).join('')}
              </ul>
            </div>
          ` : ''}
          
          <div style="margin-top: 30px; text-align: center;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard" 
               style="background-color: #4299e1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              View Full Dashboard
            </a>
          </div>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
            <p style="color: #718096; font-size: 14px; text-align: center;">
              Powered by BuyerSense
            </p>
          </div>
        </div>
      `
    };
    
    const info = await transport.sendMail(mailOptions);
    console.log('Weekly summary sent:', info.messageId);
    
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending weekly summary:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendHotLeadNotification,
  sendWeeklySummary
};
