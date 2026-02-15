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

// Subscription-related emails
async function sendSubscriptionConfirmation(email, plan) {
  const subject = `Welcome to BuyerSense ${plan.charAt(0).toUpperCase() + plan.slice(1)}! 🎉`;
  const html = `
    <h2>Thank you for subscribing to BuyerSense!</h2>
    <p>Your <strong>${plan}</strong> plan is now active.</p>
    <p>Here's what you can do now:</p>
    <ul>
      <li>✅ Add your first leads</li>
      <li>✅ Set up social listening</li>
      <li>✅ Configure webhooks for real-time notifications</li>
      <li>✅ Explore the analytics dashboard</li>
    </ul>
    <p><a href="${process.env.FRONTEND_URL}/dashboard" style="background:#4F46E5;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin-top:16px;">Go to Dashboard</a></p>
    <p>Need help? Reply to this email or visit our <a href="${process.env.FRONTEND_URL}/docs">documentation</a>.</p>
  `;
  
  return sendEmail(email, subject, html);
}

async function sendSubscriptionCanceled(email) {
  const subject = 'Your BuyerSense subscription has been canceled';
  const html = `
    <h2>Sorry to see you go!</h2>
    <p>Your BuyerSense subscription has been canceled. You'll have access until the end of your billing period.</p>
    <p>We'd love to hear why you're leaving. <a href="${process.env.FRONTEND_URL}/feedback">Share your feedback</a> (takes 2 minutes)</p>
    <p>Want to come back? You can reactivate anytime from your <a href="${process.env.FRONTEND_URL}/dashboard">dashboard</a>.</p>
  `;
  
  return sendEmail(email, subject, html);
}

async function sendPaymentReceipt(email, invoice) {
  const amount = (invoice.amount_paid / 100).toFixed(2);
  const subject = `Receipt for your BuyerSense payment - $${amount}`;
  const html = `
    <h2>Payment Receipt</h2>
    <p>Thank you for your payment!</p>
    <table style="width:100%;max-width:400px;border-collapse:collapse;margin:20px 0;">
      <tr><td style="padding:8px;border-bottom:1px solid #ddd;">Amount:</td><td style="padding:8px;border-bottom:1px solid #ddd;font-weight:bold;">$${amount}</td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid #ddd;">Date:</td><td style="padding:8px;border-bottom:1px solid #ddd;">${new Date(invoice.created * 1000).toLocaleDateString()}</td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid #ddd;">Invoice:</td><td style="padding:8px;border-bottom:1px solid #ddd;">${invoice.number || invoice.id}</td></tr>
    </table>
    <p><a href="${invoice.hosted_invoice_url}" style="background:#4F46E5;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;">View Full Invoice</a></p>
  `;
  
  return sendEmail(email, subject, html);
}

async function sendPaymentFailed(email, invoice) {
  const subject = '⚠️ Payment failed for your BuyerSense subscription';
  const html = `
    <h2>Payment Failed</h2>
    <p>We couldn't process your payment for BuyerSense. Your subscription will be paused until we receive payment.</p>
    <p><strong>What to do next:</strong></p>
    <ol>
      <li>Check that your payment method is valid</li>
      <li>Update your billing information if needed</li>
      <li>We'll automatically retry in 3 days</li>
    </ol>
    <p><a href="${process.env.FRONTEND_URL}/billing" style="background:#EF4444;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;margin-top:16px;">Update Payment Method</a></p>
    <p>Questions? Reply to this email and we'll help you out.</p>
  `;
  
  return sendEmail(email, subject, html);
}

module.exports = {
  sendEmail,
  sendHotLeadAlert,
  sendWeeklySummary,
  sendImportComplete,
  sendExportComplete,
  sendSubscriptionConfirmation,
  sendSubscriptionCanceled,
  sendPaymentReceipt,
  sendPaymentFailed
};
