import pool from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

// Exact gym specifications from Section 2
const GYMS = [
  { name: 'WTF Gyms — LocInit', city: 'New Delhi', capacity: 220, opens_at: '05:30', closes_at: '22:30' },
  { name: 'WTF Gyms — Velociterry', city: 'Mumbai', capacity: 180, opens_at: '06:00', closes_at: '22:00' },
  { name: 'WTF Gyms — Churchgit Place', city: 'New Delhi', capacity: 160, opens_at: '06:00', closes_at: '22:00' },
  { name: 'WTF Gyms — Bandra West', city: 'Mumbai', capacity: 200, opens_at: '05:30', closes_at: '23:30' },
  { name: 'WTF Gyms — Powai', city: 'Mumbai', capacity: 250, opens_at: '05:30', closes_at: '23:30' },
  { name: 'WTF Gyms — Salt Lake', city: 'Kolkata', capacity: 120, opens_at: '06:00', closes_at: '21:00' },
  { name: 'WTF Gyms — Kormangla', city: 'Bangalore', capacity: 200, opens_at: '05:30', closes_at: '22:00' },
  { name: 'WTF Gyms — Sahakra', city: 'Hyderabad', capacity: 160, opens_at: '06:00', closes_at: '22:00' }
];

// Member distribution per gym (Section 3.1)
const MEMBER_DISTRIBUTION = {
  'WTF Gyms — LocInit': { count: 665, monthly: 325, quarterly: 195, annual: 145 },
  'WTF Gyms — Velociterry': { count: 665, monthly: 220, quarterly: 220, annual: 225 },
  'WTF Gyms — Churchgit Place': { count: 665, monthly: 220, quarterly: 225, annual: 220 },
  'WTF Gyms — Bandra West': { count: 785, monthly: 300, quarterly: 300, annual: 185 },
  'WTF Gyms — Powai': { count: 850, monthly: 240, quarterly: 240, annual: 370 },
  'WTF Gyms — Salt Lake': { count: 850, monthly: 240, quarterly: 240, annual: 370 },
  'WTF Gyms — Kormangla': { count: 850, monthly: 240, quarterly: 240, annual: 370 },
  'WTF Gyms — Sahakra': { count: 850, monthly: 240, quarterly: 240, annual: 370 }
};

// Plan prices
const PLAN_PRICES = {
  monthly: 50,
  quarterly: 135,
  annual: 480
};

// Churn risk distribution (Section 3.2)
const CHURN_DISTRIBUTION = {
  active: 0.88,           // 88% active
  '14_21_days': 0.05,     // 5%
  '21_30_days': 0.04,     // 4%
  '30_plus_days': 0.02,   // 2%
  never_checked_in: 0.01  // 1%
};

// Member name pool
const FIRST_NAMES = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Arnav', 'Dhruv', 'Krishna', 'Atharva',
  'Aadhya', 'Ananya', 'Pari', 'Anika', 'Navya', 'Diya', 'Myra', 'Sara', 'Jiya', 'Shanaya'];
const LAST_NAMES = ['Sharma', 'Verma', 'Patel', 'Kumar', 'Singh', 'Gupta', 'Reddy', 'Jain', 'Mehta', 'Nair'];

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateMemberName() {
  return `${randomChoice(FIRST_NAMES)} ${randomChoice(LAST_NAMES)}`;
}

function getChurnCategory() {
  const rand = Math.random();
  let cumulative = 0;

  for (const [category, probability] of Object.entries(CHURN_DISTRIBUTION)) {
    cumulative += probability;
    if (rand <= cumulative) return category;
  }

  return 'active';
}

function getLastCheckinDate(churnCategory) {
  const now = new Date();

  if (churnCategory === 'never_checked_in') return null;
  if (churnCategory === 'active') {
    // Random date within last 14 days
    return randomDate(new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000), now);
  }
  if (churnCategory === '14_21_days') {
    return randomDate(new Date(now.getTime() - 21 * 24 * 60 * 60 * 1000), new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000));
  }
  if (churnCategory === '21_30_days') {
    return randomDate(new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), new Date(now.getTime() - 21 * 24 * 60 * 60 * 1000));
  }
  if (churnCategory === '30_plus_days') {
    return randomDate(new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000), new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000));
  }

  return null;
}

