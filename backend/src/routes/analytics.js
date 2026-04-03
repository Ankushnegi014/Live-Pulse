import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// GET /api/analytics/revenue-heatmap/:gymId - 7-day revenue heatmap
router.get('/revenue-heatmap/:gymId', async (req, res) => {
  try {
    const { gymId } = req.params;
    
    const result = await pool.query(
      `SELECT 
        paid_at::date as date,
        EXTRACT(DOW FROM paid_at)::integer as day_of_week,
        SUM(amount) as revenue,
        COUNT(*) as payment_count
       FROM payments
       WHERE gym_id = $1 
         AND paid_at >= CURRENT_DATE - INTERVAL '7 days'
       GROUP BY paid_at::date, day_of_week
       ORDER BY date`,
      [gymId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching revenue heatmap:', error);
    res.status(500).json({ error: 'Failed to fetch revenue heatmap' });
  }
});

// GET /api/analytics/membership-distribution/:gymId - Membership distribution
router.get('/membership-distribution/:gymId', async (req, res) => {
  try {
    const { gymId } = req.params;
    
    const result = await pool.query(
      `SELECT 
        plan_type,
        COUNT(*) as member_count,
        ROUND((COUNT(*)::decimal / SUM(COUNT(*)) OVER ()) * 100, 2) as percentage
       FROM members
       WHERE gym_id = $1 AND status = 'active'
       GROUP BY plan_type
       ORDER BY member_count DESC`,
      [gymId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching membership distribution:', error);
    res.status(500).json({ error: 'Failed to fetch membership distribution' });
  }
});

// GET /api/analytics/peak-hours/:gymId - Peak hours analysis
router.get('/peak-hours/:gymId', async (req, res) => {
  try {
    const { gymId } = req.params;
    
    const result = await pool.query(
      `SELECT 
        EXTRACT(HOUR FROM checked_in)::integer as hour,
        COUNT(*) as checkin_count
       FROM checkins
       WHERE gym_id = $1 
         AND checked_in >= NOW() - INTERVAL '7 days'
       GROUP BY hour
       ORDER BY hour`,
      [gymId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching peak hours:', error);
    res.status(500).json({ error: 'Failed to fetch peak hours' });
  }
});

// GET /api/analytics/revenue-volatility/:gymId - Revenue comparison (last 7 vs previous 7)
router.get('/revenue-volatility/:gymId', async (req, res) => {
  try {
    const { gymId } = req.params;
    
    const result = await pool.query(
      `WITH last_7_days AS (
        SELECT 
          paid_at::date as date,
          SUM(amount) as revenue
        FROM payments
        WHERE gym_id = $1 
          AND paid_at >= CURRENT_DATE - INTERVAL '7 days'
          AND paid_at < CURRENT_DATE
        GROUP BY paid_at::date
      ),
      previous_7_days AS (
        SELECT 
          paid_at::date as date,
          SUM(amount) as revenue
        FROM payments
        WHERE gym_id = $1 
          AND paid_at >= CURRENT_DATE - INTERVAL '14 days'
          AND paid_at < CURRENT_DATE - INTERVAL '7 days'
        GROUP BY paid_at::date
      )
      SELECT 
        'last_7_days' as period,
        COALESCE(SUM(revenue), 0) as total_revenue,
        COALESCE(AVG(revenue), 0) as avg_daily_revenue
      FROM last_7_days
      UNION ALL
      SELECT 
        'previous_7_days' as period,
        COALESCE(SUM(revenue), 0) as total_revenue,
        COALESCE(AVG(revenue), 0) as avg_daily_revenue
      FROM previous_7_days`,
      [gymId]
    );
    
    const lastWeek = result.rows.find(r => r.period === 'last_7_days') || 
                     { total_revenue: 0, avg_daily_revenue: 0 };
    const previousWeek = result.rows.find(r => r.period === 'previous_7_days') || 
                         { total_revenue: 0, avg_daily_revenue: 0 };
    
    const change = previousWeek.total_revenue > 0 
      ? ((lastWeek.total_revenue - previousWeek.total_revenue) / previousWeek.total_revenue) * 100
      : 0;
    
    res.json({
      lastWeek,
      previousWeek,
      changePercentage: change.toFixed(2)
    });
  } catch (error) {
    console.error('Error fetching revenue volatility:', error);
    res.status(500).json({ error: 'Failed to fetch revenue volatility' });
  }
});

// GET /api/analytics/churn-risk/:gymId - Members at risk of churning
router.get('/churn-risk/:gymId', async (req, res) => {
  try {
    const { gymId } = req.params;
    
    const result = await pool.query(
      `SELECT 
        m.id,
        m.name,
        m.email,
        m.plan_type,
        m.last_checkin_at,
        EXTRACT(DAY FROM NOW() - m.last_checkin_at)::integer as days_inactive,
        CASE 
          WHEN m.last_checkin_at IS NULL THEN 'never_checked_in'
          WHEN NOW() - m.last_checkin_at > INTERVAL '30 days' THEN '30_plus_days'
          WHEN NOW() - m.last_checkin_at > INTERVAL '21 days' THEN '21_30_days'
          WHEN NOW() - m.last_checkin_at > INTERVAL '14 days' THEN '14_21_days'
          ELSE 'active'
        END as risk_category
       FROM members m
       WHERE m.gym_id = $1 
         AND m.status = 'active'
         AND (m.last_checkin_at IS NULL OR NOW() - m.last_checkin_at > INTERVAL '14 days')
       ORDER BY m.last_checkin_at ASC NULLS FIRST`,
      [gymId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching churn risk:', error);
    res.status(500).json({ error: 'Failed to fetch churn risk report' });
  }
});

export default router;
