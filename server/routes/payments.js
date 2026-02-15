const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

// Pricing configuration
const PRICING_PLANS = {
  starter: {
    name: 'Starter',
    price: 29,
    priceId: process.env.STRIPE_STARTER_PRICE_ID,
    limits: { leads: 500, scrapingDaily: 50 }
  },
  professional: {
    name: 'Professional',
    price: 79,
    priceId: process.env.STRIPE_PRO_PRICE_ID,
    limits: { leads: 2000, scrapingDaily: 200 }
  },
  enterprise: {
    name: 'Enterprise',
    price: 199,
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
    limits: { leads: 10000, scrapingDaily: 1000 }
  }
};

// Create checkout session
router.post('/create-checkout-session', authMiddleware, async (req, res) => {
  try {
    const { plan } = req.body; // 'starter', 'professional', or 'enterprise'
    
    if (!PRICING_PLANS[plan]) {
      return res.status(400).json({ error: 'Invalid plan selected' });
    }
    
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Create or retrieve Stripe customer
    let customerId = user.subscription.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId: user._id.toString() }
      });
      customerId = customer.id;
      user.subscription.stripeCustomerId = customerId;
      await user.save();
    }
    
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{
        price: PRICING_PLANS[plan].priceId,
        quantity: 1,
      }],
      mode: 'subscription',
      success_url: `${process.env.FRONTEND_URL}/dashboard?success=true&plan=${plan}`,
      cancel_url: `${process.env.FRONTEND_URL}/pricing?canceled=true`,
      metadata: {
        userId: user._id.toString(),
        plan: plan
      }
    });
    
    res.json({ url: session.url });
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create customer portal session
router.post('/create-portal-session', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user || !user.subscription.stripeCustomerId) {
      return res.status(400).json({ error: 'No active subscription found' });
    }
    
    const session = await stripe.billingPortal.sessions.create({
      customer: user.subscription.stripeCustomerId,
      return_url: `${process.env.FRONTEND_URL}/dashboard`,
    });
    
    res.json({ url: session.url });
  } catch (error) {
    console.error('Portal error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Stripe webhook handler
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('⚠️  Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  
  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object);
        break;
        
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;
        
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;
        
      case 'invoice.payment_succeeded':
        await handlePaymentSucceeded(event.data.object);
        break;
        
      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object);
        break;
    }
    
    res.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Webhook handlers
async function handleCheckoutCompleted(session) {
  const userId = session.metadata.userId;
  const plan = session.metadata.plan;
  
  const user = await User.findById(userId);
  if (!user) {
    console.error('User not found:', userId);
    return;
  }
  
  user.subscription.plan = plan;
  user.subscription.status = 'active';
  user.subscription.stripeCustomerId = session.customer;
  user.subscription.stripeSubscriptionId = session.subscription;
  user.updateLimitsForPlan();
  
  await user.save();
  console.log(`✅ Subscription activated for user ${user.email} - Plan: ${plan}`);
  
  // Send welcome email
  const emailService = require('../services/emailNotifications');
  await emailService.sendSubscriptionConfirmation(user.email, plan);
}

async function handleSubscriptionUpdated(subscription) {
  const user = await User.findOne({ 'subscription.stripeSubscriptionId': subscription.id });
  if (!user) {
    console.error('User not found for subscription:', subscription.id);
    return;
  }
  
  user.subscription.status = subscription.status;
  user.subscription.currentPeriodStart = new Date(subscription.current_period_start * 1000);
  user.subscription.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
  user.subscription.cancelAtPeriodEnd = subscription.cancel_at_period_end;
  
  // Update plan if changed
  if (subscription.items.data[0]) {
    const priceId = subscription.items.data[0].price.id;
    const planEntry = Object.entries(PRICING_PLANS).find(([_, p]) => p.priceId === priceId);
    if (planEntry) {
      user.subscription.plan = planEntry[0];
      user.updateLimitsForPlan();
    }
  }
  
  await user.save();
  console.log(`✅ Subscription updated for user ${user.email} - Status: ${subscription.status}`);
}

async function handleSubscriptionDeleted(subscription) {
  const user = await User.findOne({ 'subscription.stripeSubscriptionId': subscription.id });
  if (!user) return;
  
  user.subscription.plan = 'free';
  user.subscription.status = 'canceled';
  user.updateLimitsForPlan();
  
  await user.save();
  console.log(`❌ Subscription canceled for user ${user.email}`);
  
  // Send cancellation email
  const emailService = require('../services/emailNotifications');
  await emailService.sendSubscriptionCanceled(user.email);
}

async function handlePaymentSucceeded(invoice) {
  const user = await User.findOne({ 'subscription.stripeCustomerId': invoice.customer });
  if (!user) return;
  
  console.log(`✅ Payment succeeded for user ${user.email} - Amount: $${invoice.amount_paid / 100}`);
  
  // Send receipt email
  const emailService = require('../services/emailNotifications');
  await emailService.sendPaymentReceipt(user.email, invoice);
}

async function handlePaymentFailed(invoice) {
  const user = await User.findOne({ 'subscription.stripeCustomerId': invoice.customer });
  if (!user) return;
  
  user.subscription.status = 'past_due';
  await user.save();
  
  console.log(`⚠️  Payment failed for user ${user.email}`);
  
  // Send payment failure notification
  const emailService = require('../services/emailNotifications');
  await emailService.sendPaymentFailed(user.email, invoice);
}

// Get current subscription status
router.get('/subscription', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      success: true,
      subscription: {
        plan: user.subscription.plan,
        status: user.subscription.status,
        currentPeriodEnd: user.subscription.currentPeriodEnd,
        cancelAtPeriodEnd: user.subscription.cancelAtPeriodEnd
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get usage and limits
router.get('/usage', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Reset usage counters if needed
    await user.resetUsageIfNeeded();
    
    res.json({
      success: true,
      usage: {
        leadsThisMonth: user.usage.leadsThisMonth,
        scrapingRequestsToday: user.usage.scrapingRequestsToday,
        plan: user.subscription.plan,
        limits: {
          leads: user.limits.leads,
          scrapingDaily: user.limits.scrapingDaily
        },
        percentage: {
          leads: Math.round((user.usage.leadsThisMonth / user.limits.leads) * 100),
          scraping: Math.round((user.usage.scrapingRequestsToday / user.limits.scrapingDaily) * 100)
        }
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