async function seed() {
  const client = await pool.connect();

  try {
    // Start transaction for better performance
    await client.query('BEGIN');
    console.log('🌱 Starting database seeding...\n');

    // Clear existing data
    console.log('Clearing existing data...');
    await client.query('TRUNCATE gyms, members, checkins, payments, anomalies CASCADE');
    
    // Seed gyms
    console.log('Seeding gyms...');
    const gymData = [];

    // Check if gyms already exist
    const existingGyms = await client.query('SELECT id, name FROM gyms');

    if (existingGyms.rows.length > 0) {
      console.log(`Found ${existingGyms.rows.length} existing gyms, using them...`);
      gymData.push(...existingGyms.rows);
    } else {
      // Create new gyms
      for (const gym of GYMS) {
        const result = await client.query(
          `INSERT INTO gyms (name, city, address, capacity, status, opens_at, closes_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id, name`,
          [
            gym.name,
            gym.city,
            `${randomInt(100, 999)} Main St, ${gym.city}`,
            gym.capacity,
            'active',
            gym.opens_at,
            gym.closes_at
          ]
        );
        gymData.push(result.rows[0]);
        console.log(`✓ Created gym: ${gym.name}`);
      }
    }

    // Seed members based on distribution
    console.log('\nSeeding members...');
    const memberIds = [];
    const memberTypes = ['new', 'renewal'];

    for (const gym of gymData) {
      const distribution = MEMBER_DISTRIBUTION[gym.name];
      if (!distribution) {
        console.warn(`⚠ No distribution found for ${gym.name}, skipping...`);
        continue;
      }

      // Create members for each plan type according to distribution
      const planConfigs = [
        { type: 'monthly', count: distribution.monthly },
        { type: 'quarterly', count: distribution.quarterly },
        { type: 'annual', count: distribution.annual }
      ];

      for (const planConfig of planConfigs) {
        for (let i = 0; i < planConfig.count; i++) {
          const churnCategory = getChurnCategory();
          const joinedAt = randomDate(new Date(2023, 0, 1), new Date());
          const planExpires = new Date(joinedAt);

          if (planConfig.type === 'monthly') planExpires.setMonth(planExpires.getMonth() + 1);
          else if (planConfig.type === 'quarterly') planExpires.setMonth(planExpires.getMonth() + 3);
          else planExpires.setFullYear(planExpires.getFullYear() + 1);

          const status = churnCategory === 'never_checked_in' || churnCategory.includes('days') ? 'active' : 'active';
          const lastCheckinAt = getLastCheckinDate(churnCategory);

          const result = await client.query(
            `INSERT INTO members (gym_id, name, email, phone, plan_type, member_type, status, joined_at, plan_expires_at, last_checkin_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING id`,
            [
              gym.id,
              generateMemberName(),
              `member${i}_${planConfig.type}@${gym.name.toLowerCase().replace(/\s+/g, '')}.com`,
              `+91-${randomInt(70000, 99999)}-${randomInt(10000, 99999)}`,
              planConfig.type,
              randomChoice(memberTypes),
              status,
              joinedAt,
              planExpires,
              lastCheckinAt
            ]
          );
          memberIds.push({ id: result.rows[0].id, gymId: gym.id, gymName: gym.name, planType: planConfig.type, status, churnCategory });
        }
      }
      console.log(`✓ Created ${distribution.count} members for ${gym.name}`);
    }

    console.log(`\n✓ Total members created: ${memberIds.length}`);

    // Seed historical check-ins (last 90 days) - BATCH INSERT
    console.log('\nSeeding historical check-ins...');
    const now = new Date();
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    let checkinCount = 0;
    const checkinBatch = [];
    const BATCH_SIZE = 5000; // Increased batch size for faster inserts
    const totalMembers = memberIds.length;
    let processedMembers = 0;

    for (const member of memberIds) {
      processedMembers++;
      // Skip members who never checked in
      if (member.churnCategory === 'never_checked_in') {
        continue;
      }

      // Determine check-in pattern based on churn category (reduced for faster seeding)
      let numCheckins = 0;
      let checkinStartDate = ninetyDaysAgo;
      let checkinEndDate = now;

      if (member.churnCategory === 'active') {
        numCheckins = randomInt(8, 15); // Reduced from 15-30
        checkinEndDate = now;
      } else if (member.churnCategory === '14_21_days') {
        numCheckins = randomInt(4, 8); // Reduced from 8-15
        checkinEndDate = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
      } else if (member.churnCategory === '21_30_days') {
        numCheckins = randomInt(3, 6); // Reduced from 5-12
        checkinEndDate = new Date(now.getTime() - 21 * 24 * 60 * 60 * 1000);
      } else if (member.churnCategory === '30_plus_days') {
        numCheckins = randomInt(2, 4); // Reduced from 3-8
        checkinEndDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }

      for (let i = 0; i < numCheckins; i++) {
        const checkedIn = randomDate(checkinStartDate, checkinEndDate);
        const checkedOut = new Date(checkedIn.getTime() + randomInt(45, 90) * 60 * 1000);

        checkinBatch.push([member.id, member.gymId, checkedIn, checkedOut]);
        checkinCount++;

        // Insert batch when it reaches BATCH_SIZE
        if (checkinBatch.length >= BATCH_SIZE) {
          const values = checkinBatch.map((_, idx) =>
            `($${idx * 4 + 1}, $${idx * 4 + 2}, $${idx * 4 + 3}, $${idx * 4 + 4})`
          ).join(', ');

          await client.query(
            `INSERT INTO checkins (member_id, gym_id, checked_in, checked_out) VALUES ${values}`,
            checkinBatch.flat()
          );

          const progress = ((processedMembers / totalMembers) * 100).toFixed(1);
          console.log(`  ... ${checkinCount} check-ins created (${progress}% members processed)`);
          checkinBatch.length = 0; // Clear batch
        }
      }
    }

    // Insert remaining check-ins
    if (checkinBatch.length > 0) {
      const values = checkinBatch.map((_, idx) =>
        `($${idx * 4 + 1}, $${idx * 4 + 2}, $${idx * 4 + 3}, $${idx * 4 + 4})`
      ).join(', ');

      await client.query(
        `INSERT INTO checkins (member_id, gym_id, checked_in, checked_out) VALUES ${values}`,
        checkinBatch.flat()
      );
    }

    console.log(`✓ Created ${checkinCount} historical check-ins`);

    // Seed payments (last 60 days) - BATCH INSERT
    console.log('\nSeeding payments...');
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    let paymentCount = 0;
    const paymentBatch = [];

    for (const member of memberIds) {
      const numPayments = randomInt(1, 2);

      for (let i = 0; i < numPayments; i++) {
        const paidAt = randomDate(sixtyDaysAgo, now);

        paymentBatch.push([
          member.id,
          member.gymId,
          PLAN_PRICES[member.planType],
          member.planType,
          randomChoice(['new', 'renewal']),
          paidAt
        ]);
        paymentCount++;

        // Insert batch when it reaches BATCH_SIZE
        if (paymentBatch.length >= BATCH_SIZE) {
          const values = paymentBatch.map((_, idx) =>
            `($${idx * 6 + 1}, $${idx * 6 + 2}, $${idx * 6 + 3}, $${idx * 6 + 4}, $${idx * 6 + 5}, $${idx * 6 + 6})`
          ).join(', ');

          await client.query(
            `INSERT INTO payments (member_id, gym_id, amount, plan_type, payment_type, paid_at) VALUES ${values}`,
            paymentBatch.flat()
          );

          console.log(`  ... ${paymentCount} payments created`);
          paymentBatch.length = 0; // Clear batch
        }
      }
    }

    // Insert remaining payments
    if (paymentBatch.length > 0) {
      const values = paymentBatch.map((_, idx) =>
        `($${idx * 6 + 1}, $${idx * 6 + 2}, $${idx * 6 + 3}, $${idx * 6 + 4}, $${idx * 6 + 5}, $${idx * 6 + 6})`
      ).join(', ');

      await client.query(
        `INSERT INTO payments (member_id, gym_id, amount, plan_type, payment_type, paid_at) VALUES ${values}`,
        paymentBatch.flat()
      );
    }

    console.log(`✓ Created ${paymentCount} payment records`);

    // Seed pre-built anomaly test scenarios (Section 6)
    console.log('\nSeeding anomaly test scenarios...');

    // Scenario A: Zero Check-in Alert (Velociterry Gym)
    const velociterryGym = gymData.find(g => g.name === 'WTF Gyms — Velociterry');
    if (velociterryGym) {
      await client.query(
        `INSERT INTO anomalies (gym_id, type, severity, message, detected_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          velociterryGym.id,
          'zero_checkins',
          'warning',
          'No check-ins detected in the last hour',
          new Date(now.getTime() - 30 * 60 * 1000) // 30 minutes ago
        ]
      );
      console.log('✓ Created Scenario A: Zero Check-in Alert (Velociterry)');
    }

    // Scenario B: Capacity Breach Alert (Bandra West Gym)
    const bandraWestGym = gymData.find(g => g.name === 'WTF Gyms — Bandra West');
    if (bandraWestGym) {
      await client.query(
        `INSERT INTO anomalies (gym_id, type, severity, message, detected_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          bandraWestGym.id,
          'capacity_breach',
          'critical',
          'Capacity exceeded: 210/200 members currently checked in',
          new Date(now.getTime() - 15 * 60 * 1000) // 15 minutes ago
        ]
      );
      console.log('✓ Created Scenario B: Capacity Breach Alert (Bandra West)');
    }

    // Scenario C: Revenue Drop Alert (Salt Lake Gym)
    const saltLakeGym = gymData.find(g => g.name === 'WTF Gyms — Salt Lake');
    if (saltLakeGym) {
      await client.query(
        `INSERT INTO anomalies (gym_id, type, severity, message, revenue_drop, detected_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          saltLakeGym.id,
          'revenue_drop',
          'warning',
          'Revenue dropped by 23% compared to last week',
          23.00,
          new Date(now.getTime() - 45 * 60 * 1000) // 45 minutes ago
        ]
      );
      console.log('✓ Created Scenario C: Revenue Drop Alert (Salt Lake)');
    }

    // Refresh materialized view
    console.log('\nRefreshing materialized view...');
    await client.query('REFRESH MATERIALIZED VIEW gym_hourly_stats');
    console.log('✓ Materialized view refreshed');

    // Commit transaction
    await client.query('COMMIT');
    console.log('✓ Transaction committed');

    console.log('\n✅ Database seeding completed successfully!');
    console.log(`\nSummary:`);
    console.log(`- Gyms: ${gymData.length}`);
    console.log(`- Members: ${memberIds.length}`);
    console.log(`- Check-ins: ${checkinCount}`);
    console.log(`- Payments: ${paymentCount}`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
