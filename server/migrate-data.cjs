/**
 * Migration script to import existing firm/contact data into SQLite database
 * Run once to populate the database with the existing seed data
 */

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');

const dbPath = path.join(__dirname, 'vc-crm.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

console.log('Starting database migration...');

// Initialize schema (same as database.js)
function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'user' CHECK(role IN ('admin', 'user')),
      avatar TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      theme TEXT DEFAULT 'light',
      dashboard_layout TEXT DEFAULT 'default',
      default_view TEXT DEFAULT 'dashboard',
      notifications_email INTEGER DEFAULT 1,
      notifications_browser INTEGER DEFAULT 1,
      items_per_page INTEGER DEFAULT 25,
      preferences_json TEXT DEFAULT '{}',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      revoked INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS rounds (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      target_amount INTEGER,
      currency TEXT DEFAULT 'USD',
      status TEXT DEFAULT 'Active',
      start_date DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS firms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      stage TEXT,
      focus TEXT,
      fund_size TEXT,
      cheque_size TEXT,
      potential_cheque_size INTEGER DEFAULT 0,
      website TEXT,
      status TEXT DEFAULT 'Target',
      notes TEXT,
      insights TEXT,
      owner_id TEXT REFERENCES users(id),
      round_id TEXT REFERENCES rounds(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      firm_id TEXT REFERENCES firms(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      title TEXT,
      email TEXT,
      phone TEXT,
      linkedin TEXT,
      notes TEXT,
      insights TEXT,
      is_primary INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      firm_id TEXT REFERENCES firms(id) ON DELETE CASCADE,
      contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
      assigned_to TEXT REFERENCES users(id),
      created_by TEXT REFERENCES users(id),
      title TEXT NOT NULL,
      description TEXT,
      due_date DATETIME,
      priority TEXT DEFAULT 'Medium',
      completed INTEGER DEFAULT 0,
      completed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      firm_id TEXT REFERENCES firms(id) ON DELETE CASCADE,
      contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
      user_id TEXT REFERENCES users(id),
      type TEXT DEFAULT 'Note',
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_firms_status ON firms(status);
    CREATE INDEX IF NOT EXISTS idx_firms_owner ON firms(owner_id);
    CREATE INDEX IF NOT EXISTS idx_contacts_firm ON contacts(firm_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_firm ON tasks(firm_id);
  `);
  console.log('Schema created');
}

// Create users
function createUsers() {
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, email, password, name, role)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertPrefs = db.prepare(`
    INSERT OR IGNORE INTO user_preferences (user_id)
    VALUES (?)
  `);

  // Admin user
  const adminId = 'user-admin';
  const adminPassword = bcrypt.hashSync('admin123', 10);
  insertUser.run(adminId, 'admin@synq.com', adminPassword, 'Admin User', 'admin');
  insertPrefs.run(adminId);

  // Matt Vaillant (from original data)
  const mattId = 'user-1';
  const mattPassword = bcrypt.hashSync('password123', 10);
  insertUser.run(mattId, 'matt@synq.com', mattPassword, 'Matt Vaillant', 'admin');
  insertPrefs.run(mattId);

  // Sarah Johnson
  const sarahId = 'user-2';
  const sarahPassword = bcrypt.hashSync('password123', 10);
  insertUser.run(sarahId, 'sarah@synq.com', sarahPassword, 'Sarah Johnson', 'user');
  insertPrefs.run(sarahId);

  // Demo user
  const demoId = 'user-demo';
  const demoPassword = bcrypt.hashSync('demo', 10);
  insertUser.run(demoId, 'demo@demo.com', demoPassword, 'Demo User', 'user');
  insertPrefs.run(demoId);

  console.log('Users created');
  console.log('  Admin: admin@synq.com / admin123');
  console.log('  Matt:  matt@synq.com / password123');
  console.log('  Sarah: sarah@synq.com / password123');
  console.log('  Demo:  demo@demo.com / demo');

  return { mattId, sarahId };
}

// Create round
function createRound() {
  const roundId = 'round-1';
  db.prepare(`
    INSERT OR IGNORE INTO rounds (id, name, target_amount, currency, status, start_date)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(roundId, 'SYNQ Seed+', 5000000, 'USD', 'Active', '2024-01-15');

  console.log('Fundraising round created');
  return roundId;
}

// Firm data (copied from index.js)
const firmsData = [
  // Active pipeline firms
  { name: 'LFX', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 500000, website: '', notes: '', status: 'Follow Up', ownerId: '1', insights: '' },
  { name: 'Progress Ventures', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 750000, website: '', notes: '', status: 'In Discussion', ownerId: '1', insights: '' },
  { name: 'Penny Jar', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 250000, website: '', notes: '', status: 'Follow Up', ownerId: '1', insights: '' },
  { name: 'Inovia', stage: 'Seed to Growth', focus: 'B2B/B2C SaaS, marketplaces', fundSize: 'Multiple funds', chequeSize: '', potentialChequeSize: 1500000, website: '', notes: '', status: 'In Discussion', ownerId: '1', insights: '' },
  { name: 'BDC', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 500000, website: '', notes: '', status: 'Passed', ownerId: '1', insights: '' },
  { name: 'Silverton Partners', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 1000000, website: '', notes: '', status: 'In Discussion', ownerId: '1', insights: '' },
  { name: 'Silicon Road Ventures', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 400000, website: '', notes: '', status: 'Follow Up', ownerId: '2', insights: '' },
  { name: 'VMG Partners', stage: 'Growth', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: '', status: 'Passed', ownerId: '2', insights: '' },
  { name: 'James Mccann (Angel)', stage: 'Angel', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 100000, website: '', notes: '', status: 'In Discussion', ownerId: '1', insights: '' },
  { name: 'W23', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 500000, website: '', notes: '', status: 'Follow Up', ownerId: '2', insights: '' },
  { name: 'Framework', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 350000, website: '', notes: '', status: 'Follow Up', ownerId: '2', insights: '' },
  // Target firms
  { name: 'Forerunner Ventures', stage: 'Early-stage', focus: 'Consumer & retail/CPG tech, AI', fundSize: '$500M (Fund VII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Backed Glossier, Jet.com, Warby Parker, Chime. AI + consumer-centric themes.', status: 'Target', ownerId: '1', insights: 'Strong AI + consumer thesis aligns well.' },
  { name: 'Maveron', stage: 'Early-stage', focus: 'Consumer-only', fundSize: '$225M (Fund VIII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Founded by Howard Schultz. Consumer startups only.', status: 'Target', ownerId: '1', insights: 'Consumer-only focus.' },
  { name: 'Emergence Capital', stage: 'Series A to B', focus: 'Enterprise SaaS, Cloud, Frontline Workers', fundSize: '$1B+ AUM', chequeSize: '$10-25M', potentialChequeSize: 0, website: 'https://www.emcap.com', notes: 'Premier enterprise SaaS investor. Backed Salesforce, Box, Zoom.', status: 'Greenfield', ownerId: '1', insights: 'IDEAL FIT: Explicit frontline worker thesis.' },
  { name: 'Commerce Ventures', stage: 'Seed to Series C', focus: 'Retail Tech, Commerce Infrastructure', fundSize: '$200M+ (Fund IV)', chequeSize: '$1-15M', potentialChequeSize: 0, website: 'https://commerce.ventures', notes: '181 portfolio companies, 19 IPOs. Deep retailer network.', status: 'Greenfield', ownerId: '1', insights: 'Pure-play retail tech investor.' },
  { name: 'Acadian Ventures', stage: 'Seed to Series A', focus: 'HR Tech, Workforce Management', fundSize: '$50M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://acadianventures.com', notes: 'Portfolio includes Deputy, Beekeeper, Harri.', status: 'Greenfield', ownerId: '1', insights: 'PERFECT THESIS MATCH for frontline worker focus.' },
  { name: 'Work-Bench', stage: 'Seed to Series A', focus: 'Enterprise, B2B Software', fundSize: '$200M+', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://work-bench.com', notes: 'NYC-based enterprise community builder. Strong corporate connections.', status: 'Greenfield', ownerId: '1', insights: 'Enterprise community with corporate pilots.' },
  { name: 'FJ Labs', stage: 'Seed to Series B', focus: 'Marketplaces, Commerce', fundSize: '$750M+', chequeSize: '$250K-5M', potentialChequeSize: 0, website: 'https://fjlabs.com', notes: 'Marketplace specialists. 900+ investments, 170+ exits.', status: 'Greenfield', ownerId: '1', insights: 'Marketplace expertise.' },
  // More Greenfield firms
  { name: 'NFX', stage: 'Seed', focus: 'HR Tech, Network Effects, Marketplaces', fundSize: '$500M+', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://www.nfx.com', notes: 'Top-3 seed investor in HR tech.', status: 'Greenfield', ownerId: '1', insights: 'Network effects expertise.' },
  { name: 'Workday Ventures', stage: 'Seed to Series B', focus: 'HR Tech, AI, Enterprise', fundSize: 'Corporate Evergreen', chequeSize: '$2-10M', potentialChequeSize: 0, website: '', notes: 'Strategic corporate investor with HR distribution.', status: 'Greenfield', ownerId: '1', insights: 'Strategic Workday distribution.' },
  { name: 'Felicis Ventures', stage: 'Early to Breakout', focus: 'Consumer, retail SaaS, AI/ML', fundSize: '$825M (Fund VIII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Invested in Shopify, Gusto, Notion.', status: 'Target', ownerId: '1', insights: 'AI/ML + consumer thesis.' },
  { name: 'Real Ventures', stage: 'Seed', focus: 'Tech across Canada', fundSize: 'Multiple seed funds', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Canadian nationwide reach.', status: 'Target', ownerId: '2', insights: 'Strong Canadian presence.' },
  { name: 'Golden Ventures', stage: 'Seed', focus: 'Software, AI', fundSize: '', chequeSize: '$500K–$2M', potentialChequeSize: 0, website: '', notes: 'Toronto-based.', status: 'Target', ownerId: '2', insights: 'Toronto seed specialist.' },
  { name: '20VC Fund', stage: 'Seed to Series A', focus: 'Tech', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', insights: 'High profile fund.' },
  { name: 'GV (Google Ventures)', stage: 'Multi-stage', focus: 'Sector-agnostic', fundSize: '$5B+ AUM', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Retail tech and consumer AI focus.', status: 'Bounced', ownerId: '1', insights: 'Tier 1 VC. Email bounced.' },
  { name: 'General Catalyst', stage: 'Early to Growth', focus: 'Consumer, commerce tech', fundSize: '$4.6B (Fund XI)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Backers of Airbnb, Warby Parker.', status: 'Bounced', ownerId: '1', insights: 'Tier 1 VC. Email bounced.' },
  { name: 'Basecase', stage: 'Earlier stage', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Not a fit - does earlier stage.', status: 'Not a Fit', ownerId: '1', insights: 'Stage mismatch.' }
];

// Contact data
const contactsData = [
  { firmIndex: 0, name: 'Janie Yu', title: '', email: '', phone: '', linkedin: '', notes: 'Had good conversations. Interested in next round.', insights: 'Previously passed but interested in Series A.', isPrimary: true },
  { firmIndex: 1, name: 'Sam Thompson', title: '', email: '', phone: '', linkedin: '', notes: 'Deploying capital mid-26, still in talks.', insights: 'Timeline aligns with mid-2026.', isPrimary: true },
  { firmIndex: 2, name: 'Rich Scudarelli', title: '', email: '', phone: '', linkedin: '', notes: 'Pre-AI radio, attempting to re-engage.', insights: 'Re-engagement opportunity.', isPrimary: true },
  { firmIndex: 3, name: 'Manpreet Deol', title: '', email: '', phone: '', linkedin: '', notes: 'Passed before AI radio, loves new direction.', insights: 'Sentiment shifted positive.', isPrimary: true },
  { firmIndex: 5, name: 'Matthew Saitta', title: '', email: '', phone: '', linkedin: '', notes: 'Wants to see pilot convert.', insights: 'Pilot conversion is key milestone.', isPrimary: true },
  { firmIndex: 8, name: 'James Mccann', title: 'Angel Investor', email: '', phone: '', linkedin: '', notes: 'Wants us to find a lead first.', insights: 'Need lead investor progress.', isPrimary: true },
  { firmIndex: 13, name: 'Jason Green', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Leads frontline worker investments.', insights: 'Key decision maker at Emergence.', isPrimary: true },
  { firmIndex: 14, name: 'Dan Rosen', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Retail tech specialist.', insights: 'Deep retailer network.', isPrimary: true },
];

function createFirms(roundId, userMap) {
  const insertFirm = db.prepare(`
    INSERT INTO firms (id, name, stage, focus, fund_size, cheque_size, potential_cheque_size, website, status, notes, insights, owner_id, round_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const firmIds = [];

  for (let i = 0; i < firmsData.length; i++) {
    const firm = firmsData[i];
    const firmId = `firm-${i}`;
    const ownerId = firm.ownerId === '1' ? userMap.mattId : userMap.sarahId;

    insertFirm.run(
      firmId,
      firm.name,
      firm.stage || null,
      firm.focus || null,
      firm.fundSize || null,
      firm.chequeSize || null,
      firm.potentialChequeSize || 0,
      firm.website || null,
      firm.status,
      firm.notes || null,
      firm.insights || null,
      ownerId,
      roundId
    );

    firmIds.push(firmId);
  }

  console.log(`Created ${firmIds.length} firms`);
  return firmIds;
}

function createContacts(firmIds) {
  const insertContact = db.prepare(`
    INSERT INTO contacts (id, firm_id, name, title, email, phone, linkedin, notes, insights, is_primary)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let contactCount = 0;

  for (const contact of contactsData) {
    if (contact.firmIndex < firmIds.length) {
      const contactId = `contact-${contactCount}`;
      const firmId = firmIds[contact.firmIndex];

      insertContact.run(
        contactId,
        firmId,
        contact.name,
        contact.title || null,
        contact.email || null,
        contact.phone || null,
        contact.linkedin || null,
        contact.notes || null,
        contact.insights || null,
        contact.isPrimary ? 1 : 0
      );

      contactCount++;
    }
  }

  console.log(`Created ${contactCount} contacts`);
}

// Run migration
try {
  initSchema();
  const userMap = createUsers();
  const roundId = createRound();
  const firmIds = createFirms(roundId, userMap);
  createContacts(firmIds);

  console.log('\nMigration completed successfully!');
  console.log(`Database file: ${dbPath}`);
} catch (error) {
  console.error('Migration failed:', error);
  process.exit(1);
}
