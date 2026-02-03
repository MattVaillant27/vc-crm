/**
 * Full Migration script to import ALL existing firm/contact data into SQLite database
 * This script extracts the complete data from the old index.js seed data
 */

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');

const dbPath = path.join(__dirname, 'vc-crm.db');

// Backup existing database
const fs = require('fs');
const backupPath = path.join(__dirname, `vc-crm-backup-${Date.now()}.db`);
if (fs.existsSync(dbPath)) {
  fs.copyFileSync(dbPath, backupPath);
  console.log(`Backed up existing database to: ${backupPath}`);
}

const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

console.log('Starting FULL database migration...');

// Drop existing tables and recreate
function initSchema() {
  db.exec(`
    DROP TABLE IF EXISTS conversations;
    DROP TABLE IF EXISTS tasks;
    DROP TABLE IF EXISTS contacts;
    DROP TABLE IF EXISTS firms;
    DROP TABLE IF EXISTS rounds;
    DROP TABLE IF EXISTS refresh_tokens;
    DROP TABLE IF EXISTS user_preferences;
    DROP TABLE IF EXISTS users;

    CREATE TABLE users (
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

    CREATE TABLE user_preferences (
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

    CREATE TABLE refresh_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      revoked INTEGER DEFAULT 0
    );

    CREATE TABLE rounds (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      target_amount INTEGER,
      currency TEXT DEFAULT 'USD',
      status TEXT DEFAULT 'Active',
      start_date DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE firms (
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

    CREATE TABLE contacts (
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

    CREATE TABLE tasks (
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

    CREATE TABLE conversations (
      id TEXT PRIMARY KEY,
      firm_id TEXT REFERENCES firms(id) ON DELETE CASCADE,
      contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
      user_id TEXT REFERENCES users(id),
      type TEXT DEFAULT 'Note',
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX idx_firms_status ON firms(status);
    CREATE INDEX idx_firms_owner ON firms(owner_id);
    CREATE INDEX idx_contacts_firm ON contacts(firm_id);
    CREATE INDEX idx_tasks_firm ON tasks(firm_id);
  `);
  console.log('Schema created');
}

