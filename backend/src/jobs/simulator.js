import pool from '../config/database.js';
import dotenv from 'dotenv';

dotenv.config();

const SIMULATOR_INTERVAL = parseInt(process.env.SIMULATOR_INTERVAL_MS) || 10000; // 10 seconds
const CHECKINS_PER_INTERVAL = parseInt(process.env.SIMULATOR_CHECKINS_PER_INTERVAL) || 30;

console.log('🎲 LivePulse Data Simulator');
console.log(`   Interval: ${SIMULATOR_INTERVAL}ms`);
console.log(`   Check-ins per interval: ${CHECKINS_PER_INTERVAL}`);
console.log('');

let activeMembers = [];
let gyms = [];

async function initialize() {
  console.log('Initializing simulator...');
  
  // Load gyms
  const gymResult = await pool.query('SELECT id, name, capacity FROM gyms WHERE status = \'active\'');
  gyms = gymResult.rows;
  console.log(`✓ Loaded ${gyms.length} gyms`);
  
  // Load active members
  const memberResult = await pool.query('SELECT id, gym_id FROM members WHERE status = \'active\'');
  activeMembers = memberResult.rows;
  console.log(`✓ Loaded ${activeMembers.length} active members`);
  
  console.log('✅ Simulator initialized\n');
}

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getCurrentHour() {
  return new Date().getHours();
}

function getPeakHourMultiplier() {
  const hour = getCurrentHour();
  
  // Peak hours: 6-9 AM and 5-8 PM
  if ((hour >= 6 && hour <= 9) || (hour >= 17 && hour <= 20)) {
    return 2.5; // 2.5x more check-ins during peak hours
  }
  
  // Off-peak: 10 PM - 5 AM
  if (hour >= 22 || hour <= 5) {
    return 0.2; // 20% of normal activity
  }
  
  // Normal hours
  return 1.0;
}

async function simulateCheckins() {
  const client = await pool.connect();
  
  try {
    const multiplier = getPeakHourMultiplier();
    const numCheckins = Math.floor(CHECKINS_PER_INTERVAL * multiplier);
    
    console.log(`[${new Date().toLocaleTimeString()}] Simulating ${numCheckins} check-ins (${multiplier}x multiplier)`);
    
    for (let i = 0; i < numCheckins; i++) {
      const member = randomChoice(activeMembers);
      
      // Check if member is already checked in
      const existingCheckin = await client.query(
        'SELECT id FROM checkins WHERE member_id = $1 AND checked_out IS NULL',
        [member.id]
      );
      
      if (existingCheckin.rows.length > 0) {
        // Member is checked in, maybe check them out (50% chance)
        if (Math.random() > 0.5) {
          await client.query(
            'UPDATE checkins SET checked_out = NOW() WHERE id = $1',
            [existingCheckin.rows[0].id]
          );
          console.log(`  ← Member checked out`);
        }
      } else {
        // Check in the member
        await client.query(
          `INSERT INTO checkins (member_id, gym_id, checked_in)
           VALUES ($1, $2, NOW())`,
          [member.id, member.gym_id]
        );
        
        // Update last_checkin_at
        await client.query(
          'UPDATE members SET last_checkin_at = NOW() WHERE id = $1',
          [member.id]
        );
        
        console.log(`  → Member checked in`);
      }
    }
    
    console.log(`✓ Simulation cycle completed\n`);
  } catch (error) {
    console.error('Simulation error:', error);
  } finally {
    client.release();
  }
}

async function simulateCheckouts() {
  const client = await pool.connect();
  
  try {
    // Find check-ins that have been active for 30+ minutes and randomly check some out
    const result = await client.query(`
      SELECT id
      FROM checkins
      WHERE checked_out IS NULL
        AND checked_in < NOW() - INTERVAL '30 minutes'
        AND RANDOM() < 0.3  -- 30% chance of checking out
      LIMIT 10
    `);
    
    for (const row of result.rows) {
      await client.query(
        'UPDATE checkins SET checked_out = NOW() WHERE id = $1',
        [row.id]
      );
    }
    
    if (result.rows.length > 0) {
      console.log(`  ← Auto-checked out ${result.rows.length} members (30+ min sessions)`);
    }
  } catch (error) {
    console.error('Checkout simulation error:', error);
  } finally {
    client.release();
  }
}

async function simulatePayments() {
  const client = await pool.connect();
  
  try {
    // Randomly generate 0-3 payments per interval
    const numPayments = randomInt(0, 3);
    
    if (numPayments === 0) return;
    
    const planPrices = { monthly: 50, quarterly: 135, annual: 480 };
    const planTypes = ['monthly', 'quarterly', 'annual'];
    
    for (let i = 0; i < numPayments; i++) {
      const member = randomChoice(activeMembers);
      const planType = randomChoice(planTypes);
      
      await client.query(
        `INSERT INTO payments (member_id, gym_id, amount, plan_type, payment_type, paid_at)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [
          member.id,
          member.gym_id,
          planPrices[planType],
          planType,
          Math.random() > 0.5 ? 'renewal' : 'new'
        ]
      );
    }
    
    console.log(`  💰 Generated ${numPayments} payment(s)`);
  } catch (error) {
    console.error('Payment simulation error:', error);
  } finally {
    client.release();
  }
}

async function runSimulation() {
  await simulateCheckins();
  await simulateCheckouts();
  await simulatePayments();
}

// Main
(async () => {
  await initialize();
  
  console.log('🚀 Starting simulation loop...\n');
  
  // Run immediately
  await runSimulation();
  
  // Then run on interval
  setInterval(runSimulation, SIMULATOR_INTERVAL);
})();
