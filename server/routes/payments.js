const express = require('express');
const router = express.Router();
const DodoPayments = require('dodopayments');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const dodoClient = new DodoPayments({
  bearerToken: process.env.DODO_PAYMENTS_API_KEY,
  environment: process.env.DODO_PAYMENTS_ENVIRONMENT || 'test_mode'
});

const PRICING_PLANS = {
  starter: {
    name: 'Starter',
    price: 29,
    productId: process.env.DODO_STARTER_PRODUCT_ID,
    limits: { leads: 500, scrapingDaily: 50 }
  },
  professional: {
    name: 'Professional',
    price: 79,
    productId: process.env.DODO_PRO_PRODUCT_ID,
    limits: { leads: 2000, scrapingDaily: 200 }
  },
  enterprise: {
    name: 'Enterprise',
    price: 199,
    productId: process.env.DODO_ENTERPRISE_PRODUCT_ID,
    limits: { leads: 10000, scrapingDaily: 1000 }
  }
};

router.post('/create-checkout-session', authMiddleware, async (req, res) => {
  try {
    const { plan } = req.body;
    
    if (!PRICING_PLANS[plan]) {
      return res.status(400).json({ error: 'Invalid plan selected' });
    }
    
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    let customerId = user.subscription.dodoCustomerId;
    if (!customerId) {
      const customer = await dodoClient.customers.create({
        email: user.email,
        metadata: { userId: user._id.toString() }
      });
      customerId = customer.customer_id;
      user.subscription.dodoCustomerId = customerId;
      await user.save();
    }
    
    const planConfig = PRICING_PLANS[plan];
    
    const checkoutSession = await dodoClient.checkoutSessions.create({
      customer_id: customerId,
      product_cart: [{
        product_id: planConfig.productId,
        quantity: 1
      }],
      success_url: `${process.env.FRONTEND_URL}/dashboard?success=true&plan=${plan}`,
      cancel_url: `${process.env.FRONTEND_URL}/pricing?canceled=true`,
      metadata: {
        userId: user._id.toString(),
        plan: plan
      }
    });
    
    res.json({ url: checkoutSession.url });
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/create-portal-session', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user || !user.subscription.dodoCustomerId) {
      return res.status(400).json({ error: 'No active subscription found' });
    }
    
    const portalSession = await dodoClient.customerPortal.create({
      customer_id: user.subscription.dodoCustomerId,
      return_url: `${process.env.FRONTEND_URL}/dashboard`
    });
    
    res.json({ url: portalSession.url });
  } catch (error) {
    console.error('Portal error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const signature = req.headers['x-dodo-signature'];
  const webhookSecret = process.env.DODO_PAYMENTS_WEBHOOK_SECRET;
  
  try {
    const isValid = dodoClient.webhooks.validateSignature(
      req.body,
      signature,
      webhookSecret
    );
    
    if (!isValid) {
      console.error('⚠️  Webhook signature verification failed');
      return res.status(400).send('Webhook Error: Invalid signature');
    }
    
    const event = JSON.parse(req.body);
    
    switch (event.event_type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data);
        break;
        
      case 'subscription.created':
      case 'subscription.updated':
        await handleSubscriptionUpdated(event.data);
        break;
        
      case 'subscription.deleted':
        await handleSubscriptionDeleted(event.data);
        break;
        
      case 'payment.succeeded':
        await handlePaymentSucceeded(event.data);
        break;
        
      case 'payment.failed':
        await handlePaymentFailed(event.data);
        break;
    }
    
    res.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

async function handleCheckoutCompleted(data) {
  const userId = data.metadata?.userId;
  const plan = data.metadata?.plan;
  
  if (!userId) {
    console.error('UserId not found in webhook data');
    return;
  }
  
  const user = await User.findById(userId);
  if (!user) {
    console.error('User not found:', userId);
    return;
  }
  
  user.subscription.plan = plan;
  user.subscription.status = 'active';
  user.subscription.dodoCustomerId = data.customer_id;
  user.subscription.dodoSubscriptionId = data.subscription_id;
  user.updateLimitsForPlan();
  
  await user.save();
  console.log(`✅ Subscription activated for user ${user.email} - Plan: ${plan}`);
  
  const emailService = require('../services/emailNotifications');
  await emailService.sendSubscriptionConfirmation(user.email, plan);
}

async function handleSubscriptionUpdated(data) {
  const user = await User.findById(data.metadata?.userId);
  if (!user) {
    const userByCustomer = await User.findOne({ 'subscription.dodoCustomerId': data.customer_id });
    if (!userByCustomer) {
      console.error('User not found for subscription:', data.subscription_id);
      return;
    }
    user = userByCustomer;
  }
  
  user.subscription.status = data.status;
  user.subscription.currentPeriodStart = new Date(data.current_period_start * 1000);
  user.subscription.currentPeriodEnd = new Date(data.current_period_end * 1000);
  user.subscription.cancelAtPeriodEnd = data.cancel_at_period_end;
  
  if (data.metadata?.plan) {
    user.subscription.plan = data.metadata.plan;
    user.updateLimitsForPlan();
  }
  
  await user.save();
  console.log(`✅ Subscription updated for user ${user.email} - Status: ${data.status}`);
}

async function handleSubscriptionDeleted(data) {
  const user = await User.findOne({ 'subscription.dodoSubscriptionId': data.subscription_id });
  if (!user) return;
  
  user.subscription.plan = 'free';
  user.subscription.status = 'canceled';
  user.updateLimitsForPlan();
  
  await user.save();
  console.log(`❌ Subscription canceled for user ${user.email}`);
  
  const emailService = require('../services/emailNotifications');
  await emailService.sendSubscriptionCanceled(user.email);
}

async function handlePaymentSucceeded(data) {
  const user = await User.findOne({ 'subscription.dodoCustomerId': data.customer_id });
  if (!user) return;
  
  console.log(`✅ Payment succeeded for user ${user.email} - Amount: $${data.amount}`);
  
  const emailService = require('../services/emailNotifications');
  await emailService.sendPaymentReceipt(user.email, data);
}

async function handlePaymentFailed(data) {
  const user = await User.findOne({ 'subscription.dodoCustomerId': data.customer_id });
  if (!user) return;
  
  user.subscription.status = 'past_due';
  await user.save();
  
  console.log(`⚠️  Payment failed for user ${user.email}`);
  
  const emailService = require('../services/emailNotifications');
  await emailService.sendPaymentFailed(user.email, data);
}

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

router.get('/usage', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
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
