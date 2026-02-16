import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function Pricing() {
  const [loading, setLoading] = useState(null);
  const navigate = useNavigate();

  const plans = [
    {
      id: 'starter',
      name: 'Starter',
      price: 29,
      features: [
        '500 leads per month',
        'Basic lead scoring',
        'Email support',
        'Web scraping API access',
        'CSV export'
      ],
      cta: 'Start Free Trial'
    },
    {
      id: 'professional',
      name: 'Professional',
      price: 79,
      popular: true,
      features: [
        '2,000 leads per month',
        'Advanced lead scoring',
        'Web scraping with bulk imports',
        'Priority support',
        'API access',
        'Custom integrations',
        'Analytics dashboard'
      ],
      cta: 'Start Free Trial'
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      price: 199,
      features: [
        'Unlimited leads',
        'Custom scoring algorithms',
        'Dedicated account manager',
        '24/7 support',
        'Full API access',
        'White-label options',
        'Advanced analytics',
        'Custom data sources'
      ],
      cta: 'Contact Sales'
    }
  ];

  const handleSelectPlan = async (planId) => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      navigate('/login');
      return;
    }

    setLoading(planId);

    try {
      const response = await axios.post(
        '/api/payments/checkout',
        {
          planId,
          successUrl: `${window.location.origin}/dashboard?checkout=success`,
          cancelUrl: `${window.location.origin}/pricing`
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      // Redirect to DodoPayments checkout
      window.location.href = response.data.url;
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to start checkout. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="pricing-page">
      <div className="pricing-header">
        <h1>Choose Your Plan</h1>
        <p>Start with a 14-day free trial. No credit card required.</p>
      </div>

      <div className="pricing-grid">
        {plans.map((plan) => (
          <div 
            key={plan.id} 
            className={`pricing-card ${plan.popular ? 'popular' : ''}`}
          >
            {plan.popular && (
              <div className="popular-badge">Most Popular</div>
            )}
            
            <h2>{plan.name}</h2>
            
            <div className="price">
              <span className="currency">$</span>
              <span className="amount">{plan.price}</span>
              <span className="period">/month</span>
            </div>

            <ul className="features-list">
              {plan.features.map((feature, index) => (
                <li key={index}>
                  <span className="checkmark">✓</span>
                  {feature}
                </li>
              ))}
            </ul>

            <button
              onClick={() => handleSelectPlan(plan.id)}
              disabled={loading === plan.id}
              className={`select-plan-button ${plan.popular ? 'popular' : ''}`}
            >
              {loading === plan.id ? 'Loading...' : plan.cta}
            </button>
          </div>
        ))}
      </div>

      <div className="pricing-faq">
        <h2>Frequently Asked Questions</h2>
        
        <div className="faq-item">
          <h3>Can I change plans later?</h3>
          <p>Yes! You can upgrade or downgrade your plan at any time from your dashboard.</p>
        </div>

        <div className="faq-item">
          <h3>What payment methods do you accept?</h3>
          <p>We accept all major credit cards, debit cards, and ACH transfers through DodoPayments.</p>
        </div>

        <div className="faq-item">
          <h3>Is there a free trial?</h3>
          <p>Yes! All plans come with a 14-day free trial. No credit card required to start.</p>
        </div>

        <div className="faq-item">
          <h3>What happens when I exceed my lead limit?</h3>
          <p>We'll notify you when you're approaching your limit. You can upgrade anytime or wait until next month.</p>
        </div>
      </div>
    </div>
  );
}

export default Pricing;
