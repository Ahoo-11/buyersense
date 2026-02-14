const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_...');
const { authMiddleware } = require('./auth');
const router = express.Router();

// Subscription plans
const PLANS = {
  starter: {
    priceId: process.env.STRIPE_STARTER_PRICE_ID || 'price_starter',
    name: 'Starter',
    price: 29,
    features: ['100 leads/month', 'Basic scoring', 'Email support']
  },
  professional: {
    priceId: process.env.STRIPE_PRO_PRICE_ID || 'price_pro',
    name: 'Professional', 
    price: 79,
    features: ['1,000 leads/month', 'Advanced scoring', 'Web scraping', 'Priority support']
  },
  enterprise: {
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID || 'price_enterprise',
    name: 'Enterprise',
    price: 199,
    features: ['Unlimited leads', 'Custom scoring', 'API access', 'Dedicated support']
  }
};

// Get available plans
router.get('/plans', (req, res) => {
  res.json({ plans: PLANS });
});

// Create checkout session
router.post('/checkout', authMiddleware, async (req, res) => {
  try {
    const { planId, successUrl, cancelUrl } = req.body;
    
    if (!PLANS[planId]) {
      return res.status(400).json({ error: 'Invalid plan ID' });
    }
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: PLANS[planId].priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: successUrl || `${process.env.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/pricing`,
      customer_email: req.user.email,
      metadata: {
        userId: req.user.userId,
        plan: planId
      }
    });
    
    res.json({ 
      checkoutUrl: session.url,
      sessionId: session.id 
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Verify checkout session
router.get('/checkout/:sessionId', authMiddleware, async (req, res) => {
  try {
    const session = await stripe.checkout.sessions.retrieve(req.params.sessionId);
    
    if (session.metadata.userId !== req.user.userId.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json({
      status: session.status,
      paymentStatus: session.payment_status,
      customerEmail: session.customer_email,
      plan: session.metadata.plan,
      subscriptionId: session.subscription
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create customer portal session
router.post('/portal', authMiddleware, async (req, res) => {
  try {
    // In a real app, you'd store customer IDs in your database
    const customers = await stripe.customers.list({
      email: req.user.email,
      limit: 1
    });
    
    if (customers.data.length === 0) {
      return res.status(404).json({ error: 'No subscription found' });
    }
    
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customers.data[0].id,
      return_url: `${process.env.FRONTEND_URL}/dashboard`
    });
    
    res.json({ portalUrl: portalSession.url });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Webhook endpoint for Stripe events
router.post('/webhook', express.raw({type: 'application/json'}), (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.log(`Webhook signature verification failed.`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  
  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      console.log('Payment succeeded:', event.data.object);
      // Update user subscription status in database
      break;
    case 'customer.subscription.deleted':
      console.log('Subscription cancelled:', event.data.object);
      // Update user subscription status in database
      break;
    case 'invoice.payment_failed':
      console.log('Payment failed:', event.data.object);
      // Handle failed payment
      break;
    default:
      console.log(`Unhandled event type ${event.type}`);
  }
  
  res.json({received: true});
});

// Get user subscription status
router.get('/subscription', authMiddleware, async (req, res) => {
  try {
    // In a real app, you'd store this info in your database
    const customers = await stripe.customers.list({
      email: req.user.email,
      limit: 1
    });
    
    if (customers.data.length === 0) {
      return res.json({ 
        hasSubscription: false,
        plan: 'free'
      });
    }
    
    const subscriptions = await stripe.subscriptions.list({
      customer: customers.data[0].id,
      status: 'active',
      limit: 1
    });
    
    if (subscriptions.data.length === 0) {
      return res.json({ 
        hasSubscription: false,
        plan: 'free'
      });
    }
    
    const subscription = subscriptions.data[0];
    const planId = Object.keys(PLANS).find(key => 
      PLANS[key].priceId === subscription.items.data[0].price.id
    );
    
    res.json({
      hasSubscription: true,
      plan: planId || 'unknown',
      status: subscription.status,
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      cancelAtPeriodEnd: subscription.cancel_at_period_end
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
