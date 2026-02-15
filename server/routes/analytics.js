const express = require('express');
const router = express.Router();
const Lead = require('../models/Lead');
const auth = require('../middleware/auth');

/**
 * @route   GET /api/analytics/overview
 * @desc    Get overview analytics for dashboard
 * @access  Private
 */
router.get('/overview', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get all leads for user
    const allLeads = await Lead.find({ user: userId });
    
    // Calculate metrics
    const totalLeads = allLeads.length;
    const hotLeads = allLeads.filter(l => l.scoring?.classification === 'hot').length;
    const warmLeads = allLeads.filter(l => l.scoring?.classification === 'warm').length;
    const coldLeads = allLeads.filter(l => l.scoring?.classification === 'cold').length;
    
    // Average score
    const avgScore = totalLeads > 0 
      ? allLeads.reduce((sum, l) => sum + (l.scoring?.totalScore || 0), 0) / totalLeads 
      : 0;
    
    // Leads by status
    const leadsByStatus = {
      new: allLeads.filter(l => l.status === 'new').length,
      contacted: allLeads.filter(l => l.status === 'contacted').length,
      qualified: allLeads.filter(l => l.status === 'qualified').length,
      converted: allLeads.filter(l => l.status === 'converted').length,
      lost: allLeads.filter(l => l.status === 'lost').length,
    };
    
    // Top industries
    const industryCount = {};
    allLeads.forEach(lead => {
      const industry = lead.industry || 'Unknown';
      industryCount[industry] = (industryCount[industry] || 0) + 1;
    });
    const topIndustries = Object.entries(industryCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([industry, count]) => ({ industry, count }));
    
    // Top technologies
    const techCount = {};
    allLeads.forEach(lead => {
      (lead.enrichment?.technologies || []).forEach(tech => {
        techCount[tech] = (techCount[tech] || 0) + 1;
      });
    });
    const topTechnologies = Object.entries(techCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([technology, count]) => ({ technology, count }));
    
    // Conversion funnel
    const conversionFunnel = [
      { stage: 'New Leads', count: leadsByStatus.new },
      { stage: 'Contacted', count: leadsByStatus.contacted },
      { stage: 'Qualified', count: leadsByStatus.qualified },
      { stage: 'Converted', count: leadsByStatus.converted },
    ];
    
    // Leads created over time (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentLeads = allLeads.filter(l => l.createdAt >= thirtyDaysAgo);
    const leadsByDay = {};
    
    // Initialize all days
    for (let i = 0; i < 30; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      leadsByDay[dateStr] = 0;
    }
    
    // Count leads per day
    recentLeads.forEach(lead => {
      const dateStr = lead.createdAt.toISOString().split('T')[0];
      if (leadsByDay[dateStr] !== undefined) {
        leadsByDay[dateStr]++;
      }
    });
    
    const leadsOverTime = Object.entries(leadsByDay)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, count]) => ({ date, count }));
    
    // Company size distribution
    const sizeCount = {};
    allLeads.forEach(lead => {
      const size = lead.companySize || 'Unknown';
      sizeCount[size] = (sizeCount[size] || 0) + 1;
    });
    const companySizeDistribution = Object.entries(sizeCount)
      .map(([size, count]) => ({ size, count }));
    
    res.json({
      summary: {
        totalLeads,
        hotLeads,
        warmLeads,
        coldLeads,
        averageScore: Math.round(avgScore * 10) / 10,
        conversionRate: totalLeads > 0 
          ? Math.round((leadsByStatus.converted / totalLeads) * 1000) / 10 
          : 0
      },
      leadsByStatus,
      topIndustries,
      topTechnologies,
      conversionFunnel,
      leadsOverTime,
      companySizeDistribution
    });
    
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Server error fetching analytics', error: error.message });
  }
});

/**
 * @route   GET /api/analytics/scoring-distribution
 * @desc    Get distribution of lead scores
 * @access  Private
 */
router.get('/scoring-distribution', auth, async (req, res) => {
  try {
    const leads = await Lead.find({ user: req.user.id });
    
    // Create score buckets
    const buckets = {
      '0-20': 0,
      '21-40': 0,
      '41-60': 0,
      '61-80': 0,
      '81-100': 0
    };
    
    leads.forEach(lead => {
      const score = lead.scoring?.totalScore || 0;
      if (score <= 20) buckets['0-20']++;
      else if (score <= 40) buckets['21-40']++;
      else if (score <= 60) buckets['41-60']++;
      else if (score <= 80) buckets['61-80']++;
      else buckets['81-100']++;
    });
    
    const distribution = Object.entries(buckets).map(([range, count]) => ({
      scoreRange: range,
      count
    }));
    
    res.json({ distribution });
    
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @route   GET /api/analytics/performance
 * @desc    Get performance metrics and trends
 * @access  Private
 */
router.get('/performance', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    
    // Get leads from different time periods
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisWeek = new Date(now.setDate(now.getDate() - 7));
    
    const thisMonthLeads = await Lead.countDocuments({
      user: userId,
      createdAt: { $gte: thisMonth }
    });
    
    const lastMonthLeads = await Lead.countDocuments({
      user: userId,
      createdAt: { $gte: lastMonth, $lt: thisMonth }
    });
    
    const thisWeekLeads = await Lead.countDocuments({
      user: userId,
      createdAt: { $gte: thisWeek }
    });
    
    // Calculate growth rates
    const monthOverMonthGrowth = lastMonthLeads > 0 
      ? Math.round(((thisMonthLeads - lastMonthLeads) / lastMonthLeads) * 100) 
      : 0;
    
    // Get conversion metrics
    const allLeads = await Lead.find({ user: userId });
    const convertedLeads = allLeads.filter(l => l.status === 'converted');
    
    // Average time to conversion (in days)
    const avgTimeToConversion = convertedLeads.length > 0
      ? convertedLeads.reduce((sum, lead) => {
          const created = new Date(lead.createdAt);
          const updated = new Date(lead.updatedAt);
          const days = (updated - created) / (1000 * 60 * 60 * 24);
          return sum + days;
        }, 0) / convertedLeads.length
      : 0;
    
    res.json({
      leadsThisMonth: thisMonthLeads,
      leadsLastMonth: lastMonthLeads,
      leadsThisWeek: thisWeekLeads,
      monthOverMonthGrowth,
      totalConversions: convertedLeads.length,
      averageTimeToConversion: Math.round(avgTimeToConversion * 10) / 10,
      conversionRate: allLeads.length > 0 
        ? Math.round((convertedLeads.length / allLeads.length) * 1000) / 10 
        : 0
    });
    
  } catch (error) {
    console.error('Performance analytics error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