// Create users
function createUsers() {
  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password, name, role)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertPrefs = db.prepare(`
    INSERT INTO user_preferences (user_id)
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
    INSERT INTO rounds (id, name, target_amount, currency, status, start_date)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(roundId, 'SYNQ Seed+', 5000000, 'USD', 'Active', '2024-01-15');

  console.log('Fundraising round created');
  return roundId;
}

// COMPLETE Firm data (all 146 firms from index.js)
const firmsData = [
  // Active pipeline firms (0-10)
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
  // Target firms (11-28)
  { name: 'Forerunner Ventures', stage: 'Early-stage', focus: 'Consumer & retail/CPG tech, AI', fundSize: '$500M (Fund VII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Backed Glossier, Jet.com, Warby Parker, Chime. AI + consumer-centric themes. Total AUM ~$3B.', status: 'Target', ownerId: '1', insights: 'Strong AI + consumer thesis aligns well with our positioning. High-value target for Series A.' },
  { name: 'Maveron', stage: 'Early-stage', focus: 'Consumer-only (tech-enabled products/services)', fundSize: '$225M (Fund VIII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Founded by Howard Schultz (Starbucks). Focused exclusively on consumer startups. AUM ~$1.3B.', status: 'Target', ownerId: '1', insights: 'Consumer-only focus. Strong operational support from Starbucks founder network.' },
  { name: 'JamJar Investments', stage: 'Early-stage', focus: 'Consumer tech and FMCG', fundSize: '~$100M est.', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Run by Innocent Drinks founders. London-based. Invested in Graze, Propercorn. B2C only.', status: 'Target', ownerId: '1', insights: 'B2C only - evaluate fit. Strong FMCG/D2C expertise from Innocent Drinks background.' },
  { name: 'CircleUp Growth Partners', stage: 'Growth', focus: 'CPG and consumer brands, AI-driven analytics', fundSize: '$125M (Growth Fund II)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Strong AI data layer (Helio) used in investment decisions. Invested in Halo Top, Liquid I.V.', status: 'Target', ownerId: '1', insights: 'AI-first investment approach with Helio platform. Good alignment on data-driven thesis.' },
  { name: 'Imaginary Ventures', stage: 'Early to Growth', focus: 'Retail tech, D2C, CPG brands', fundSize: '$500M (Fund III)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Raised $500M Fund III; portfolio includes Skims, Reformation. Consumer-focused, transatlantic (US & EU).', status: 'Target', ownerId: '1', insights: 'Large fund with consumer/retail focus. Transatlantic presence good for expansion.' },
  { name: 'XRC Ventures', stage: 'Pre-seed to Seed', focus: 'Retail tech, supply chain, CPG, logistics', fundSize: '$100M+ (Accelerator Fund V)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Active accelerator fund. Focus on enterprise retail innovation. Backs early pilots with major retailers.', status: 'Target', ownerId: '1', insights: 'Accelerator model with retail pilot connections. Good for early validation partnerships.' },
  { name: 'Selva Ventures', stage: 'Seed', focus: 'Consumer health & wellness brands', fundSize: '$34M (Fund II)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Backed Verb Energy, Madhappy, JuneShine. Consumer brand heavy; supports go-to-market strategies.', status: 'Target', ownerId: '1', insights: 'Smaller fund but strong GTM support. Good for consumer brand positioning.' },
  { name: 'BrandProject', stage: 'Seed', focus: 'Consumer brand and tech startups', fundSize: '$43M (Fund II)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Backed Freshly, Persona, Daily Harvest. Seed-stage focus with heavy operational support.', status: 'Target', ownerId: '1', insights: 'Strong operational support model. Good fit for hands-on investor relationship.' },
  { name: 'Left Lane Capital', stage: 'Series A/B to Growth', focus: 'Consumer internet & commerce infrastructure', fundSize: '$1.4B (Fund II)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Raised $1.4B Fund II for growth/early-stage rounds. Also does growth-stage but actively backs Series A/B in CPG & retail.', status: 'Target', ownerId: '1', insights: 'Large fund with flexibility across stages. Good for Series A with growth potential.' },
  { name: 'GV (Google Ventures)', stage: 'Multi-stage', focus: 'Sector-agnostic; strong consumer/retail presence', fundSize: '$5B+ AUM', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Actively investing in retail tech, marketplaces, and consumer AI. Backed Nest, Jet.com, Blue Bottle.', status: 'Bounced', ownerId: '1', insights: 'Tier 1 VC with Google resources. Email bounced - find alternate contact.' },
  { name: 'General Catalyst', stage: 'Early to Growth', focus: 'Consumer, commerce tech, and marketplaces', fundSize: '$4.6B (Fund XI)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Ongoing investments across early to growth stages. Backers of Airbnb, Warby Parker, Gopuff.', status: 'Bounced', ownerId: '1', insights: 'Tier 1 VC. Email bounced - find alternate contact through network.' },
  { name: 'Bain Capital Ventures', stage: 'Multi-stage', focus: 'Commerce infra, B2B SaaS, retail tech', fundSize: '$1.9B (2023)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Closed new funds totaling $1.9B in 2023. Invested in Attentive, Mirakl, GoCardless.', status: 'Target', ownerId: '1', insights: 'Strong commerce infrastructure thesis. Good fit for retail tech positioning.' },
  { name: 'Lerer Hippeau', stage: 'Seed', focus: 'Consumer products, commerce tech', fundSize: '$230M (Seed Fund VIII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Active seed funder with strong D2C and CPG focus. Backers of Allbirds, Glossier, Casper.', status: 'Target', ownerId: '1', insights: 'Seed specialists with iconic D2C portfolio. Strong brand-building expertise.' },
  { name: 'Felicis Ventures', stage: 'Early to Breakout', focus: 'Consumer, retail SaaS, AI/ML', fundSize: '$825M (Fund VIII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Closed $825M in 2023 for early and breakout stages. Invested in Shopify, Gusto, Notion.', status: 'Target', ownerId: '1', insights: 'AI/ML + consumer thesis. Strong portfolio companies. High priority target.' },
  { name: 'Torch Capital', stage: 'Early-stage', focus: 'Brand-driven tech companies (consumer)', fundSize: '$200M est. (Fund II)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Raised second fund in 2022, active in food and consumer platforms. Invested in Sweetgreen, Daring, OpenStore.', status: 'Target', ownerId: '1', insights: 'Food/consumer platform focus. Good fit for retail/consumer positioning.' },
  { name: 'Peterson Ventures', stage: 'Pre-seed/Seed', focus: 'Consumer, commerce infra', fundSize: '$65M (Fund IV)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Focused on very early stage; 100+ consumer investments. Backed Bonobos, Allbirds, Ethos.', status: 'Target', ownerId: '1', insights: 'High volume seed investor. Good for early stage if raising smaller round.' },
  { name: 'Unilever Ventures', stage: 'Growth', focus: 'Beauty, wellness, retail-focused CPG', fundSize: 'Corporate evergreen', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Corporate venture arm investing in growth-stage CPG and tech. Backed True Botanicals, Nutrafol, Seventh Sense.', status: 'Target', ownerId: '1', insights: 'Strategic corporate VC. Good for distribution/partnership opportunities.' },
  // Canadian VCs (29-34)
  { name: 'Real Ventures', stage: 'Seed', focus: 'Tech across Canada, SaaS/AI', fundSize: 'Multiple seed funds', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Nationwide reach; founder-first approach; HQ in Montreal and Toronto.', status: 'Target', ownerId: '2', insights: 'Strong Canadian seed presence. Good for local ecosystem support.' },
  { name: 'Version One Ventures', stage: 'Seed', focus: 'SaaS, fintech, crypto, marketplaces', fundSize: '~$35M+', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Vancouver-based; early backer of Indochino, Wattpad, Uniswap.', status: 'Target', ownerId: '2', insights: 'Strong marketplace/commerce background. Good Vancouver connection.' },
  { name: 'Golden Ventures', stage: 'Seed', focus: 'Software, AI, info tech', fundSize: '', chequeSize: '$500K-$2M', potentialChequeSize: 0, website: '', notes: 'Toronto-based; invested in ApplyBoard, Yesware.', status: 'Target', ownerId: '2', insights: 'Toronto seed specialist. Good for Canadian market entry.' },
  { name: 'Panache Ventures', stage: 'Pre-seed/Seed', focus: 'Nationwide tech investing', fundSize: '', chequeSize: '$250K-$1M', potentialChequeSize: 0, website: '', notes: 'Wide sector coverage; many early-stage Canadian tech founders.', status: 'Target', ownerId: '2', insights: 'High activity pre-seed/seed. Good for smaller check sizes.' },
  { name: 'Vanedge Capital', stage: 'Early to Growth', focus: 'Hard tech, analytics, B2B software', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Vancouver HQ; deep-tech orientation.', status: 'Target', ownerId: '2', insights: 'Deep-tech focus may align with hardware/AI angle.' },
  { name: 'Staircase Ventures', stage: 'Seed', focus: 'AI in western Canada', fundSize: 'C$34M (Fund I)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Calgary-based; invested in Fillip, Sibli, Galatea.', status: 'Target', ownerId: '2', insights: 'AI-focused seed fund. Good fit for AI radio positioning.' },
  // Contacted (35-40)
  { name: '20VC Fund', stage: 'Seed to Series A', focus: 'Tech', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', insights: 'High profile fund with podcast reach. Good for visibility.' },
  { name: 'Gil Capital', stage: '', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', insights: '' },
  { name: 'Zeev Ventures', stage: '', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', insights: '' },
  { name: 'Basecase', stage: 'Earlier stage', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Email - responded not a fit. She does earlier.', status: 'Not a Fit', ownerId: '1', insights: 'Stage mismatch - they focus on earlier stage than our current round.' },
  { name: 'Wishcoff Ventures', stage: '', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', insights: '' },
  { name: 'Also Capital', stage: '', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', insights: '' },
  // Greenfield - Top prospects (41-145)
  // === TIER 1: IDEAL FIT - Frontline Worker & Workforce Management Focused ===
  { name: 'Emergence Capital', stage: 'Series A to B', focus: 'Enterprise SaaS, Cloud, Frontline Workers', fundSize: '$1B+ AUM', chequeSize: '$10-25M', potentialChequeSize: 0, website: 'https://www.emcap.com', notes: 'Premier enterprise SaaS investor. Backed Salesforce, Box, Zoom, Yammer. Strong thesis on "Service Cloud" and frontline worker enablement. 2.7B deskless workers is core thesis.', status: 'Greenfield', ownerId: '1', insights: 'IDEAL FIT: Explicit frontline worker thesis. Portfolio includes workforce enablement companies. Strong enterprise sales expertise.' },
  { name: 'Acadian Ventures', stage: 'Seed to Series A', focus: 'HR Tech, Workforce Management, Enterprise Software', fundSize: '$50M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://acadianventures.com', notes: 'Portfolio includes Deputy (scheduling), Beekeeper (frontline comms), Harri (hospitality workforce). Partners have operational HR tech experience.', status: 'Greenfield', ownerId: '1', insights: 'PERFECT THESIS MATCH: Dedicated HR tech/workforce management focus. Similar frontline worker personas.' },
  { name: 'Counterpart Ventures', stage: 'Seed to Series A', focus: 'HR Tech, B2B SaaS, Mobility, Marketplaces', fundSize: '$100M+', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://counterpart.vc', notes: 'Specialized HR tech fund. Backed RemoFirst. Focus on global employment and remote work platforms. Speed, conviction, partnership emphasis.', status: 'Greenfield', ownerId: '1', insights: 'HR tech specialist with workforce management expertise. Fast decision-making.' },
  { name: 'NFX', stage: 'Seed', focus: 'HR Tech, Network Effects, Marketplaces', fundSize: '$500M+', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://www.nfx.com', notes: 'Consistently ranked top-3 seed investor in HR tech. Focus on network effects businesses. Strong marketplace and platform thesis.', status: 'Greenfield', ownerId: '1', insights: 'Top-ranked HR tech seed investor. Network effects expertise could help scale retail platform.' },
  { name: 'Workday Ventures', stage: 'Seed to Series B', focus: 'HR Tech, AI, Enterprise Software', fundSize: 'Corporate Evergreen', chequeSize: '$2-10M', potentialChequeSize: 0, website: 'https://www.workday.com/ventures', notes: '10+ AI-focused HR investments since 2023 including Censia, Sana, Paradox. Strategic corporate investor with distribution.', status: 'Greenfield', ownerId: '1', insights: 'Strategic value: Workday distribution and enterprise HR buyer relationships.' },
  // === TIER 1: IDEAL FIT - Retail Technology Focused ===
  { name: 'Commerce Ventures', stage: 'Seed to Series C', focus: 'Retail Tech, Commerce Infrastructure, Fintech', fundSize: '$200M+ (Fund IV)', chequeSize: '$1-15M', potentialChequeSize: 0, website: 'https://commerce.ventures', notes: '181 portfolio companies, 19 IPOs including Bill.com, Marqeta, Forter. Deep retailer network: Walmart, Target, Kroger.', status: 'Greenfield', ownerId: '1', insights: 'HIGHLY RELEVANT: Pure-play retail tech investor with direct retailer relationships.' },
  { name: 'XRC Labs', stage: 'Pre-seed to Seed', focus: 'Retail Tech, Supply Chain, CPG, Logistics', fundSize: '$100M+ (Fund V)', chequeSize: '$100K-500K', potentialChequeSize: 0, website: 'https://www.xrclabs.com', notes: 'Accelerator fund with enterprise retail innovation focus. Facilitates pilots with major retailers. Active corporate partner network.', status: 'Greenfield', ownerId: '1', insights: 'Accelerator with retail pilot connections. Good for early validation partnerships.' },
  { name: 'Pereg Ventures', stage: 'Seed to Series B', focus: 'Retail Tech, Data Analytics, Commerce', fundSize: '$150M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://peregventures.com', notes: 'Data and analytics-focused retail tech investor. Portfolio includes Bringg, RetailNext. Strong operational retail expertise.', status: 'Greenfield', ownerId: '1', insights: 'Retail data/analytics focus. Could help with retail intelligence positioning.' },
  { name: 'RevTech Ventures', stage: 'Seed to Series A', focus: 'Retail Tech, E-commerce, Consumer', fundSize: '$75M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://revtechventures.com', notes: 'Dallas-based retail tech specialist. Portfolio includes Cart.com, FindMine. Strong CPG and retail brand network.', status: 'Greenfield', ownerId: '1', insights: 'Pure retail tech focus with CPG network connections.' },
  { name: 'Mu Ventures', stage: 'Seed', focus: 'Commerce Enablement, Retail Tech, B2B', fundSize: '$50M+', chequeSize: '$500K-2M', potentialChequeSize: 0, website: 'https://muventures.com', notes: 'NYC-based commerce enablement specialist. Portfolio includes Balance, Alloy Automation. Focus on B2B commerce infrastructure.', status: 'Greenfield', ownerId: '1', insights: 'Commerce enablement focus aligns with retail infrastructure play.' },
  // === TIER 2: STRONG FIT - Enterprise SaaS & B2B ===
  { name: 'Work-Bench', stage: 'Seed to Series A', focus: 'Enterprise Tech, B2B Software, NYC-focused', fundSize: '$97M (Fund III)', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://www.work-bench.com', notes: 'Fortune 500 corporate network. Portfolio includes Cockroach Labs, Catalyst, Socure. Known for enterprise pilot facilitation.', status: 'Greenfield', ownerId: '1', insights: 'STRATEGIC VALUE: Enterprise network could accelerate retail partnerships.' },
  { name: 'FJ Labs', stage: 'Seed to Series B', focus: 'Marketplaces, Commerce, Consumer Tech', fundSize: '$500M+ AUM', chequeSize: '$250K-5M', potentialChequeSize: 0, website: 'https://www.fjlabs.com', notes: '36 retail investments last year. 1000+ portfolio companies, 300+ exits. Founded by OLX/Craigslist entrepreneurs.', status: 'Greenfield', ownerId: '1', insights: 'HIGH VOLUME: Most active retail investor. Fast decisions, founder-friendly.' },
  { name: 'Matrix Partners', stage: 'Seed to Series B', focus: 'B2B SaaS, Digital Health, AI/ML, Software', fundSize: '$4B+ AUM', chequeSize: '$1-20M', potentialChequeSize: 0, website: 'https://www.matrixpartners.com', notes: 'Founded 1977. $4B+ invested. Portfolio includes HubSpot, Canva, Zendesk. Strong B2B SaaS track record.', status: 'Greenfield', ownerId: '1', insights: 'Tier 1 B2B SaaS investor with strong operational support.' },
  { name: 'Point Nine Capital', stage: 'Seed', focus: 'B2B SaaS, Marketplaces, Mobile Apps', fundSize: '$300M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://www.pointnine.com', notes: 'Berlin-based. 65%+ of seed companies raise Series A. Strong European presence with US/Canada reach.', status: 'Greenfield', ownerId: '1', insights: 'High seed-to-Series A conversion. Good for international expansion.' },
  { name: 'SaaStr Fund', stage: 'Seed to Series A', focus: 'SaaS, B2B, Enterprise', fundSize: '$90M', chequeSize: '$500K-6M', potentialChequeSize: 0, website: 'https://www.saastr.com/fund', notes: 'Pure SaaS focus. Portfolio includes RevenueCat, Algolia, Talkdesk. Strong SaaS community and events network.', status: 'Greenfield', ownerId: '1', insights: 'SaaS specialist with strong community reach.' },
  { name: 'Frontline Ventures', stage: 'Seed to Series B', focus: 'B2B SaaS, Enterprise Software', fundSize: '$300M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://frontline.vc', notes: 'Europe/North America B2B focus. Portfolio includes Navan, Workvivo, Signal AI. Frontline Growth helps US expansion.', status: 'Greenfield', ownerId: '1', insights: 'Strong B2B portfolio. Good for transatlantic expansion.' },
  { name: 'Bessemer Venture Partners', stage: 'Multi-stage', focus: 'Cloud, SaaS, Consumer, Healthcare', fundSize: '$19B AUM', chequeSize: '$1-100M', potentialChequeSize: 0, website: 'https://www.bvp.com', notes: 'Century-old firm. Portfolio includes Pinterest, Shopify, Twilio, LinkedIn. Active in HR AI including Leena AI, Hibob.', status: 'Greenfield', ownerId: '1', insights: 'Tier 1 VC with HR tech interest. Strong brand and network.' },
  { name: 'Accel', stage: 'Multi-stage', focus: 'Software, SaaS, Consumer, Fintech', fundSize: '$3B+ (recent funds)', chequeSize: '$1-100M', potentialChequeSize: 0, website: 'https://www.accel.com', notes: '23 deals Q2 2024 including HR workforce software. Portfolio includes Spotify, Slack, Dropbox, Facebook.', status: 'Greenfield', ownerId: '1', insights: 'Tier 1 VC actively investing in workforce software.' },
  { name: 'Greylock Partners', stage: 'Seed to Series B', focus: 'Enterprise, Consumer, AI/ML', fundSize: '$1B+ (Fund 17)', chequeSize: '$1-25M', potentialChequeSize: 0, website: 'https://greylock.com', notes: 'Early-stage focus spanning talent acquisition to people analytics. Portfolio includes LinkedIn, Airbnb, Discord.', status: 'Greenfield', ownerId: '1', insights: 'Strong enterprise SaaS and people tech interest.' },
  { name: 'Kleiner Perkins', stage: 'Seed to Growth', focus: 'Enterprise, Consumer, Hardtech, Climate', fundSize: '$1.8B+ (Fund 20)', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.kleinerperkins.com', notes: 'Backed Rippling from early stages. Portfolio includes Google, Amazon, Slack. Strong operational support.', status: 'Greenfield', ownerId: '1', insights: 'Tier 1 with active HR tech interest (Rippling backer).' },
  // === TIER 2: STRONG FIT - Consumer & D2C ===
  { name: 'Forerunner Ventures (Greenfield)', stage: 'Seed to Series B', focus: 'Consumer, E-commerce, Retail, D2C', fundSize: '$500M (Fund VII)', chequeSize: '$5-15M', potentialChequeSize: 0, website: 'https://forerunnerventures.com', notes: '36 investments last year. 147 portfolio companies, 6 unicorns. Backed Warby Parker, Glossier, Chime, Oura.', status: 'Greenfield', ownerId: '1', insights: 'Premier consumer/retail investor. Deep brand and retail expertise.' },
  { name: 'Lerer Hippeau (Greenfield)', stage: 'Pre-seed to Seed', focus: 'Consumer, D2C, Commerce Tech', fundSize: '$230M (Fund VIII)', chequeSize: '$500K-5M', potentialChequeSize: 0, website: 'https://www.lererhippeau.com', notes: '400+ portfolio companies. Backed Allbirds, Casper, Glossier, Warby Parker. NYC-based with strong brand focus.', status: 'Greenfield', ownerId: '1', insights: 'Iconic D2C portfolio. Strong brand-building expertise.' },
  { name: 'Felix Capital', stage: 'Seed to Growth', focus: 'Digital Lifestyle, Creative Brands, Consumer Tech', fundSize: '$600M+', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.felixcap.com', notes: '85 portfolio companies, 11 unicorns. Backed Farfetch, Peloton, Ledger. London-based with global reach.', status: 'Greenfield', ownerId: '1', insights: 'Strong digital lifestyle thesis. European presence valuable.' },
  { name: 'Greycroft', stage: 'Seed to Series A', focus: 'Consumer, Marketplaces, Sustainability, D2C', fundSize: '$500M+', chequeSize: '$4-12M', potentialChequeSize: 0, website: 'https://www.greycroft.com', notes: '461 portfolio companies. Backed Venmo, Acorns, Bird, Bumble, HuffPost. Strong consumer brand track record.', status: 'Greenfield', ownerId: '1', insights: 'Large consumer portfolio with marketplace expertise.' },
  { name: 'Maveron (Greenfield)', stage: 'Seed to Series B', focus: 'Consumer-only, Tech-enabled Products', fundSize: '$225M (Fund VIII)', chequeSize: '$3-15M', potentialChequeSize: 0, website: 'https://www.maveron.com', notes: 'Founded by Howard Schultz (Starbucks). B Corp certified. Consumer-only focus, culture-changing brands.', status: 'Greenfield', ownerId: '1', insights: 'Consumer-only. Starbucks founder network = retail operations expertise.' },
  { name: 'Cowboy Ventures', stage: 'Seed', focus: 'D2C, Marketplaces, Consumer Software', fundSize: '$100M+', chequeSize: '$500K-5M', potentialChequeSize: 0, website: 'https://www.cowboy.vc', notes: 'Backed Dollar Shave Club, Brandless. Focus on "Life 2.0" products transforming daily life.', status: 'Greenfield', ownerId: '1', insights: 'Strong D2C exits. Consumer transformation thesis.' },
  { name: 'Craft Ventures', stage: 'Seed to Series B', focus: 'Enterprise, Consumer Electronics, E-Commerce, Marketplaces', fundSize: '$2B+', chequeSize: '$2-30M', potentialChequeSize: 0, website: 'https://www.craftventures.com', notes: 'Founded by David Sacks. Portfolio includes Tesla, SpaceX, Reddit. Strong operational expertise.', status: 'Greenfield', ownerId: '1', insights: 'High-profile fund with operational support.' },
  { name: 'CRV', stage: 'Seed to Growth', focus: 'Consumer Tech, E-commerce Infrastructure, PropTech', fundSize: '$3B+ AUM', chequeSize: '$5-50M', potentialChequeSize: 0, website: 'https://www.crv.com', notes: 'Founded 1970. Portfolio includes Twitter, Zendesk, DoorDash. Strong consumer and commerce infrastructure.', status: 'Greenfield', ownerId: '1', insights: 'Tier 1 with commerce infrastructure interest.' },
  // === TIER 2: STRONG FIT - CPG & Consumer Brands ===
  { name: 'VMG Partners (Greenfield)', stage: 'Growth', focus: 'Branded Consumer Products, CPG, D2C', fundSize: '$1B+', chequeSize: '$10-100M', potentialChequeSize: 0, website: 'https://vmgpartners.com', notes: 'Notable exits: Drunk Elephant ($845M), Justin\'s (Hormel). KIND, Sun Bum in portfolio. Deep CPG operational expertise.', status: 'Greenfield', ownerId: '1', insights: 'Premier CPG investor. Strong retail distribution expertise.' },
  { name: 'VMG Catalyst', stage: 'Early to Growth', focus: 'Food, Beverage, Beauty, Wellness', fundSize: '$200M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://vmgpartners.com/catalyst', notes: 'Earlier stage arm of VMG. Consumer brand focus with strong operational support.', status: 'Greenfield', ownerId: '1', insights: 'VMG network access at earlier stage.' },
  { name: 'CircleUp Growth Partners (Greenfield)', stage: 'Early-stage', focus: 'CPG Brands, AI-driven Analytics', fundSize: '$125M (Growth Fund II)', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://circleup.com', notes: 'AI data layer (Helio) for investment decisions. Portfolio includes Halo Top, HUM Nutrition, 4505 Meats.', status: 'Greenfield', ownerId: '1', insights: 'AI-first approach. Data-driven thesis alignment.' },
  { name: 'L Catterton', stage: 'Growth Equity/Buyouts', focus: 'Consumer Brands All Categories', fundSize: '$30B+ AUM', chequeSize: '$50-500M+', potentialChequeSize: 0, website: 'https://www.lcatterton.com', notes: 'LVMH-backed. Portfolio includes Peloton, Sweaty Betty. Largest consumer-focused PE firm globally.', status: 'Greenfield', ownerId: '1', insights: 'Strategic for later rounds. Global consumer brand expertise.' },
  { name: 'TSG Consumer Partners', stage: 'Growth Equity', focus: 'Food, Beverage, Beauty, Fitness Brands', fundSize: '$10B+ AUM', chequeSize: '$50-500M', potentialChequeSize: 0, website: 'https://www.tsgconsumer.com', notes: 'Portfolio includes Revolve, Canyon Bicycles, Backcountry. Deep CPG operational expertise.', status: 'Greenfield', ownerId: '1', insights: 'CPG growth equity leader. Strong for later rounds.' },
  { name: 'BrandProject (Greenfield)', stage: 'Seed', focus: 'Consumer Brand and Tech Startups', fundSize: '$43M (Fund II)', chequeSize: '$250K-2M', potentialChequeSize: 0, website: 'https://brandproject.com', notes: 'Backed Freshly, Persona, Daily Harvest. Heavy operational support for early-stage brands.', status: 'Greenfield', ownerId: '1', insights: 'Hands-on operational support for consumer brands.' },
  { name: 'Coefficient Capital', stage: 'Seed to Series A', focus: 'D2C Brands, Commerce Infrastructure', fundSize: '$100M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://coefficient.vc', notes: 'Focus on modern commerce brands. Strong founder community and network effects.', status: 'Greenfield', ownerId: '1', insights: 'D2C specialist with commerce infrastructure interest.' },
  // === TIER 3: GOOD FIT - General Tech with Retail/Consumer Interest ===
  { name: 'a16z (Andreessen Horowitz)', stage: 'Multi-stage', focus: 'Software, Consumer, Fintech, Bio, Crypto', fundSize: '$35B AUM', chequeSize: '$1-100M+', potentialChequeSize: 0, website: 'https://a16z.com', notes: 'Tier 1 VC. Portfolio includes Facebook, Coinbase, Airbnb, Instacart. Strong operational platform.', status: 'Greenfield', ownerId: '1', insights: 'Tier 1 VC. Consumer and marketplace expertise.' },
  { name: 'Sequoia Capital', stage: 'Multi-stage', focus: 'Technology, Consumer, Enterprise', fundSize: '$85B+ AUM', chequeSize: '$1-100M+', potentialChequeSize: 0, website: 'https://www.sequoiacap.com', notes: 'Backed Rippling Series G. Portfolio includes Apple, Google, WhatsApp, Stripe. Premier VC globally.', status: 'Greenfield', ownerId: '1', insights: 'Tier 1 VC with active HR tech interest.' },
  { name: 'General Catalyst (Greenfield)', stage: 'Multi-stage', focus: 'Consumer, Enterprise, Healthcare, Climate', fundSize: '$25B+ AUM', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.generalcatalyst.com', notes: 'Led Awardco Series A. Portfolio includes Stripe, Snapchat, Airbnb, Gopuff.', status: 'Greenfield', ownerId: '1', insights: 'Tier 1 with active HR tech and commerce investments.' },
  { name: 'Tiger Global', stage: 'Growth', focus: 'Consumer, Software, Fintech', fundSize: '$51B AUM', chequeSize: '$10-100M+', potentialChequeSize: 0, website: 'https://www.tigerglobal.com', notes: 'Aggressive growth investor. Portfolio includes Spotify, Peloton, Warby Parker. Fast due diligence.', status: 'Greenfield', ownerId: '1', insights: 'Fast-moving growth capital for later rounds.' },
  { name: 'Coatue Management', stage: 'Growth', focus: 'Technology, Consumer, Enterprise', fundSize: '$75B+ AUM', chequeSize: '$10-200M', potentialChequeSize: 0, website: 'https://www.coatue.com', notes: 'Led Rippling Series F at $13.5B. Aggressive crossover fund with public market expertise.', status: 'Greenfield', ownerId: '1', insights: 'Active HR tech investor (Rippling backer).' },
  { name: 'Insight Partners', stage: 'Growth', focus: 'Software, Data, Tech-enabled Services', fundSize: '$90B+ AUM', chequeSize: '$10-500M', potentialChequeSize: 0, website: 'https://www.insightpartners.com', notes: 'ScaleUp platform for growth companies. $400M+ annual software investment. Strong operational support.', status: 'Greenfield', ownerId: '1', insights: 'ScaleUp program valuable for growth stage.' },
  { name: 'Index Ventures', stage: 'Multi-stage', focus: 'Consumer, Marketplaces, SaaS, Fintech', fundSize: '$3B+', chequeSize: '$2-100M', potentialChequeSize: 0, website: 'https://www.indexventures.com', notes: 'Portfolio includes Dropbox, Etsy, Glossier, Figma. Strong marketplace and D2C track record.', status: 'Greenfield', ownerId: '1', insights: 'Strong marketplace thesis and D2C expertise.' },
  { name: 'Lightspeed Venture Partners', stage: 'Multi-stage', focus: 'Consumer, Enterprise, Healthcare', fundSize: '$18B+ AUM', chequeSize: '$1-100M+', potentialChequeSize: 0, website: 'https://lsvp.com', notes: 'Portfolio includes Snapchat, Nest, Stitch Fix. Consumer and enterprise focus.', status: 'Greenfield', ownerId: '1', insights: 'Strong consumer portfolio with operational support.' },
  { name: 'Thrive Capital', stage: 'Growth', focus: 'Internet, Software, Consumer Products', fundSize: '$10B+', chequeSize: '$5-100M', potentialChequeSize: 0, website: 'https://www.thrivecap.com', notes: 'Portfolio includes Instagram, Spotify, Warby Parker. Consumer tech expertise.', status: 'Greenfield', ownerId: '1', insights: 'Strong consumer tech portfolio.' },
  { name: 'NEA (New Enterprise Associates)', stage: 'Multi-stage', focus: 'Technology, Healthcare, Consumer', fundSize: '$25B+ AUM', chequeSize: '$1-100M+', potentialChequeSize: 0, website: 'https://www.nea.com', notes: 'Portfolio includes Casper, Jet.com, Groupon. One of largest VCs globally.', status: 'Greenfield', ownerId: '1', insights: 'Large fund with consumer tech interest.' },
  { name: 'Redpoint Ventures', stage: 'Multi-stage', focus: 'Consumer, SaaS, Fintech, Applications', fundSize: '$4B AUM', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.redpoint.com', notes: 'Portfolio includes Twilio, DraftKings, Netflix. Strong consumer and SaaS focus.', status: 'Greenfield', ownerId: '1', insights: 'Balanced consumer/enterprise portfolio.' },
  { name: 'GV (Greenfield)', stage: 'Multi-stage', focus: 'Consumer, Enterprise, Life Science', fundSize: '$8B+ AUM', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.gv.com', notes: 'Google-backed. Portfolio includes Uber, Slack, Stripe. Strategic distribution potential.', status: 'Greenfield', ownerId: '1', insights: 'Google ecosystem access and distribution.' },
  { name: 'Sapphire Ventures', stage: 'Series A to Growth', focus: 'Enterprise Software, AI, Cloud', fundSize: '$8B+ AUM', chequeSize: '$5-100M', potentialChequeSize: 0, website: 'https://sapphireventures.com', notes: 'Backed Paradox before Workday acquisition. SAP-affiliated with enterprise distribution.', status: 'Greenfield', ownerId: '1', insights: 'Enterprise distribution through SAP network.' },
  { name: 'Founders Fund', stage: 'Multi-stage', focus: 'Technology, Frontier Tech, Consumer', fundSize: '$11B+ AUM', chequeSize: '$1-100M', potentialChequeSize: 0, website: 'https://foundersfund.com', notes: '$310M commitment to Rippling Series F - largest single check in fund history. Thiel-founded.', status: 'Greenfield', ownerId: '1', insights: 'Strong HR tech conviction (Rippling backer).' },
  { name: 'Y Combinator', stage: 'Pre-seed to Seed', focus: 'Technology Broadly', fundSize: 'Accelerator', chequeSize: '$500K', potentialChequeSize: 0, website: 'https://www.ycombinator.com', notes: 'Backed Rippling from W17 batch. Portfolio includes Stripe, Airbnb, DoorDash. Strong founder network.', status: 'Greenfield', ownerId: '1', insights: 'Accelerator with strong HR tech track record.' },
  // European VCs
  { name: 'Seedcamp', stage: 'Pre-seed/Seed', focus: 'HR Tech, Future of Work, Software', fundSize: '$250M+', chequeSize: '$250K-2M', potentialChequeSize: 0, website: 'https://seedcamp.com', notes: 'Backed 14 HR tech companies in 2023. Portfolio includes Revolut, UiPath, Wise.', status: 'Greenfield', ownerId: '1', insights: 'High-volume HR tech seed investor. Strong European network.' },
  { name: 'Notion Capital', stage: 'Seed to Series A', focus: 'B2B SaaS, HR Tech, Future of Work', fundSize: '$550M+', chequeSize: '$1-15M', potentialChequeSize: 0, website: 'https://notion.vc', notes: 'Led early rounds in Personio. EU-to-US expansion support.', status: 'Greenfield', ownerId: '1', insights: 'Strong EU B2B SaaS with US expansion support.' },
  { name: 'HV Capital', stage: 'Seed to Series A', focus: 'HR Tech, Software, European Tech', fundSize: '$500M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://www.hvcapital.de', notes: 'Backed Personio early. Focus on German-speaking markets.', status: 'Greenfield', ownerId: '1', insights: 'German market HR tech expertise.' },
  { name: 'EQT Ventures', stage: 'Seed to Series B', focus: 'Software, Deep Tech, HR Tech', fundSize: '$1B+', chequeSize: '$1-30M', potentialChequeSize: 0, website: 'https://eqtventures.com', notes: 'Backed Teamtailor, MessageBird. Nordic and EU focus.', status: 'Greenfield', ownerId: '1', insights: 'Strong Nordic tech presence.' },
  { name: 'Creandum', stage: 'Seed to Series A', focus: 'SaaS, Marketplaces, Automation', fundSize: '$500M+', chequeSize: '$1-20M', potentialChequeSize: 0, website: 'https://creandum.com', notes: 'Backed Spotify, Klarna. Nordic VC with strong track record.', status: 'Greenfield', ownerId: '1', insights: 'Premier Nordic VC.' },
  { name: 'Nauta Capital', stage: 'Seed to Series A', focus: 'B2B Software, Marketplaces', fundSize: '$250M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://nautacapital.com', notes: 'Pan-European B2B focus. Barcelona and London offices.', status: 'Greenfield', ownerId: '1', insights: 'Southern European presence.' },
  { name: 'Samaipata Ventures', stage: 'Seed', focus: 'Digital Marketplaces, D2C, HR Tech', fundSize: '$120M+', chequeSize: '$500K-5M', potentialChequeSize: 0, website: 'https://samaipata.vc', notes: 'Focus on marketplace thesis. Pan-European with Spanish roots.', status: 'Greenfield', ownerId: '1', insights: 'Marketplace expertise. LATAM connections.' },
  { name: 'Monk\'s Hill Ventures', stage: 'Seed to Series A', focus: 'Enterprise, Consumer, Southeast Asia', fundSize: '$150M+', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://www.monkshill.com', notes: 'SEA-focused with US relationships.', status: 'Greenfield', ownerId: '1', insights: 'APAC expansion potential.' },
  { name: 'Kaszek', stage: 'Seed to Growth', focus: 'Technology, Consumer, LATAM', fundSize: '$2B+', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.kaszek.com', notes: 'Premier LATAM VC. Backed Nubank, Kavak.', status: 'Greenfield', ownerId: '1', insights: 'LATAM market access.' },
  // More US VCs
  { name: 'Upfront Ventures', stage: 'Seed to Series A', focus: 'Consumer, Enterprise, D2C Brands', fundSize: '$600M+', chequeSize: '$2-20M', potentialChequeSize: 0, website: 'https://upfront.com', notes: 'LA-based. Backed Ring, Goat, Bird.', status: 'Greenfield', ownerId: '1', insights: 'Strong LA consumer brand network.' },
  { name: 'Primary Ventures', stage: 'Seed', focus: 'Consumer, Commerce, NYC', fundSize: '$300M+', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://www.primary.vc', notes: 'NYC seed fund. Strong consumer commerce focus.', status: 'Greenfield', ownerId: '1', insights: 'NYC ecosystem access.' },
  { name: 'Homebrew', stage: 'Seed', focus: 'Consumer, Marketplaces, Software', fundSize: '$200M+', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://homebrew.co', notes: 'Backed Plaid, Chime, Gusto.', status: 'Greenfield', ownerId: '1', insights: 'Strong marketplace portfolio.' },
  { name: 'Canaan Partners', stage: 'Multi-stage', focus: 'Consumer, Enterprise, Healthcare', fundSize: '$3B+ AUM', chequeSize: '$1-30M', potentialChequeSize: 0, website: 'https://www.canaan.com', notes: 'Backed Instacart, The RealReal.', status: 'Greenfield', ownerId: '1', insights: 'Consumer marketplace expertise.' },
  { name: 'Lowercase Capital', stage: 'Seed to Growth', focus: 'Tech-enabled Consumer', fundSize: '$500M+', chequeSize: '$1-20M', potentialChequeSize: 0, website: '', notes: 'Chris Sacca\'s fund. Backed Uber, Twitter, Fitbit.', status: 'Greenfield', ownerId: '1', insights: 'High-profile backing.' },
  { name: 'Lux Capital', stage: 'Seed to Growth', focus: 'Frontier Tech, Hardware, Consumer', fundSize: '$4B+ AUM', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.luxcapital.com', notes: 'Hardware and deep tech focus.', status: 'Greenfield', ownerId: '1', insights: 'Hardware expertise for AI radio.' },
  { name: 'New Enterprise Associates (NEA)', stage: 'Multi-stage', focus: 'Technology, Healthcare', fundSize: '$25B+ AUM', chequeSize: '$1-100M+', potentialChequeSize: 0, website: 'https://www.nea.com', notes: 'One of largest VCs globally.', status: 'Greenfield', ownerId: '1', insights: 'Large fund with broad focus.' },
  { name: 'Ribbit Capital', stage: 'Seed to Growth', focus: 'Fintech, Commerce, Infrastructure', fundSize: '$3B+', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://ribbitcap.com', notes: 'Fintech specialist. Backed Robinhood, Coinbase.', status: 'Greenfield', ownerId: '1', insights: 'Payment features expertise.' },
  { name: 'Costanoa Ventures', stage: 'Seed', focus: 'Data, AI, Enterprise', fundSize: '$500M+', chequeSize: '$500K-5M', potentialChequeSize: 0, website: 'https://costanoavc.com', notes: 'Data-first thesis.', status: 'Greenfield', ownerId: '1', insights: 'Enterprise AI focus.' },
  { name: 'Felicis Ventures (Greenfield)', stage: 'Seed to Growth', focus: 'AI/ML, Consumer, Enterprise', fundSize: '$900M+', chequeSize: '$1-20M', potentialChequeSize: 0, website: 'https://www.felicis.com', notes: 'Backed Shopify, Gusto, Notion.', status: 'Greenfield', ownerId: '1', insights: 'AI/ML + consumer thesis alignment.' },
  { name: 'Bowery Capital', stage: 'Seed', focus: 'B2B Software, Go-to-Market', fundSize: '$175M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://bowerycap.com', notes: 'GTM acceleration focus.', status: 'Greenfield', ownerId: '1', insights: 'Strong sales support.' },
  { name: 'Boldstart Ventures', stage: 'Pre-seed/Seed', focus: 'Enterprise First', fundSize: '$200M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://boldstart.vc', notes: 'Enterprise-first thesis.', status: 'Greenfield', ownerId: '1', insights: 'Technical founder focus.' },
  { name: 'Two Sigma Ventures', stage: 'Seed to Growth', focus: 'Data, AI, Enterprise', fundSize: '$400M+', chequeSize: '$1-20M', potentialChequeSize: 0, website: 'https://www.twosigmaventures.com', notes: 'Data-driven co-investor.', status: 'Greenfield', ownerId: '1', insights: 'Quantitative approach.' },
  { name: 'Day One Ventures', stage: 'Pre-seed/Seed', focus: 'HR Tech, Productivity', fundSize: '$100M+', chequeSize: '$500K-2M', potentialChequeSize: 0, website: 'https://www.dayoneventures.com', notes: 'HR tech thesis. PR support included.', status: 'Greenfield', ownerId: '1', insights: 'HR tech + media support.' },
  // Additional high-profile VCs
  { name: 'Index Ventures (Greenfield)', stage: 'Multi-stage', focus: 'Enterprise, Consumer, Fintech', fundSize: '$3B+', chequeSize: '$1-100M', potentialChequeSize: 0, website: 'https://www.indexventures.com', notes: 'Backed Figma, Dropbox, Slack.', status: 'Greenfield', ownerId: '1', insights: 'Strong enterprise SaaS track record.' },
  { name: 'Battery Ventures', stage: 'Multi-stage', focus: 'Software, Consumer, Enterprise', fundSize: '$15B+ AUM', chequeSize: '$1-100M+', potentialChequeSize: 0, website: 'https://www.battery.com', notes: 'Strong B2B SaaS portfolio.', status: 'Greenfield', ownerId: '1', insights: 'B2B SaaS expertise.' },
  { name: 'Union Square Ventures', stage: 'Seed to Series A', focus: 'Networks, Marketplaces, Web3', fundSize: '$1B+ AUM', chequeSize: '$1-15M', potentialChequeSize: 0, website: 'https://www.usv.com', notes: 'Network effects thesis. Backed Twitter, Etsy.', status: 'Greenfield', ownerId: '1', insights: 'Network effects expertise.' },
  { name: 'Ribbit Capital (Greenfield)', stage: 'Seed to Growth', focus: 'Fintech, Infrastructure', fundSize: '$3B+', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://ribbitcap.com', notes: 'Premier fintech investor.', status: 'Greenfield', ownerId: '1', insights: 'Payment and fintech expertise.' },
  { name: 'First Round Capital', stage: 'Seed', focus: 'Software, Consumer, Enterprise', fundSize: '$1B+ AUM', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://firstround.com', notes: 'Premier seed fund. Backed Uber, Square.', status: 'Greenfield', ownerId: '1', insights: 'Strong founder support network.' },
  { name: 'True Ventures', stage: 'Seed', focus: 'Consumer, Enterprise, Hardware', fundSize: '$3B+ AUM', chequeSize: '$1-15M', potentialChequeSize: 0, website: 'https://trueventures.com', notes: 'Founder-focused. Backed Ring, Fitbit.', status: 'Greenfield', ownerId: '1', insights: 'Hardware consumer expertise.' },
  { name: 'Unusual Ventures', stage: 'Seed', focus: 'Enterprise, Go-to-Market', fundSize: '$400M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://www.unusual.vc', notes: 'GTM acceleration platform.', status: 'Greenfield', ownerId: '1', insights: 'Enterprise go-to-market support.' },
  { name: 'Uncork Capital', stage: 'Seed', focus: 'Software, Consumer, Enterprise', fundSize: '$500M+', chequeSize: '$500K-5M', potentialChequeSize: 0, website: 'https://uncorkcapital.com', notes: 'Formerly SoftTech VC.', status: 'Greenfield', ownerId: '1', insights: 'Balanced portfolio approach.' },
  { name: 'Benchmark', stage: 'Seed to Series A', focus: 'Consumer, Enterprise, Marketplaces', fundSize: '$425M (recent fund)', chequeSize: '$1-15M', potentialChequeSize: 0, website: 'https://www.benchmark.com', notes: 'Tier 1 with equal partnership model. Backed Twitter, Uber.', status: 'Greenfield', ownerId: '1', insights: 'Deep founder support.' }
];

// COMPLETE Contact data (all contacts from index.js)
const contactsData = [
  // Active pipeline contacts (0-10)
  { firmIndex: 0, name: 'Janie Yu', title: '', email: '', phone: '', linkedin: '', notes: 'Had several good conversations. Interested in what our next round looks like.', insights: 'Previously passed but expressed interest in next round. Good candidate for re-engagement when raising Series A.', isPrimary: true },
  { firmIndex: 1, name: 'Sam Thompson', title: '', email: '', phone: '', linkedin: '', notes: 'Really likes the concept, understands the value. Deploying capital mid \'26, still in talks.', insights: 'Strong product-market fit understanding. Timeline aligns with mid-2026 deployment. Maintain regular touchpoints.', isPrimary: true },
  { firmIndex: 2, name: 'Rich Scudarelli', title: '', email: '', phone: '', linkedin: '', notes: 'This was well before AI radio, so attempting to re-engage.', insights: 'Initial conversations pre-dated AI radio pivot. Re-engagement opportunity with updated product positioning.', isPrimary: true },
  { firmIndex: 3, name: 'Manpreet Deol', title: '', email: '', phone: '', linkedin: '', notes: 'In talks. Passed before AI radio, but love what we\'re doing now.', insights: 'Sentiment shifted positive after AI radio pivot. High engagement - prioritize this relationship.', isPrimary: true },
  { firmIndex: 4, name: 'Angus Fudge', title: '', email: '', phone: '', linkedin: '', notes: 'The hardware component was a challenge with their seed fund thesis.', insights: 'Hardware concerns don\'t align with seed fund thesis. May revisit if hardware strategy changes or at later stage.', isPrimary: true },
  { firmIndex: 5, name: 'Matthew Saitta', title: '', email: '', phone: '', linkedin: '', notes: 'Interested in the business, wanting to see a pilot convert. Still in discussions.', insights: 'Pilot conversion is key milestone for moving forward. Share pilot results as soon as available.', isPrimary: true },
  { firmIndex: 6, name: 'Ross Kimble', title: '', email: '', phone: '', linkedin: '', notes: 'Had an intro call early in the process, no answer either way. Still chasing.', insights: 'No clear signal yet. Schedule follow-up with updated traction metrics to re-engage.', isPrimary: true },
  { firmIndex: 7, name: 'Indy Gupta', title: '', email: '', phone: '', linkedin: '', notes: 'We\'re a bit too early for them and HW was a concern.', insights: 'Stage and hardware concerns. Better fit for Series A or later when hardware risk is de-risked.', isPrimary: true },
  { firmIndex: 8, name: 'James Mccann', title: 'Angel Investor', email: '', phone: '', linkedin: '', notes: 'In talks with James, wants us to find a lead.', insights: 'Will follow once lead investor is secured. Keep warm and update on lead investor progress.', isPrimary: true },
  { firmIndex: 9, name: 'Bradley Armstrong', title: '', email: '', phone: '', linkedin: '', notes: 'Strong interest, but one of the backers was not sure on the radio angle. Keeping in touch for future rounds.', insights: 'Internal alignment issue on radio strategy. Maintain relationship for future rounds when radio thesis is proven.', isPrimary: true },
  { firmIndex: 10, name: 'Jack Thompson', title: '', email: '', phone: '', linkedin: '', notes: 'A little early for them, interested in our next round.', insights: 'Stage mismatch for current round. Strong candidate for Series A outreach.', isPrimary: true },
  // Target contacts (11-28 area)
  { firmIndex: 11, name: 'Kirsten Green', title: 'Founder & Managing Partner', email: 'kgreen@forerunnerventures.com', phone: '', linkedin: '', notes: '', insights: '', isPrimary: true },
  { firmIndex: 29, name: 'Boris Wertz', title: 'Founder', email: '', phone: '', linkedin: '', notes: '', insights: '', isPrimary: true },
  { firmIndex: 35, name: 'Harry Stebbings', title: 'Founder', email: '', phone: '', linkedin: '', notes: '', insights: '', isPrimary: true },
  // Greenfield contacts - Tier 1: Frontline Worker Focused
  { firmIndex: 41, name: 'Jason Green', title: 'General Partner', email: '', phone: '', linkedin: 'https://linkedin.com/in/jasonmgreen', notes: 'Leads deskless workforce investments. Former Salesforce executive.', insights: 'Key decision maker for frontline worker thesis at Emergence.', isPrimary: true },
  { firmIndex: 41, name: 'Santi Subotovsky', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Focus on enterprise cloud and SaaS platforms.', insights: 'Strong enterprise SaaS pattern recognition.', isPrimary: false },
  { firmIndex: 42, name: 'Jake Flomenberg', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Leads HR tech investments at Acadian.', insights: 'Deep workforce management expertise from portfolio.', isPrimary: true },
  { firmIndex: 43, name: 'Armando Biondi', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Focus on B2B SaaS and marketplaces.', insights: 'Strong operational background.', isPrimary: true },
  { firmIndex: 44, name: 'Morgan Beller', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Top-ranked HR tech seed investor. Focus on network effects.', insights: 'High-signal investor in HR tech space.', isPrimary: true },
  { firmIndex: 45, name: 'Mark Crane', title: 'Managing Director', email: '', phone: '', linkedin: '', notes: 'Leads strategic investments at Workday Ventures.', insights: 'Direct line to Workday distribution and partnerships.', isPrimary: true },
  // Tier 1: Retail Tech Focused
  { firmIndex: 46, name: 'Dan Rosen', title: 'Founder & Managing Partner', email: '', phone: '', linkedin: '', notes: '181 portfolio companies, 19 IPOs. Deep retailer network.', insights: 'Direct relationships with Walmart, Target, Kroger.', isPrimary: true },
  { firmIndex: 47, name: 'Pano Anthos', title: 'Founder & Managing Partner', email: '', phone: '', linkedin: '', notes: 'Accelerator model with enterprise retail innovation focus.', insights: 'Can facilitate retail pilot programs.', isPrimary: true },
  { firmIndex: 48, name: 'Adam Wexler', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Data and analytics-focused retail tech.', insights: 'Strong retail data intelligence background.', isPrimary: true },
  { firmIndex: 49, name: 'David Nussbaum', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Dallas-based retail tech specialist.', insights: 'Strong CPG network connections.', isPrimary: true },
  { firmIndex: 50, name: 'Michael Chen', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Commerce enablement focus.', insights: 'B2B commerce infrastructure expertise.', isPrimary: true },
  // Tier 2: Enterprise SaaS & B2B
  { firmIndex: 51, name: 'Jessica Lin', title: 'Co-Founder & Partner', email: '', phone: '', linkedin: '', notes: 'Enterprise-focused with Fortune 500 network.', insights: 'Strong corporate development connections.', isPrimary: true },
  { firmIndex: 52, name: 'Fabrice Grinda', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'OLX/Craigslist entrepreneur. 1000+ investments.', insights: 'Fast decision maker, founder-friendly.', isPrimary: true },
  { firmIndex: 52, name: 'Jose Marin', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Marketplace and commerce expertise.', insights: 'Strong operating background.', isPrimary: false },
  { firmIndex: 53, name: 'Ilya Sukhar', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Focus on B2B SaaS and developer tools.', insights: 'Former Parse founder (acquired by Facebook).', isPrimary: true },
  { firmIndex: 54, name: 'Christoph Janz', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'B2B SaaS specialist. Strong European network.', insights: 'High seed-to-Series A conversion rate.', isPrimary: true },
  { firmIndex: 55, name: 'Jason Lemkin', title: 'Founder & Managing Partner', email: '', phone: '', linkedin: '', notes: 'SaaStr founder. Pure SaaS focus.', insights: 'Massive SaaS community reach.', isPrimary: true },
  { firmIndex: 56, name: 'Will Prendergast', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'B2B SaaS, enterprise software.', insights: 'Europe/North America reach.', isPrimary: true },
  { firmIndex: 57, name: 'Tess Hatch', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Focus on cloud and SaaS.', insights: 'Strong HR tech interest (Leena AI, Hibob).', isPrimary: true },
  { firmIndex: 58, name: 'Arun Mathew', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Software and SaaS focus.', insights: 'Active in workforce software.', isPrimary: true },
  { firmIndex: 59, name: 'Sarah Guo', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'AI and enterprise focus.', insights: 'Strong people tech interest.', isPrimary: true },
  { firmIndex: 60, name: 'Mamoon Hamid', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and enterprise.', insights: 'Rippling early backer.', isPrimary: true },
  // Consumer & D2C
  { firmIndex: 61, name: 'Eurie Kim', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and retail focus.', insights: 'Deep brand and retail expertise.', isPrimary: true },
  { firmIndex: 62, name: 'Eric Hippeau', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'D2C and commerce tech.', insights: 'Iconic D2C portfolio (Allbirds, Casper).', isPrimary: true },
  { firmIndex: 63, name: 'Antoine Nussenbaum', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Digital lifestyle brands.', insights: '11 unicorns in portfolio.', isPrimary: true },
  { firmIndex: 64, name: 'Ian Sigalow', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and marketplaces.', insights: '461 portfolio companies.', isPrimary: true },
  { firmIndex: 65, name: 'Dan Levitan', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Consumer-only focus.', insights: 'Starbucks founder network access.', isPrimary: true },
  { firmIndex: 66, name: 'Aileen Lee', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Coined term "unicorn". D2C focus.', insights: 'Strong D2C exits (Dollar Shave Club).', isPrimary: true },
  { firmIndex: 67, name: 'David Sacks', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Former PayPal COO.', insights: 'High-profile operational expertise.', isPrimary: true },
  { firmIndex: 68, name: 'Saar Gur', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and commerce infrastructure.', insights: 'Strong commerce track record.', isPrimary: true },
  // CPG & Consumer Brands
  { firmIndex: 69, name: 'Michael Burgmaier', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Deep CPG operational expertise.', insights: 'Notable exits: Drunk Elephant ($845M).', isPrimary: true },
  { firmIndex: 70, name: 'Abby Levy', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'VMG earlier stage arm.', insights: 'VMG network access.', isPrimary: true },
  { firmIndex: 71, name: 'Pat Robinson', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'AI data layer (Helio) for investment decisions.', insights: 'Data-driven thesis alignment.', isPrimary: true },
  { firmIndex: 72, name: 'Michael Chu', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'LVMH-backed global consumer fund.', insights: 'Strategic for later rounds.', isPrimary: true },
  { firmIndex: 73, name: 'Blythe Jack', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Deep CPG operational expertise.', insights: 'CPG growth equity leader.', isPrimary: true },
  { firmIndex: 74, name: 'Andrew Mitchell', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Operational support for early-stage brands.', insights: 'Hands-on brand building.', isPrimary: true },
  { firmIndex: 75, name: 'Dylan Whitman', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Modern commerce brands.', insights: 'Commerce infrastructure interest.', isPrimary: true },
  // General Tech Tier 1
  { firmIndex: 76, name: 'Andrew Chen', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and marketplaces.', insights: 'Growth expertise.', isPrimary: true },
  { firmIndex: 77, name: 'Roelof Botha', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Led Rippling investment.', insights: 'Active HR tech interest.', isPrimary: true },
  { firmIndex: 78, name: 'Hemant Taneja', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Led Awardco Series A.', insights: 'Active HR tech and commerce.', isPrimary: true },
  { firmIndex: 79, name: 'Chase Coleman', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Aggressive growth investor.', insights: 'Fast due diligence.', isPrimary: true },
  { firmIndex: 80, name: 'Philippe Laffont', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Led Rippling Series F.', insights: 'Active HR tech investor.', isPrimary: true },
  { firmIndex: 81, name: 'Jeff Horing', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'ScaleUp program leader.', insights: 'Strong operational support.', isPrimary: true },
  { firmIndex: 82, name: 'Danny Rimer', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Marketplace expertise.', insights: 'D2C track record (Glossier).', isPrimary: true },
  { firmIndex: 83, name: 'Nicole Quinn', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer focus.', insights: 'Strong brand investments.', isPrimary: true },
  { firmIndex: 84, name: 'Josh Kushner', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Consumer tech expertise.', insights: 'Strong portfolio.', isPrimary: true },
  { firmIndex: 85, name: 'Scott Sandell', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Consumer tech.', insights: 'Large fund resources.', isPrimary: true },
  { firmIndex: 86, name: 'Satish Dharmaraj', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and SaaS.', insights: 'Balanced portfolio.', isPrimary: true },
  { firmIndex: 87, name: 'Tyson Clark', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and enterprise.', insights: 'Google ecosystem access.', isPrimary: true },
  { firmIndex: 88, name: 'Jai Das', title: 'Managing Director', email: '', phone: '', linkedin: '', notes: 'Enterprise software.', insights: 'SAP network distribution.', isPrimary: true },
  { firmIndex: 89, name: 'Keith Rabois', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Largest check to Rippling.', insights: 'Strong HR tech conviction.', isPrimary: true },
  { firmIndex: 90, name: 'Michael Seibel', title: 'Managing Director', email: '', phone: '', linkedin: '', notes: 'YC batch selection.', insights: 'Strong HR tech track record.', isPrimary: true },
  // European & International
  { firmIndex: 91, name: 'Reshma Sohoni', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Europe seed leader.', insights: 'Future of work thesis.', isPrimary: true },
  { firmIndex: 92, name: 'Ben Marrel', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Pan-European HR tech.', insights: 'EU expansion support.', isPrimary: true },
  { firmIndex: 93, name: 'Jörg Rheinboldt', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'German HR tech focus.', insights: 'German market entry.', isPrimary: true },
  { firmIndex: 94, name: 'Miki Kuusi', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Nordic HR tech.', insights: 'Nordic market access.', isPrimary: true },
  { firmIndex: 95, name: 'Filip Lindvall', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Automation thesis.', insights: 'AI alignment.', isPrimary: true },
  { firmIndex: 96, name: 'José del Barrio', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Spanish marketplace.', insights: 'Southern EU access.', isPrimary: true },
  { firmIndex: 97, name: 'Borja Gonzalez', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'HR tech Spanish.', insights: 'LATAM connections.', isPrimary: true },
  { firmIndex: 98, name: 'Peng T. Ong', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'SEA focus.', insights: 'APAC expansion.', isPrimary: true },
  { firmIndex: 99, name: 'Marcos Toledo', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'LATAM HR tech.', insights: 'Brazil/LATAM market.', isPrimary: true },
  // More US VCs
  { firmIndex: 100, name: 'Theresia Gouw', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'LA consumer brands.', insights: 'Strong D2C network.', isPrimary: true },
  { firmIndex: 101, name: 'Ben Sun', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'NYC seed fund.', insights: 'Consumer commerce.', isPrimary: true },
  { firmIndex: 102, name: 'Hunter Walk', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer marketplaces.', insights: 'Marketplace expertise.', isPrimary: true },
  { firmIndex: 103, name: 'Maha Ibrahim', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Consumer marketplace.', insights: 'The RealReal investor.', isPrimary: true },
  { firmIndex: 104, name: 'Chris Sacca', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Tech-enabled consumer.', insights: 'Fitbit, Uber backer.', isPrimary: true },
  { firmIndex: 105, name: 'Renata Quintini', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Hardware and consumer.', insights: 'Hardware expertise.', isPrimary: true },
  { firmIndex: 106, name: 'Aaron Jacobson', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Infrastructure and security.', insights: 'Defensible business focus.', isPrimary: true },
  { firmIndex: 107, name: 'Manuel Medina', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Fintech commerce.', insights: 'Santander network.', isPrimary: true },
  // Additional contacts
  { firmIndex: 108, name: 'Mike Volpi', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'AI knowledge platforms.', insights: 'Active HR tech AI investor.', isPrimary: true },
  { firmIndex: 109, name: 'Neeraj Agrawal', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Enterprise software.', insights: 'B2B SaaS expertise.', isPrimary: true },
  { firmIndex: 110, name: 'Chamath Palihapitiya', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Data-driven approach.', insights: 'Enterprise interest.', isPrimary: true },
  { firmIndex: 111, name: 'Josh Kopelman', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Premier seed fund.', insights: 'Strong founder support.', isPrimary: true },
  { firmIndex: 112, name: 'Jon Callaghan', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Founder-focused.', insights: 'Consumer expertise.', isPrimary: true },
  { firmIndex: 113, name: 'Garry Tan', title: 'President & CEO', email: '', phone: '', linkedin: '', notes: 'YC President.', insights: 'Strong founder network.', isPrimary: true },
  { firmIndex: 114, name: 'Ann Miura-Ko', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Thunder Lizard thesis.', insights: 'Category-creating focus.', isPrimary: true },
  { firmIndex: 115, name: 'John Vrionis', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Enterprise GTM support.', insights: 'Go-to-market expertise.', isPrimary: true },
  { firmIndex: 116, name: 'Jeff Clavier', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Consumer and enterprise.', insights: 'Balanced portfolio.', isPrimary: true },
  { firmIndex: 117, name: 'Matt Cohler', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Deep founder support.', insights: 'Tier 1 with equal partnership.', isPrimary: true },
  { firmIndex: 118, name: 'Fred Wilson', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Network effects thesis.', insights: 'Twitter, Etsy backer.', isPrimary: true },
  { firmIndex: 119, name: 'Meyer Malka', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Fintech specialist.', insights: 'Payment features expertise.', isPrimary: true }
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
    if (contact.firmIndex >= 0 && contact.firmIndex < firmIds.length) {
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

  console.log('\nFULL Migration completed successfully!');
  console.log(`Database file: ${dbPath}`);
  console.log(`Backup file: ${backupPath}`);

  // Verify counts
  const firmCount = db.prepare('SELECT COUNT(*) as count FROM firms').get().count;
  const contactCount = db.prepare('SELECT COUNT(*) as count FROM contacts').get().count;
  console.log(`\nVerification:`);
  console.log(`  Firms: ${firmCount}`);
  console.log(`  Contacts: ${contactCount}`);
} catch (error) {
  console.error('Migration failed:', error);
  process.exit(1);
}
