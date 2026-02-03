const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

// Create database file in server directory
const dbPath = path.join(__dirname, 'vc-crm.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database schema
function initializeDatabase() {
  // Users table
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
    )
  `);

  // User preferences table
  db.exec(`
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
    )
  `);

  // Refresh tokens table (for JWT refresh token rotation)
  db.exec(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      revoked INTEGER DEFAULT 0
    )
  `);

  // Sessions table (for tracking active sessions)
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      ip_address TEXT,
      user_agent TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_active DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME NOT NULL
    )
  `);

  // Auth logs table (for security auditing)
  db.exec(`
    CREATE TABLE IF NOT EXISTS auth_logs (
      id TEXT PRIMARY KEY,
      event TEXT NOT NULL,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      email TEXT,
      ip_address TEXT,
      user_agent TEXT,
      metadata TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Password reset tokens table
  db.exec(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      used INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Firms table
  db.exec(`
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
      round_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Contacts table
  db.exec(`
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
    )
  `);

  // Tasks table
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      firm_id TEXT REFERENCES firms(id) ON DELETE CASCADE,
      contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
      assigned_to TEXT REFERENCES users(id),
      created_by TEXT REFERENCES users(id),
      title TEXT NOT NULL,
      description TEXT,
      due_date DATETIME,
      priority TEXT DEFAULT 'Medium' CHECK(priority IN ('High', 'Medium', 'Low')),
      completed INTEGER DEFAULT 0,
      completed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Conversations table
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      firm_id TEXT REFERENCES firms(id) ON DELETE CASCADE,
      contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
      user_id TEXT REFERENCES users(id),
      type TEXT DEFAULT 'Note',
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Fundraising rounds table
  db.exec(`
    CREATE TABLE IF NOT EXISTS rounds (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      target_amount INTEGER,
      minimum_amount INTEGER,
      maximum_amount INTEGER,
      currency TEXT DEFAULT 'USD',
      status TEXT DEFAULT 'Planning' CHECK(status IN ('Planning', 'Active', 'Closing', 'Closed', 'On Hold')),
      stage TEXT DEFAULT 'Seed' CHECK(stage IN ('Pre-Seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Growth', 'Bridge')),
      start_date DATETIME,
      target_close_date DATETIME,
      actual_close_date DATETIME,
      lead_investor_id TEXT REFERENCES firms(id),
      notes TEXT,
      terms TEXT,
      valuation INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Round-Investor associations (junction table)
  db.exec(`
    CREATE TABLE IF NOT EXISTS round_investors (
      id TEXT PRIMARY KEY,
      round_id TEXT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
      firm_id TEXT NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
      commitment_amount INTEGER,
      commitment_status TEXT DEFAULT 'Potential' CHECK(commitment_status IN ('Potential', 'Soft Commit', 'Hard Commit', 'Signed', 'Funded', 'Declined')),
      commitment_date DATETIME,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(round_id, firm_id)
    )
  `);

  // Create indexes for better performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_firms_status ON firms(status);
    CREATE INDEX IF NOT EXISTS idx_firms_owner ON firms(owner_id);
    CREATE INDEX IF NOT EXISTS idx_contacts_firm ON contacts(firm_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_firm ON tasks(firm_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);
    CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date);
    CREATE INDEX IF NOT EXISTS idx_conversations_firm ON conversations(firm_id);
    CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
    CREATE INDEX IF NOT EXISTS idx_rounds_status ON rounds(status);
    CREATE INDEX IF NOT EXISTS idx_round_investors_round ON round_investors(round_id);
    CREATE INDEX IF NOT EXISTS idx_round_investors_firm ON round_investors(firm_id);
    CREATE INDEX IF NOT EXISTS idx_auth_logs_user ON auth_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_auth_logs_event ON auth_logs(event);
    CREATE INDEX IF NOT EXISTS idx_auth_logs_created ON auth_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user ON password_reset_tokens(user_id);
    CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_hash ON password_reset_tokens(token_hash);
  `);

  console.log('Database initialized successfully');
}

// Seed default data if empty
function seedDefaultData() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;

  if (userCount === 0) {
    console.log('Seeding default admin user...');

    // Create default admin user (password: Admin123!@#456)
    // Password meets requirements: 12+ chars, uppercase, lowercase, number, special char
    const hashedPassword = bcrypt.hashSync('Admin123!@#456', 10);
    const adminId = require('crypto').randomUUID();

    db.prepare(`
      INSERT INTO users (id, email, password, name, role)
      VALUES (?, ?, ?, ?, ?)
    `).run(adminId, 'admin@example.com', hashedPassword, 'Admin User', 'admin');

    // Create default preferences for admin
    db.prepare(`
      INSERT INTO user_preferences (user_id)
      VALUES (?)
    `).run(adminId);

    // Create a demo user (password: Demo123!@#456)
    const demoPassword = bcrypt.hashSync('Demo123!@#456', 10);
    const demoId = require('crypto').randomUUID();

    db.prepare(`
      INSERT INTO users (id, email, password, name, role)
      VALUES (?, ?, ?, ?, ?)
    `).run(demoId, 'demo@example.com', demoPassword, 'Demo User', 'user');

    db.prepare(`
      INSERT INTO user_preferences (user_id)
      VALUES (?)
    `).run(demoId);

    // Create default fundraising round
    const roundId = require('crypto').randomUUID();
    db.prepare(`
      INSERT INTO rounds (id, name, target_amount, currency, status)
      VALUES (?, ?, ?, ?, ?)
    `).run(roundId, 'SYNQ Seed+', 5000000, 'USD', 'Active');

    console.log('Default users created:');
    console.log('  Admin: admin@example.com / Admin123!@#456');
    console.log('  Demo:  demo@example.com / Demo123!@#456');
  }
}

// User operations
const userOps = {
  findByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
  findById: db.prepare('SELECT * FROM users WHERE id = ?'),
  findAll: db.prepare('SELECT id, email, name, role, avatar, created_at, last_login, is_active FROM users ORDER BY created_at DESC'),

  create: db.prepare(`
    INSERT INTO users (id, email, password, name, role, avatar)
    VALUES (?, ?, ?, ?, ?, ?)
  `),

  update: db.prepare(`
    UPDATE users SET name = ?, email = ?, role = ?, avatar = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  updatePassword: db.prepare(`
    UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  updateLastLogin: db.prepare(`
    UPDATE users SET last_login = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  deactivate: db.prepare(`
    UPDATE users SET is_active = 0, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  activate: db.prepare(`
    UPDATE users SET is_active = 1, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  delete: db.prepare('DELETE FROM users WHERE id = ?')
};

// Preferences operations
const prefsOps = {
  findByUserId: db.prepare('SELECT * FROM user_preferences WHERE user_id = ?'),

  upsert: db.prepare(`
    INSERT INTO user_preferences (user_id, theme, dashboard_layout, default_view, notifications_email, notifications_browser, items_per_page, preferences_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      theme = excluded.theme,
      dashboard_layout = excluded.dashboard_layout,
      default_view = excluded.default_view,
      notifications_email = excluded.notifications_email,
      notifications_browser = excluded.notifications_browser,
      items_per_page = excluded.items_per_page,
      preferences_json = excluded.preferences_json,
      updated_at = CURRENT_TIMESTAMP
  `)
};

// Refresh token operations
const tokenOps = {
  create: db.prepare(`
    INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at)
    VALUES (?, ?, ?, ?)
  `),

  findByHash: db.prepare('SELECT * FROM refresh_tokens WHERE token_hash = ? AND revoked = 0'),

  revoke: db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE id = ?'),

  revokeAllForUser: db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?'),

  cleanExpired: db.prepare('DELETE FROM refresh_tokens WHERE expires_at < CURRENT_TIMESTAMP')
};

// Firm operations
const firmOps = {
  findAll: db.prepare('SELECT * FROM firms ORDER BY created_at DESC'),
  findById: db.prepare('SELECT * FROM firms WHERE id = ?'),
  findByStatus: db.prepare('SELECT * FROM firms WHERE status = ?'),

  create: db.prepare(`
    INSERT INTO firms (id, name, stage, focus, fund_size, cheque_size, potential_cheque_size, website, status, notes, insights, owner_id, round_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),

  update: db.prepare(`
    UPDATE firms SET name = ?, stage = ?, focus = ?, fund_size = ?, cheque_size = ?, potential_cheque_size = ?,
    website = ?, status = ?, notes = ?, insights = ?, owner_id = ?, round_id = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  delete: db.prepare('DELETE FROM firms WHERE id = ?'),

  countByStatus: db.prepare('SELECT status, COUNT(*) as count FROM firms GROUP BY status')
};

// Contact operations
const contactOps = {
  findAll: db.prepare('SELECT * FROM contacts ORDER BY created_at DESC'),
  findById: db.prepare('SELECT * FROM contacts WHERE id = ?'),
  findByFirm: db.prepare('SELECT * FROM contacts WHERE firm_id = ?'),

  create: db.prepare(`
    INSERT INTO contacts (id, firm_id, name, title, email, phone, linkedin, notes, insights, is_primary)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),

  update: db.prepare(`
    UPDATE contacts SET name = ?, title = ?, email = ?, phone = ?, linkedin = ?, notes = ?, insights = ?, is_primary = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  delete: db.prepare('DELETE FROM contacts WHERE id = ?')
};

// Task operations
const taskOps = {
  findAll: db.prepare('SELECT * FROM tasks ORDER BY due_date ASC'),
  findById: db.prepare('SELECT * FROM tasks WHERE id = ?'),
  findByFirm: db.prepare('SELECT * FROM tasks WHERE firm_id = ?'),
  findByUser: db.prepare('SELECT * FROM tasks WHERE assigned_to = ?'),
  findPending: db.prepare('SELECT * FROM tasks WHERE completed = 0 ORDER BY due_date ASC'),

  create: db.prepare(`
    INSERT INTO tasks (id, firm_id, contact_id, assigned_to, created_by, title, description, due_date, priority)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),

  update: db.prepare(`
    UPDATE tasks SET title = ?, description = ?, due_date = ?, priority = ?, assigned_to = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  complete: db.prepare(`
    UPDATE tasks SET completed = 1, completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  uncomplete: db.prepare(`
    UPDATE tasks SET completed = 0, completed_at = NULL, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  delete: db.prepare('DELETE FROM tasks WHERE id = ?')
};

// Conversation operations
const conversationOps = {
  findAll: db.prepare('SELECT * FROM conversations ORDER BY date DESC'),
  findByFirm: db.prepare('SELECT * FROM conversations WHERE firm_id = ? ORDER BY date DESC'),
  findRecent: db.prepare(`
    SELECT * FROM conversations
    WHERE date > datetime('now', '-7 days')
    ORDER BY date DESC
  `),

  create: db.prepare(`
    INSERT INTO conversations (id, firm_id, contact_id, user_id, type, date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `),

  delete: db.prepare('DELETE FROM conversations WHERE id = ?')
};

// Round operations
const roundOps = {
  findAll: db.prepare('SELECT * FROM rounds ORDER BY created_at DESC'),
  findById: db.prepare('SELECT * FROM rounds WHERE id = ?'),
  findActive: db.prepare("SELECT * FROM rounds WHERE status = 'Active' LIMIT 1"),
  findByStatus: db.prepare('SELECT * FROM rounds WHERE status = ? ORDER BY created_at DESC'),

  create: db.prepare(`
    INSERT INTO rounds (id, name, target_amount, minimum_amount, maximum_amount, currency, status, stage, start_date, target_close_date, lead_investor_id, notes, terms, valuation)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),

  update: db.prepare(`
    UPDATE rounds SET name = ?, target_amount = ?, minimum_amount = ?, maximum_amount = ?, currency = ?, status = ?, stage = ?, start_date = ?, target_close_date = ?, actual_close_date = ?, lead_investor_id = ?, notes = ?, terms = ?, valuation = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  delete: db.prepare('DELETE FROM rounds WHERE id = ?')
};

// Round-Investor operations
const roundInvestorOps = {
  findByRound: db.prepare(`
    SELECT ri.*, f.name as firm_name, f.status as firm_status
    FROM round_investors ri
    JOIN firms f ON ri.firm_id = f.id
    WHERE ri.round_id = ?
    ORDER BY ri.commitment_amount DESC NULLS LAST
  `),

  findByFirm: db.prepare(`
    SELECT ri.*, r.name as round_name, r.status as round_status, r.stage as round_stage
    FROM round_investors ri
    JOIN rounds r ON ri.round_id = r.id
    WHERE ri.firm_id = ?
    ORDER BY r.created_at DESC
  `),

  findById: db.prepare('SELECT * FROM round_investors WHERE id = ?'),

  create: db.prepare(`
    INSERT INTO round_investors (id, round_id, firm_id, commitment_amount, commitment_status, commitment_date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `),

  update: db.prepare(`
    UPDATE round_investors SET commitment_amount = ?, commitment_status = ?, commitment_date = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  delete: db.prepare('DELETE FROM round_investors WHERE id = ?'),

  deleteByRoundAndFirm: db.prepare('DELETE FROM round_investors WHERE round_id = ? AND firm_id = ?')
};

module.exports = {
  db,
  initializeDatabase,
  seedDefaultData,
  userOps,
  prefsOps,
  tokenOps,
  firmOps,
  contactOps,
  taskOps,
  conversationOps,
  roundOps,
  roundInvestorOps
};
