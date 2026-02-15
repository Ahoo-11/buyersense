const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_demo');
const { authMiddleware } = require('./auth');
const router = express.Router();

// Subscription plans
const PLANS = {
  starter: {
    priceId: process.env.STRIPE_STARTER_PRICE_ID || 'price_starter',
    name: 'Starter',
    price: 29,
    features: ['100 leads/month', 'Basic scoring', 'Email support', 'Social listening (2 platforms)', 'CSV export']
  },
  professional: {
    priceId: process.env.STRIPE_PRO_PRICE_ID || 'price_pro',
    name: 'Professional', 
    price: 79,
    features: ['1,000 leads/month', 'Advanced AI scoring', 'Web scraping', 'All social platforms', 'Priority support', 'API access']
  },
  enterprise: {
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID || 'price_enterprise',
    name: 'Enterprise',
    price: 199,
    features: ['Unlimited leads', 'Custom scoring models', 'White-label option', 'Dedicated support', 'Team collaboration', 'SLA guarantee']
  }
};

// Get available plans
router.get('/plans', (req, res) => {
  res.json({ 
    success: true,
    plans: PLANS 
  });
});

// Create checkout session
router.post('/checkout', authMiddleware, async (req, res) => {
  try {
    const { planId, successUrl, cancelUrl } = req.body;
    
    if (!PLANS[planId]) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid plan ID. Choose from: starter, professional, enterprise' 
      });
    }
    
    // Demo mode: return mock session
    if (process.env.STRIPE_SECRET_KEY === 'sk_test_demo' || !process.env.STRIPE_SECRET_KEY) {
      return res.json({
        success: true,
        demo: true,
        message: 'Stripe demo mode - configure STRIPE_SECRET_KEY for live payments',
        checkoutUrl: '/demo-payment?plan=' + planId,
        sessionId: 'demo_session_' + Date.now(),
        plan: PLANS[planId]
      });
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
      success: true,
      checkoutUrl: session.url,
      sessionId: session.id,
      plan: PLANS[planId]
    });
    
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Verify checkout session
router.get('/checkout/:sessionId', authMiddleware, async (req, res) => {
  try {
    // Demo mode
    if (req.params.sessionId.startsWith('demo_session')) {
      return res.json({
        success: true,
        demo: true,
        status: 'complete',
        plan: 'professional',
        message: 'Demo subscription activated'
      });
    }
    
    const session = await stripe.checkout.sessions.retrieve(req.params.sessionId);
    
    if (session.metadata.userId !== req.user.userId.toString()) {
      return res.status(403).json({ 
        success: false,
        error: 'Access denied' 
      });
    }
    
    res.json({
      success: true,
      status: session.status,
      plan: session.metadata.plan,
      customerId: session.customer,
      subscriptionId: session.subscription
    });
    
  } catch (error) {
    console.error('Session verification error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get current subscription
router.get('/subscription', authMiddleware, async (req, res) => {
  try {
    // Demo mode
    if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY === 'sk_test_demo') {
      return res.json({
        success: true,
        demo: true,
        subscription: {
          plan: 'professional',
          status: 'active',
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          cancelAtPeriodEnd: false
        }
      });
    }
    
    // In a real app, you'd store customerId in user model
    // For now, return demo data
    res.json({
      success: true,
      message: 'Connect Stripe customer ID to user account for live subscriptions',
      subscription: null
    });
    
  } catch (error) {
    console.error('Subscription fetch error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Cancel subscription
router.post('/cancel', authMiddleware, async (req, res) => {
  try {
    const { subscriptionId } = req.body;
    
    // Demo mode
    if (!subscriptionId || subscriptionId.startsWith('demo')) {
      return res.json({
        success: true,
        demo: true,
        message: 'Demo subscription cancelled'
      });
    }
    
    const subscription = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true
    });
    
    res.json({
      success: true,
      message: 'Subscription will be cancelled at period end',
      cancelAt: subscription.cancel_at
    });
    
  } catch (error) {
    console.error('Cancellation error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Stripe webhook handler
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  
  if (!webhookSecret) {
    console.log('Webhook received but no STRIPE_WEBHOOK_SECRET configured');
    return res.sendStatus(400);
  }
  
  try {
    const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    
    console.log('Webhook event received:', event.type);
    
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object;
        // Update user subscription status in database
        console.log('Checkout completed for user:', session.metadata.userId);
        console.log('Plan:', session.metadata.plan);
        // TODO: Update user model with subscription details
        break;
        
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        const subscription = event.data.object;
        console.log('Subscription updated:', subscription.id, subscription.status);
        // TODO: Update user model with new status
        break;
        
      case 'invoice.payment_failed':
        const invoice = event.data.object;
        console.log('Payment failed for:', invoice.customer);
        // TODO: Notify user of payment failure
        break;
    }
    
    res.json({ received: true });
    
  } catch (error) {
    console.error('Webhook error:', error.message);
    res.status(400).send(`Webhook Error: ${error.message}`);
  }
});

// Usage tracking endpoint (for quota management)
router.get('/usage', authMiddleware, async (req, res) => {
  try {
    // TODO: Implement actual usage tracking from database
    // For now, return demo data
    res.json({
      success: true,
      usage: {
        leadsThisMonth: 47,
        scrapingRequestsToday: 12,
        plan: 'professional',
        limits: {
          leads: 1000,
          scrapingDaily: 100
        },
        percentUsed: {
          leads: 4.7,
          scraping: 12
        }
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

module.exports = router;
