import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const require = createRequire(import.meta.url);
const {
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
} = require('./database.cjs');

const {
  authMiddleware,
  adminMiddleware,
  login,
  refreshTokens,
  logout,
  changePassword,
  updateProfile,
  registerUser,
  hashPassword,
  verifyPassword,
  validatePassword,
  getAuthLogs,
  getPasswordRequirements,
  requestPasswordReset,
  verifyResetToken,
  resetPasswordWithToken
} = require('./auth.cjs');

const app = express();

// CORS configuration
const isProduction = process.env.NODE_ENV === 'production';
if (isProduction) {
  // In production, serve from same origin
  app.use(cors({ credentials: true }));
} else {
  app.use(cors({
    origin: ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true
  }));
}

app.use(express.json());

// Serve static files in production
if (isProduction) {
  const clientDistPath = path.join(__dirname, '../client/dist');
  app.use(express.static(clientDistPath));
}

// Initialize database
initializeDatabase();
seedDefaultData();

// ==================== AUTH ROUTES ====================

// Get password requirements (public endpoint)
app.get('/api/auth/password-requirements', (req, res) => {
  res.json(getPasswordRequirements());
});

// Login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await login(email, password, ipAddress, userAgent);

    if (!result.success) {
      const status = result.rateLimited ? 429 : 401;
      return res.status(status).json({ error: result.error });
    }

    res.json({
      token: result.accessToken,
      refreshToken: result.refreshToken,
      user: result.user,
      preferences: result.preferences
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Refresh token
app.post('/api/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const result = await refreshTokens(refreshToken);

    if (!result.success) {
      return res.status(401).json({ error: result.error });
    }

    res.json({
      token: result.accessToken,
      refreshToken: result.refreshToken
    });
  } catch (error) {
    console.error('Refresh error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout
app.post('/api/logout', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    await logout(refreshToken);
    res.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current user
app.get('/api/me', authMiddleware, (req, res) => {
  try {
    const user = userOps.findById.get(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const preferences = prefsOps.findByUserId.get(user.id);

    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      preferences: preferences ? {
        theme: preferences.theme,
        dashboardLayout: preferences.dashboard_layout,
        defaultView: preferences.default_view,
        notificationsEmail: preferences.notifications_email === 1,
        notificationsBrowser: preferences.notifications_browser === 1,
        itemsPerPage: preferences.items_per_page,
        custom: JSON.parse(preferences.preferences_json || '{}')
      } : {}
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Change password
app.post('/api/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new passwords required' });
    }

    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await changePassword(req.user.userId, currentPassword, newPassword, ipAddress, userAgent);

    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    res.json({ success: true, message: 'Password changed successfully. Please log in again.' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update profile
app.put('/api/profile', authMiddleware, async (req, res) => {
  try {
    const { name, email } = req.body;

    const result = await updateProfile(req.user.userId, { name, email });

    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    res.json({ success: true, user: result.user });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Validate password strength (for real-time feedback)
app.post('/api/auth/validate-password', (req, res) => {
  const { password } = req.body;
  if (!password) {
    return res.status(400).json({ error: 'Password required' });
  }
  const result = validatePassword(password);
  res.json(result);
});

// Get auth logs (admin only)
app.get('/api/auth/logs', authMiddleware, adminMiddleware, (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const userId = req.query.userId || null;
    const logs = getAuthLogs(limit, userId);
    res.json(logs);
  } catch (error) {
    console.error('Get auth logs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Request password reset
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await requestPasswordReset(email, ipAddress, userAgent);

    // Always return success to prevent email enumeration
    res.json({
      success: true,
      message: result.message,
      // DEV ONLY - include token for testing
      ...(result._devToken && { _devToken: result._devToken })
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Verify reset token (check if token is valid before showing reset form)
app.get('/api/auth/verify-reset-token', (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ valid: false, error: 'Token is required' });
    }

    const result = verifyResetToken(token);

    if (!result.valid) {
      return res.status(400).json({ valid: false, error: result.error });
    }

    res.json({
      valid: true,
      email: result.email,
      name: result.name
    });
  } catch (error) {
    console.error('Verify reset token error:', error);
    res.status(500).json({ valid: false, error: 'Internal server error' });
  }
});

// Reset password with token
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }

    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await resetPasswordWithToken(token, newPassword, ipAddress, userAgent);

    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    res.json({ success: true, message: result.message });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== USER MANAGEMENT (Admin only) ====================

// Get all users
app.get('/api/users', authMiddleware, adminMiddleware, (req, res) => {
  try {
    const users = userOps.findAll.all();
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single user
app.get('/api/users/:id', authMiddleware, adminMiddleware, (req, res) => {
  try {
    const user = userOps.findById.get(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const preferences = prefsOps.findByUserId.get(user.id);

    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      isActive: user.is_active === 1,
      createdAt: user.created_at,
      lastLogin: user.last_login,
      preferences: preferences || {}
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create user
app.post('/api/users', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { email, password, name, role } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    const result = await registerUser(email, password, name, role || 'user');

    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    res.status(201).json(result.user);
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user
app.put('/api/users/:id', authMiddleware, adminMiddleware, (req, res) => {
  try {
    const { name, email, role, avatar } = req.body;
    const userId = req.params.id;

    const user = userOps.findById.get(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    userOps.update.run(
      name || user.name,
      email || user.email,
      role || user.role,
      avatar !== undefined ? avatar : user.avatar,
      userId
    );

    const updated = userOps.findById.get(userId);
    res.json({
      id: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      avatar: updated.avatar
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Deactivate user
app.post('/api/users/:id/deactivate', authMiddleware, adminMiddleware, (req, res) => {
  try {
    const userId = req.params.id;

    if (userId === req.user.userId) {
      return res.status(400).json({ error: 'Cannot deactivate yourself' });
    }

    userOps.deactivate.run(userId);
    res.json({ success: true, message: 'User deactivated' });
  } catch (error) {
    console.error('Deactivate user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Activate user
app.post('/api/users/:id/activate', authMiddleware, adminMiddleware, (req, res) => {
  try {
    userOps.activate.run(req.params.id);
    res.json({ success: true, message: 'User activated' });
  } catch (error) {
    console.error('Activate user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Reset user password (admin)
app.post('/api/users/:id/reset-password', authMiddleware, adminMiddleware, (req, res) => {
  try {
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const hashedPassword = hashPassword(newPassword);
    userOps.updatePassword.run(hashedPassword, req.params.id);

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== PROFILE & PREFERENCES ====================

// Update profile (current user)
app.put('/api/profile', authMiddleware, (req, res) => {
  try {
    const { name, avatar } = req.body;
    const userId = req.user.userId;

    const user = userOps.findById.get(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    userOps.update.run(
      name || user.name,
      user.email, // Can't change own email
      user.role,  // Can't change own role
      avatar !== undefined ? avatar : user.avatar,
      userId
    );

    const updated = userOps.findById.get(userId);
    res.json({
      id: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      avatar: updated.avatar
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update preferences
app.put('/api/preferences', authMiddleware, (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      theme,
      dashboardLayout,
      defaultView,
      notificationsEmail,
      notificationsBrowser,
      itemsPerPage,
      custom
    } = req.body;

    const existing = prefsOps.findByUserId.get(userId) || {};

    prefsOps.upsert.run(
      userId,
      theme || existing.theme || 'light',
      dashboardLayout || existing.dashboard_layout || 'default',
      defaultView || existing.default_view || 'dashboard',
      notificationsEmail !== undefined ? (notificationsEmail ? 1 : 0) : (existing.notifications_email ?? 1),
      notificationsBrowser !== undefined ? (notificationsBrowser ? 1 : 0) : (existing.notifications_browser ?? 1),
      itemsPerPage || existing.items_per_page || 25,
      custom ? JSON.stringify(custom) : (existing.preferences_json || '{}')
    );

    const updated = prefsOps.findByUserId.get(userId);
    res.json({
      theme: updated.theme,
      dashboardLayout: updated.dashboard_layout,
      defaultView: updated.default_view,
      notificationsEmail: updated.notifications_email === 1,
      notificationsBrowser: updated.notifications_browser === 1,
      itemsPerPage: updated.items_per_page,
      custom: JSON.parse(updated.preferences_json || '{}')
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== FIRMS ====================

app.get('/api/firms', authMiddleware, (req, res) => {
  try {
    const firms = firmOps.findAll.all();
    res.json(firms.map(f => ({
      id: f.id,
      name: f.name,
      firm: f.name, // Compatibility
      stage: f.stage,
      focus: f.focus,
      fundSize: f.fund_size,
      chequeSize: f.cheque_size,
      potentialChequeSize: f.potential_cheque_size,
      website: f.website,
      status: f.status,
      notes: f.notes,
      insights: f.insights,
      ownerId: f.owner_id,
      roundId: f.round_id,
      createdAt: f.created_at
    })));
  } catch (error) {
    console.error('Get firms error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/firms/:id', authMiddleware, (req, res) => {
  try {
    const firm = firmOps.findById.get(req.params.id);
    if (!firm) {
      return res.status(404).json({ error: 'Firm not found' });
    }

    const contacts = contactOps.findByFirm.all(firm.id);
    const tasks = taskOps.findByFirm.all(firm.id);
    const conversations = conversationOps.findByFirm.all(firm.id);

    res.json({
      id: firm.id,
      name: firm.name,
      firm: firm.name,
      stage: firm.stage,
      focus: firm.focus,
      fundSize: firm.fund_size,
      chequeSize: firm.cheque_size,
      potentialChequeSize: firm.potential_cheque_size,
      website: firm.website,
      status: firm.status,
      notes: firm.notes,
      insights: firm.insights,
      ownerId: firm.owner_id,
      roundId: firm.round_id,
      createdAt: firm.created_at,
      contacts,
      tasks,
      conversations
    });
  } catch (error) {
    console.error('Get firm error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/firms', authMiddleware, (req, res) => {
  try {
    const id = crypto.randomUUID();
    const { name, stage, focus, fundSize, chequeSize, potentialChequeSize, website, status, notes, insights, ownerId, roundId } = req.body;

    firmOps.create.run(
      id, name, stage, focus, fundSize, chequeSize,
      potentialChequeSize || 0, website, status || 'Target',
      notes, insights, ownerId || req.user.userId, roundId
    );

    const firm = firmOps.findById.get(id);
    res.status(201).json(firm);
  } catch (error) {
    console.error('Create firm error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/firms/:id', authMiddleware, (req, res) => {
  try {
    const firm = firmOps.findById.get(req.params.id);
    if (!firm) {
      return res.status(404).json({ error: 'Firm not found' });
    }

    const { name, stage, focus, fundSize, chequeSize, potentialChequeSize, website, status, notes, insights, ownerId, roundId } = req.body;

    firmOps.update.run(
      name ?? firm.name,
      stage ?? firm.stage,
      focus ?? firm.focus,
      fundSize ?? firm.fund_size,
      chequeSize ?? firm.cheque_size,
      potentialChequeSize ?? firm.potential_cheque_size,
      website ?? firm.website,
      status ?? firm.status,
      notes ?? firm.notes,
      insights ?? firm.insights,
      ownerId ?? firm.owner_id,
      roundId ?? firm.round_id,
      req.params.id
    );

    const updated = firmOps.findById.get(req.params.id);
    res.json(updated);
  } catch (error) {
    console.error('Update firm error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/firms/:id', authMiddleware, (req, res) => {
  try {
    firmOps.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Delete firm error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== INVESTORS (Alias for firms) ====================

app.get('/api/investors', authMiddleware, (req, res) => {
  try {
    const firms = firmOps.findAll.all();
    res.json(firms.map(f => ({
      id: f.id,
      name: f.name,
      firm: f.name,
      stage: f.stage,
      focus: f.focus,
      fundSize: f.fund_size,
      chequeSize: f.cheque_size,
      potentialChequeSize: f.potential_cheque_size,
      website: f.website,
      status: f.status,
      notes: f.notes,
      insights: f.insights,
      ownerId: f.owner_id,
      roundId: f.round_id,
      createdAt: f.created_at
    })));
  } catch (error) {
    console.error('Get investors error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/investors/:id', authMiddleware, (req, res) => {
  try {
    const firm = firmOps.findById.get(req.params.id);
    if (!firm) {
      return res.status(404).json({ error: 'Investor not found' });
    }

    const contacts = contactOps.findByFirm.all(firm.id);
    const tasks = taskOps.findByFirm.all(firm.id);
    const conversations = conversationOps.findByFirm.all(firm.id);

    res.json({
      id: firm.id,
      name: firm.name,
      firm: firm.name,
      stage: firm.stage,
      focus: firm.focus,
      fundSize: firm.fund_size,
      chequeSize: firm.cheque_size,
      potentialChequeSize: firm.potential_cheque_size,
      website: firm.website,
      status: firm.status,
      notes: firm.notes,
      insights: firm.insights,
      ownerId: firm.owner_id,
      roundId: firm.round_id,
      createdAt: firm.created_at,
      contacts: contacts.map(c => ({
        id: c.id,
        name: c.name,
        title: c.title,
        email: c.email,
        phone: c.phone,
        linkedin: c.linkedin,
        notes: c.notes,
        insights: c.insights,
        isPrimary: c.is_primary === 1
      })),
      tasks: tasks.map(t => ({
        id: t.id,
        title: t.title,
        description: t.description,
        dueDate: t.due_date,
        priority: t.priority,
        completed: t.completed === 1,
        assignedTo: t.assigned_to
      })),
      conversations: conversations.map(c => ({
        id: c.id,
        type: c.type,
        date: c.date,
        notes: c.notes,
        contactId: c.contact_id,
        userId: c.user_id,
        createdAt: c.created_at
      }))
    });
  } catch (error) {
    console.error('Get investor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/investors', authMiddleware, (req, res) => {
  try {
    const id = crypto.randomUUID();
    const { name, firm, stage, focus, fundSize, chequeSize, potentialChequeSize, website, status, notes, insights, ownerId, roundId } = req.body;

    firmOps.create.run(
      id, name || firm, stage, focus, fundSize, chequeSize,
      potentialChequeSize || 0, website, status || 'Target',
      notes, insights, ownerId || req.user.userId, roundId
    );

    const created = firmOps.findById.get(id);
    res.status(201).json({
      id: created.id,
      name: created.name,
      firm: created.name,
      stage: created.stage,
      focus: created.focus,
      fundSize: created.fund_size,
      chequeSize: created.cheque_size,
      potentialChequeSize: created.potential_cheque_size,
      website: created.website,
      status: created.status,
      notes: created.notes,
      insights: created.insights,
      ownerId: created.owner_id,
      roundId: created.round_id,
      createdAt: created.created_at
    });
  } catch (error) {
    console.error('Create investor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/investors/:id', authMiddleware, (req, res) => {
  try {
    const firm = firmOps.findById.get(req.params.id);
    if (!firm) {
      return res.status(404).json({ error: 'Investor not found' });
    }

    const { name, stage, focus, fundSize, chequeSize, potentialChequeSize, website, status, notes, insights, ownerId, roundId } = req.body;

    firmOps.update.run(
      name ?? firm.name,
      stage ?? firm.stage,
      focus ?? firm.focus,
      fundSize ?? firm.fund_size,
      chequeSize ?? firm.cheque_size,
      potentialChequeSize ?? firm.potential_cheque_size,
      website ?? firm.website,
      status ?? firm.status,
      notes ?? firm.notes,
      insights ?? firm.insights,
      ownerId ?? firm.owner_id,
      roundId ?? firm.round_id,
      req.params.id
    );

    const updated = firmOps.findById.get(req.params.id);
    res.json({
      id: updated.id,
      name: updated.name,
      firm: updated.name,
      stage: updated.stage,
      focus: updated.focus,
      fundSize: updated.fund_size,
      chequeSize: updated.cheque_size,
      potentialChequeSize: updated.potential_cheque_size,
      website: updated.website,
      status: updated.status,
      notes: updated.notes,
      insights: updated.insights,
      ownerId: updated.owner_id,
      roundId: updated.round_id,
      createdAt: updated.created_at
    });
  } catch (error) {
    console.error('Update investor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== CONTACTS ====================

app.get('/api/contacts', authMiddleware, (req, res) => {
  try {
    const contacts = contactOps.findAll.all();
    res.json(contacts.map(c => ({
      id: c.id,
      firmId: c.firm_id,
      name: c.name,
      title: c.title,
      email: c.email,
      phone: c.phone,
      linkedin: c.linkedin,
      notes: c.notes,
      insights: c.insights,
      isPrimary: c.is_primary === 1,
      createdAt: c.created_at
    })));
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/contacts', authMiddleware, (req, res) => {
  try {
    const id = crypto.randomUUID();
    const { firmId, name, title, email, phone, linkedin, notes, insights, isPrimary } = req.body;

    contactOps.create.run(
      id, firmId, name, title, email, phone, linkedin, notes, insights, isPrimary ? 1 : 0
    );

    const contact = contactOps.findById.get(id);
    res.status(201).json({
      id: contact.id,
      firmId: contact.firm_id,
      name: contact.name,
      title: contact.title,
      email: contact.email,
      phone: contact.phone,
      linkedin: contact.linkedin,
      notes: contact.notes,
      insights: contact.insights,
      isPrimary: contact.is_primary === 1
    });
  } catch (error) {
    console.error('Create contact error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/contacts/:id', authMiddleware, (req, res) => {
  try {
    const contact = contactOps.findById.get(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const { name, title, email, phone, linkedin, notes, insights, isPrimary } = req.body;

    contactOps.update.run(
      name ?? contact.name,
      title ?? contact.title,
      email ?? contact.email,
      phone ?? contact.phone,
      linkedin ?? contact.linkedin,
      notes ?? contact.notes,
      insights ?? contact.insights,
      isPrimary !== undefined ? (isPrimary ? 1 : 0) : contact.is_primary,
      req.params.id
    );

    const updated = contactOps.findById.get(req.params.id);
    res.json({
      id: updated.id,
      firmId: updated.firm_id,
      name: updated.name,
      title: updated.title,
      email: updated.email,
      phone: updated.phone,
      linkedin: updated.linkedin,
      notes: updated.notes,
      insights: updated.insights,
      isPrimary: updated.is_primary === 1
    });
  } catch (error) {
    console.error('Update contact error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/contacts/:id', authMiddleware, (req, res) => {
  try {
    contactOps.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Delete contact error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== TASKS ====================

app.get('/api/tasks', authMiddleware, (req, res) => {
  try {
    const tasks = taskOps.findAll.all();
    res.json(tasks.map(t => ({
      id: t.id,
      firmId: t.firm_id,
      investorId: t.firm_id, // Compatibility
      contactId: t.contact_id,
      assignedTo: t.assigned_to,
      createdBy: t.created_by,
      title: t.title,
      description: t.description,
      dueDate: t.due_date,
      priority: t.priority,
      completed: t.completed === 1,
      completedAt: t.completed_at,
      createdAt: t.created_at
    })));
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/tasks', authMiddleware, (req, res) => {
  try {
    const id = crypto.randomUUID();
    const { firmId, investorId, contactId, assignedTo, title, description, dueDate, priority } = req.body;

    taskOps.create.run(
      id, firmId || investorId, contactId, assignedTo, req.user.userId,
      title, description, dueDate, priority || 'Medium'
    );

    const task = taskOps.findById.get(id);
    res.status(201).json({
      id: task.id,
      firmId: task.firm_id,
      investorId: task.firm_id,
      title: task.title,
      description: task.description,
      dueDate: task.due_date,
      priority: task.priority,
      completed: task.completed === 1,
      createdAt: task.created_at
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/tasks/:id', authMiddleware, (req, res) => {
  try {
    const task = taskOps.findById.get(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const { title, description, dueDate, priority, assignedTo, completed } = req.body;

    // Handle completion toggle
    if (completed !== undefined) {
      if (completed) {
        taskOps.complete.run(req.params.id);
      } else {
        taskOps.uncomplete.run(req.params.id);
      }
    }

    if (title || description || dueDate || priority || assignedTo) {
      taskOps.update.run(
        title ?? task.title,
        description ?? task.description,
        dueDate ?? task.due_date,
        priority ?? task.priority,
        assignedTo ?? task.assigned_to,
        req.params.id
      );
    }

    const updated = taskOps.findById.get(req.params.id);
    res.json({
      id: updated.id,
      firmId: updated.firm_id,
      investorId: updated.firm_id,
      title: updated.title,
      description: updated.description,
      dueDate: updated.due_date,
      priority: updated.priority,
      completed: updated.completed === 1,
      completedAt: updated.completed_at
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/tasks/:id', authMiddleware, (req, res) => {
  try {
    taskOps.delete.run(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== CONVERSATIONS ====================

app.get('/api/conversations', authMiddleware, (req, res) => {
  try {
    const { investorId, firmId } = req.query;
    const filterFirmId = investorId || firmId;

    let conversations;
    if (filterFirmId) {
      conversations = conversationOps.findByFirm.all(filterFirmId);
    } else {
      conversations = conversationOps.findAll.all();
    }

    res.json(conversations.map(c => ({
      id: c.id,
      firmId: c.firm_id,
      investorId: c.firm_id, // Compatibility with frontend
      contactId: c.contact_id,
      userId: c.user_id,
      type: c.type,
      date: c.date,
      notes: c.notes,
      createdAt: c.created_at
    })));
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/conversations', authMiddleware, (req, res) => {
  try {
    const id = crypto.randomUUID();
    const { firmId, investorId, contactId, type, date, notes } = req.body;
    const targetFirmId = firmId || investorId;

    conversationOps.create.run(
      id, targetFirmId, contactId, req.user.userId, type || 'Note', date || new Date().toISOString(), notes
    );

    const conversation = conversationOps.findAll.all().find(c => c.id === id);
    res.status(201).json({
      id: conversation.id,
      firmId: conversation.firm_id,
      contactId: conversation.contact_id,
      type: conversation.type,
      date: conversation.date,
      notes: conversation.notes
    });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== STATS ====================

app.get('/api/stats', authMiddleware, (req, res) => {
  try {
    const firms = firmOps.findAll.all();
    const tasks = taskOps.findAll.all();
    const contacts = contactOps.findAll.all();
    const conversations = conversationOps.findAll.all();
    const activeRound = roundOps.findActive.get();

    const activeStatuses = ['Active', 'In Discussion'];
    const activeConversations = firms.filter(f => activeStatuses.includes(f.status)).length;
    const pendingTasks = tasks.filter(t => t.completed === 0).length;

    // Recent conversations (last 7 days)
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentConversations = conversations.filter(c => new Date(c.date) > oneWeekAgo).length;

    // Round stats
    let roundStats = null;
    if (activeRound) {
      const committed = firms.filter(f => f.status === 'Active').reduce((sum, f) => sum + (f.potential_cheque_size || 0), 0);
      const inDiscussion = firms.filter(f => f.status === 'In Discussion').reduce((sum, f) => sum + (f.potential_cheque_size || 0), 0);
      const followUp = firms.filter(f => f.status === 'Follow Up').reduce((sum, f) => sum + (f.potential_cheque_size || 0), 0);

      const totalPotential = committed + inDiscussion + followUp;
      const remaining = activeRound.target_amount - totalPotential;
      const percentageOfTarget = Math.round((totalPotential / activeRound.target_amount) * 100);

      roundStats = {
        roundId: activeRound.id,
        roundName: activeRound.name,
        targetAmount: activeRound.target_amount,
        currency: activeRound.currency,
        committed,
        inDiscussion,
        followUp,
        totalPotential,
        remaining,
        percentageOfTarget
      };
    }

    res.json({
      totalInvestors: firms.length,
      totalFirms: firms.length,
      totalContacts: contacts.length,
      activeConversations,
      pendingTasks,
      recentConversations,
      roundStats
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== USERS LIST (for forms) ====================

app.get('/api/users-list', authMiddleware, (req, res) => {
  try {
    const users = userOps.findAll.all();
    res.json(users.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email
    })));
  } catch (error) {
    console.error('Get users list error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== INVESTMENT ROUNDS ====================

// Get all rounds with stats
app.get('/api/rounds', authMiddleware, (req, res) => {
  try {
    const rounds = roundOps.findAll.all();

    // Add stats for each round
    const roundsWithStats = rounds.map(round => {
      const investors = roundInvestorOps.findByRound.all(round.id);

      const stats = {
        investorCount: investors.length,
        totalCommitted: investors
          .filter(i => ['Hard Commit', 'Signed', 'Funded'].includes(i.commitment_status))
          .reduce((sum, i) => sum + (i.commitment_amount || 0), 0),
        totalSoftCommit: investors
          .filter(i => i.commitment_status === 'Soft Commit')
          .reduce((sum, i) => sum + (i.commitment_amount || 0), 0),
        totalPotential: investors
          .filter(i => i.commitment_status === 'Potential')
          .reduce((sum, i) => sum + (i.commitment_amount || 0), 0),
        totalFunded: investors
          .filter(i => i.commitment_status === 'Funded')
          .reduce((sum, i) => sum + (i.commitment_amount || 0), 0)
      };

      stats.totalPipeline = stats.totalCommitted + stats.totalSoftCommit + stats.totalPotential;
      stats.percentageOfTarget = round.target_amount > 0
        ? Math.round((stats.totalCommitted / round.target_amount) * 100)
        : 0;

      return {
        id: round.id,
        name: round.name,
        targetAmount: round.target_amount,
        minimumAmount: round.minimum_amount,
        maximumAmount: round.maximum_amount,
        currency: round.currency,
        status: round.status,
        stage: round.stage,
        startDate: round.start_date,
        targetCloseDate: round.target_close_date,
        actualCloseDate: round.actual_close_date,
        leadInvestorId: round.lead_investor_id,
        notes: round.notes,
        terms: round.terms,
        valuation: round.valuation,
        createdAt: round.created_at,
        updatedAt: round.updated_at,
        stats
      };
    });

    res.json(roundsWithStats);
  } catch (error) {
    console.error('Get rounds error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single round with investors
app.get('/api/rounds/:id', authMiddleware, (req, res) => {
  try {
    const round = roundOps.findById.get(req.params.id);
    if (!round) {
      return res.status(404).json({ error: 'Round not found' });
    }

    const investors = roundInvestorOps.findByRound.all(round.id);

    // Get lead investor details if set
    let leadInvestor = null;
    if (round.lead_investor_id) {
      leadInvestor = firmOps.findById.get(round.lead_investor_id);
    }

    res.json({
      id: round.id,
      name: round.name,
      targetAmount: round.target_amount,
      minimumAmount: round.minimum_amount,
      maximumAmount: round.maximum_amount,
      currency: round.currency,
      status: round.status,
      stage: round.stage,
      startDate: round.start_date,
      targetCloseDate: round.target_close_date,
      actualCloseDate: round.actual_close_date,
      leadInvestorId: round.lead_investor_id,
      leadInvestor: leadInvestor ? { id: leadInvestor.id, name: leadInvestor.name } : null,
      notes: round.notes,
      terms: round.terms,
      valuation: round.valuation,
      createdAt: round.created_at,
      updatedAt: round.updated_at,
      investors: investors.map(i => ({
        id: i.id,
        firmId: i.firm_id,
        firmName: i.firm_name,
        firmStatus: i.firm_status,
        commitmentAmount: i.commitment_amount,
        commitmentStatus: i.commitment_status,
        commitmentDate: i.commitment_date,
        notes: i.notes,
        createdAt: i.created_at
      }))
    });
  } catch (error) {
    console.error('Get round error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create round
app.post('/api/rounds', authMiddleware, (req, res) => {
  try {
    const id = crypto.randomUUID();
    const {
      name, targetAmount, minimumAmount, maximumAmount, currency, status, stage,
      startDate, targetCloseDate, leadInvestorId, notes, terms, valuation
    } = req.body;

    roundOps.create.run(
      id,
      name,
      targetAmount || null,
      minimumAmount || null,
      maximumAmount || null,
      currency || 'USD',
      status || 'Planning',
      stage || 'Seed',
      startDate || null,
      targetCloseDate || null,
      leadInvestorId || null,
      notes || null,
      terms || null,
      valuation || null
    );

    const round = roundOps.findById.get(id);
    res.status(201).json({
      id: round.id,
      name: round.name,
      targetAmount: round.target_amount,
      minimumAmount: round.minimum_amount,
      maximumAmount: round.maximum_amount,
      currency: round.currency,
      status: round.status,
      stage: round.stage,
      startDate: round.start_date,
      targetCloseDate: round.target_close_date,
      notes: round.notes,
      terms: round.terms,
      valuation: round.valuation,
      createdAt: round.created_at
    });
  } catch (error) {
    console.error('Create round error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update round
app.put('/api/rounds/:id', authMiddleware, (req, res) => {
  try {
    const existing = roundOps.findById.get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Round not found' });
    }

    const {
      name, targetAmount, minimumAmount, maximumAmount, currency, status, stage,
      startDate, targetCloseDate, actualCloseDate, leadInvestorId, notes, terms, valuation
    } = req.body;

    roundOps.update.run(
      name || existing.name,
      targetAmount ?? existing.target_amount,
      minimumAmount ?? existing.minimum_amount,
      maximumAmount ?? existing.maximum_amount,
      currency || existing.currency,
      status || existing.status,
      stage || existing.stage,
      startDate ?? existing.start_date,
      targetCloseDate ?? existing.target_close_date,
      actualCloseDate ?? existing.actual_close_date,
      leadInvestorId ?? existing.lead_investor_id,
      notes ?? existing.notes,
      terms ?? existing.terms,
      valuation ?? existing.valuation,
      req.params.id
    );

    const round = roundOps.findById.get(req.params.id);
    res.json({
      id: round.id,
      name: round.name,
      targetAmount: round.target_amount,
      minimumAmount: round.minimum_amount,
      maximumAmount: round.maximum_amount,
      currency: round.currency,
      status: round.status,
      stage: round.stage,
      startDate: round.start_date,
      targetCloseDate: round.target_close_date,
      actualCloseDate: round.actual_close_date,
      leadInvestorId: round.lead_investor_id,
      notes: round.notes,
      terms: round.terms,
      valuation: round.valuation,
      updatedAt: round.updated_at
    });
  } catch (error) {
    console.error('Update round error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete round
app.delete('/api/rounds/:id', authMiddleware, (req, res) => {
  try {
    const existing = roundOps.findById.get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Round not found' });
    }

    roundOps.delete.run(req.params.id);
    res.status(204).send();
  } catch (error) {
    console.error('Delete round error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== ROUND INVESTORS ====================

// Add investor to round
app.post('/api/rounds/:roundId/investors', authMiddleware, (req, res) => {
  try {
    const round = roundOps.findById.get(req.params.roundId);
    if (!round) {
      return res.status(404).json({ error: 'Round not found' });
    }

    const { firmId, commitmentAmount, commitmentStatus, commitmentDate, notes } = req.body;

    // Verify firm exists
    const firm = firmOps.findById.get(firmId);
    if (!firm) {
      return res.status(404).json({ error: 'Firm not found' });
    }

    const id = crypto.randomUUID();

    try {
      roundInvestorOps.create.run(
        id,
        req.params.roundId,
        firmId,
        commitmentAmount || null,
        commitmentStatus || 'Potential',
        commitmentDate || null,
        notes || null
      );
    } catch (err) {
      if (err.message.includes('UNIQUE constraint')) {
        return res.status(400).json({ error: 'This firm is already in this round' });
      }
      throw err;
    }

    const investor = roundInvestorOps.findById.get(id);
    res.status(201).json({
      id: investor.id,
      roundId: investor.round_id,
      firmId: investor.firm_id,
      firmName: firm.name,
      commitmentAmount: investor.commitment_amount,
      commitmentStatus: investor.commitment_status,
      commitmentDate: investor.commitment_date,
      notes: investor.notes,
      createdAt: investor.created_at
    });
  } catch (error) {
    console.error('Add round investor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update round investor
app.put('/api/rounds/:roundId/investors/:investorId', authMiddleware, (req, res) => {
  try {
    const existing = roundInvestorOps.findById.get(req.params.investorId);
    if (!existing || existing.round_id !== req.params.roundId) {
      return res.status(404).json({ error: 'Round investor not found' });
    }

    const { commitmentAmount, commitmentStatus, commitmentDate, notes } = req.body;

    roundInvestorOps.update.run(
      commitmentAmount ?? existing.commitment_amount,
      commitmentStatus || existing.commitment_status,
      commitmentDate ?? existing.commitment_date,
      notes ?? existing.notes,
      req.params.investorId
    );

    const updated = roundInvestorOps.findById.get(req.params.investorId);
    const firm = firmOps.findById.get(updated.firm_id);

    res.json({
      id: updated.id,
      roundId: updated.round_id,
      firmId: updated.firm_id,
      firmName: firm?.name,
      commitmentAmount: updated.commitment_amount,
      commitmentStatus: updated.commitment_status,
      commitmentDate: updated.commitment_date,
      notes: updated.notes,
      updatedAt: updated.updated_at
    });
  } catch (error) {
    console.error('Update round investor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove investor from round
app.delete('/api/rounds/:roundId/investors/:investorId', authMiddleware, (req, res) => {
  try {
    const existing = roundInvestorOps.findById.get(req.params.investorId);
    if (!existing || existing.round_id !== req.params.roundId) {
      return res.status(404).json({ error: 'Round investor not found' });
    }

    roundInvestorOps.delete.run(req.params.investorId);
    res.status(204).send();
  } catch (error) {
    console.error('Delete round investor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get rounds for a specific firm
app.get('/api/firms/:firmId/rounds', authMiddleware, (req, res) => {
  try {
    const firm = firmOps.findById.get(req.params.firmId);
    if (!firm) {
      return res.status(404).json({ error: 'Firm not found' });
    }

    const rounds = roundInvestorOps.findByFirm.all(req.params.firmId);

    res.json(rounds.map(r => ({
      id: r.id,
      roundId: r.round_id,
      roundName: r.round_name,
      roundStatus: r.round_status,
      roundStage: r.round_stage,
      commitmentAmount: r.commitment_amount,
      commitmentStatus: r.commitment_status,
      commitmentDate: r.commitment_date,
      notes: r.notes
    })));
  } catch (error) {
    console.error('Get firm rounds error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== DASHBOARD ANALYTICS ====================

// Get dashboard analytics data
app.get('/api/dashboard/analytics', authMiddleware, (req, res) => {
  try {
    // Recent activity - last 10 conversations across all firms
    const recentActivity = db.prepare(`
      SELECT c.*, f.name as firm_name
      FROM conversations c
      JOIN firms f ON c.firm_id = f.id
      ORDER BY c.date DESC
      LIMIT 10
    `).all();

    // Upcoming tasks - due in next 7 days
    const upcomingTasks = db.prepare(`
      SELECT t.*, f.name as firm_name
      FROM tasks t
      LEFT JOIN firms f ON t.firm_id = f.id
      WHERE t.completed = 0 AND t.due_date <= datetime('now', '+7 days')
      ORDER BY t.due_date ASC
      LIMIT 10
    `).all();

    // Overdue tasks
    const overdueTasks = db.prepare(`
      SELECT t.*, f.name as firm_name
      FROM tasks t
      LEFT JOIN firms f ON t.firm_id = f.id
      WHERE t.completed = 0 AND t.due_date < datetime('now')
      ORDER BY t.due_date ASC
    `).all();

    // Stale investors - no activity in 30+ days
    const staleInvestors = db.prepare(`
      SELECT f.*,
        MAX(c.date) as last_activity,
        julianday('now') - julianday(MAX(c.date)) as days_since_activity
      FROM firms f
      LEFT JOIN conversations c ON f.id = c.firm_id
      WHERE f.status IN ('Active', 'In Discussion', 'Follow Up')
      GROUP BY f.id
      HAVING MAX(c.date) IS NULL OR julianday('now') - julianday(MAX(c.date)) > 30
      ORDER BY last_activity ASC NULLS FIRST
      LIMIT 10
    `).all();

    // Quick stats
    const totalTasks = db.prepare('SELECT COUNT(*) as count FROM tasks WHERE completed = 0').get().count;
    const totalConversationsThisWeek = db.prepare(`
      SELECT COUNT(*) as count FROM conversations
      WHERE date > datetime('now', '-7 days')
    `).get().count;
    const totalActiveInvestors = db.prepare(`
      SELECT COUNT(*) as count FROM firms
      WHERE status IN ('Active', 'In Discussion', 'Follow Up')
    `).get().count;

    res.json({
      recentActivity: recentActivity.map(a => ({
        id: a.id,
        firmId: a.firm_id,
        firmName: a.firm_name,
        type: a.type,
        date: a.date,
        notes: a.notes,
        createdAt: a.created_at
      })),
      upcomingTasks: upcomingTasks.map(t => ({
        id: t.id,
        firmId: t.firm_id,
        firmName: t.firm_name,
        title: t.title,
        dueDate: t.due_date,
        priority: t.priority
      })),
      overdueTasks: overdueTasks.map(t => ({
        id: t.id,
        firmId: t.firm_id,
        firmName: t.firm_name,
        title: t.title,
        dueDate: t.due_date,
        priority: t.priority
      })),
      staleInvestors: staleInvestors.map(i => ({
        id: i.id,
        name: i.name,
        status: i.status,
        lastActivity: i.last_activity,
        daysSinceActivity: Math.round(i.days_since_activity) || null
      })),
      quickStats: {
        pendingTasks: totalTasks,
        conversationsThisWeek: totalConversationsThisWeek,
        activeInvestors: totalActiveInvestors
      }
    });
  } catch (error) {
    console.error('Get dashboard analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get activity timeline for a specific investor
app.get('/api/investors/:id/timeline', authMiddleware, (req, res) => {
  try {
    const investorId = req.params.id;

    // Get all conversations
    const conversations = db.prepare(`
      SELECT c.*, 'conversation' as activity_type, ct.name as contact_name
      FROM conversations c
      LEFT JOIN contacts ct ON c.contact_id = ct.id
      WHERE c.firm_id = ?
    `).all(investorId);

    // Get all tasks
    const tasks = db.prepare(`
      SELECT t.*, 'task' as activity_type, ct.name as contact_name
      FROM tasks t
      LEFT JOIN contacts ct ON t.contact_id = ct.id
      WHERE t.firm_id = ?
    `).all(investorId);

    // Get status changes (from updated_at timestamps we can infer)
    // For now, we'll include the creation date as a timeline event

    // Combine and sort by date
    const timeline = [
      ...conversations.map(c => ({
        id: c.id,
        type: 'conversation',
        subType: c.type,
        date: c.date,
        notes: c.notes,
        contactName: c.contact_name,
        createdAt: c.created_at
      })),
      ...tasks.map(t => ({
        id: t.id,
        type: 'task',
        subType: t.completed ? 'completed' : (new Date(t.due_date) < new Date() ? 'overdue' : 'pending'),
        title: t.title,
        date: t.completed_at || t.due_date,
        description: t.description,
        priority: t.priority,
        completed: t.completed === 1,
        contactName: t.contact_name,
        createdAt: t.created_at
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json(timeline);
  } catch (error) {
    console.error('Get investor timeline error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== REMINDERS ====================

// Create reminders table if it doesn't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    firm_id TEXT REFERENCES firms(id) ON DELETE CASCADE,
    task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    remind_at DATETIME NOT NULL,
    type TEXT DEFAULT 'manual' CHECK(type IN ('manual', 'task_due', 'follow_up', 'stale_investor')),
    is_dismissed INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec('CREATE INDEX IF NOT EXISTS idx_reminders_user ON reminders(user_id)');
db.exec('CREATE INDEX IF NOT EXISTS idx_reminders_remind_at ON reminders(remind_at)');

// Get all reminders for user
app.get('/api/reminders', authMiddleware, (req, res) => {
  try {
    const reminders = db.prepare(`
      SELECT r.*, f.name as firm_name, t.title as task_title
      FROM reminders r
      LEFT JOIN firms f ON r.firm_id = f.id
      LEFT JOIN tasks t ON r.task_id = t.id
      WHERE r.user_id = ? AND r.is_dismissed = 0
      ORDER BY r.remind_at ASC
    `).all(req.user.userId);

    res.json(reminders.map(r => ({
      id: r.id,
      firmId: r.firm_id,
      firmName: r.firm_name,
      taskId: r.task_id,
      taskTitle: r.task_title,
      title: r.title,
      description: r.description,
      remindAt: r.remind_at,
      type: r.type,
      isDismissed: r.is_dismissed === 1,
      createdAt: r.created_at
    })));
  } catch (error) {
    console.error('Get reminders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get active reminders (due now or past due)
app.get('/api/reminders/active', authMiddleware, (req, res) => {
  try {
    const reminders = db.prepare(`
      SELECT r.*, f.name as firm_name, t.title as task_title
      FROM reminders r
      LEFT JOIN firms f ON r.firm_id = f.id
      LEFT JOIN tasks t ON r.task_id = t.id
      WHERE r.user_id = ? AND r.is_dismissed = 0 AND r.remind_at <= datetime('now')
      ORDER BY r.remind_at ASC
    `).all(req.user.userId);

    res.json(reminders.map(r => ({
      id: r.id,
      firmId: r.firm_id,
      firmName: r.firm_name,
      taskId: r.task_id,
      taskTitle: r.task_title,
      title: r.title,
      description: r.description,
      remindAt: r.remind_at,
      type: r.type,
      isDismissed: r.is_dismissed === 1,
      createdAt: r.created_at
    })));
  } catch (error) {
    console.error('Get active reminders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create reminder
app.post('/api/reminders', authMiddleware, (req, res) => {
  try {
    const id = crypto.randomUUID();
    const { firmId, taskId, title, description, remindAt, type } = req.body;

    db.prepare(`
      INSERT INTO reminders (id, user_id, firm_id, task_id, title, description, remind_at, type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.user.userId, firmId || null, taskId || null, title, description || null, remindAt, type || 'manual');

    const reminder = db.prepare('SELECT * FROM reminders WHERE id = ?').get(id);
    res.status(201).json({
      id: reminder.id,
      firmId: reminder.firm_id,
      taskId: reminder.task_id,
      title: reminder.title,
      description: reminder.description,
      remindAt: reminder.remind_at,
      type: reminder.type,
      isDismissed: reminder.is_dismissed === 1,
      createdAt: reminder.created_at
    });
  } catch (error) {
    console.error('Create reminder error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Dismiss reminder
app.post('/api/reminders/:id/dismiss', authMiddleware, (req, res) => {
  try {
    db.prepare('UPDATE reminders SET is_dismissed = 1 WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.userId);
    res.json({ success: true });
  } catch (error) {
    console.error('Dismiss reminder error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete reminder
app.delete('/api/reminders/:id', authMiddleware, (req, res) => {
  try {
    db.prepare('DELETE FROM reminders WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.userId);
    res.json({ success: true });
  } catch (error) {
    console.error('Delete reminder error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Snooze reminder (reschedule)
app.post('/api/reminders/:id/snooze', authMiddleware, (req, res) => {
  try {
    const { remindAt } = req.body;
    db.prepare('UPDATE reminders SET remind_at = ? WHERE id = ? AND user_id = ?')
      .run(remindAt, req.params.id, req.user.userId);

    const reminder = db.prepare('SELECT * FROM reminders WHERE id = ?').get(req.params.id);
    res.json({
      id: reminder.id,
      remindAt: reminder.remind_at
    });
  } catch (error) {
    console.error('Snooze reminder error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== REPORTING & ANALYTICS ====================

// Get comprehensive reporting data
app.get('/api/reports/overview', authMiddleware, (req, res) => {
  try {
    // Pipeline summary by status
    const pipelineByStatus = db.prepare(`
      SELECT
        status,
        COUNT(*) as count,
        SUM(potential_cheque_size) as total_potential
      FROM firms
      GROUP BY status
      ORDER BY count DESC
    `).all();

    // Pipeline summary by stage
    const pipelineByStage = db.prepare(`
      SELECT
        COALESCE(stage, 'Unknown') as stage,
        COUNT(*) as count,
        SUM(potential_cheque_size) as total_potential
      FROM firms
      GROUP BY stage
      ORDER BY count DESC
    `).all();

    // Activity over time (last 12 weeks)
    const activityByWeek = db.prepare(`
      SELECT
        strftime('%Y-%W', date) as week,
        type,
        COUNT(*) as count
      FROM conversations
      WHERE date >= datetime('now', '-12 weeks')
      GROUP BY week, type
      ORDER BY week DESC
    `).all();

    // Task completion rates
    const taskStats = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN completed = 0 AND due_date < datetime('now') THEN 1 ELSE 0 END) as overdue,
        SUM(CASE WHEN completed = 0 AND due_date >= datetime('now') THEN 1 ELSE 0 END) as pending
      FROM tasks
    `).get();

    // Tasks by priority
    const tasksByPriority = db.prepare(`
      SELECT
        priority,
        COUNT(*) as total,
        SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN completed = 0 THEN 1 ELSE 0 END) as pending
      FROM tasks
      GROUP BY priority
    `).all();

    // Round progress (if any active rounds)
    const roundProgress = db.prepare(`
      SELECT
        r.id,
        r.name,
        r.target_amount,
        r.status,
        COUNT(ri.id) as investor_count,
        SUM(CASE WHEN ri.commitment_status IN ('Hard Commit', 'Signed', 'Funded') THEN ri.commitment_amount ELSE 0 END) as committed,
        SUM(CASE WHEN ri.commitment_status = 'Soft Commit' THEN ri.commitment_amount ELSE 0 END) as soft_commit,
        SUM(CASE WHEN ri.commitment_status = 'Potential' THEN ri.commitment_amount ELSE 0 END) as potential
      FROM rounds r
      LEFT JOIN round_investors ri ON r.id = ri.round_id
      WHERE r.status IN ('Active', 'Planning')
      GROUP BY r.id
    `).all();

    // Top investors by potential
    const topInvestors = db.prepare(`
      SELECT
        id,
        name,
        status,
        potential_cheque_size,
        stage
      FROM firms
      WHERE potential_cheque_size > 0
      ORDER BY potential_cheque_size DESC
      LIMIT 10
    `).all();

    // Conversion funnel (status transitions approximation)
    const conversionFunnel = {
      total: db.prepare('SELECT COUNT(*) as count FROM firms').get().count,
      target: db.prepare("SELECT COUNT(*) as count FROM firms WHERE status IN ('Target', 'Greenfield')").get().count,
      contacted: db.prepare("SELECT COUNT(*) as count FROM firms WHERE status = 'Contacted'").get().count,
      inDiscussion: db.prepare("SELECT COUNT(*) as count FROM firms WHERE status = 'In Discussion'").get().count,
      followUp: db.prepare("SELECT COUNT(*) as count FROM firms WHERE status = 'Follow Up'").get().count,
      active: db.prepare("SELECT COUNT(*) as count FROM firms WHERE status = 'Active'").get().count,
      passed: db.prepare("SELECT COUNT(*) as count FROM firms WHERE status IN ('Passed', 'Bounced', 'Not a Fit')").get().count
    };

    // Recent activity trend (conversations per day last 30 days)
    const activityTrend = db.prepare(`
      SELECT
        date(date) as day,
        COUNT(*) as count
      FROM conversations
      WHERE date >= datetime('now', '-30 days')
      GROUP BY date(date)
      ORDER BY day ASC
    `).all();

    // Owner distribution
    const ownerDistribution = db.prepare(`
      SELECT
        u.name as owner_name,
        COUNT(f.id) as firm_count,
        SUM(f.potential_cheque_size) as total_potential
      FROM firms f
      LEFT JOIN users u ON f.owner_id = u.id
      GROUP BY f.owner_id
      ORDER BY firm_count DESC
    `).all();

    res.json({
      pipelineByStatus: pipelineByStatus.map(p => ({
        status: p.status,
        count: p.count,
        totalPotential: p.total_potential || 0
      })),
      pipelineByStage: pipelineByStage.map(p => ({
        stage: p.stage,
        count: p.count,
        totalPotential: p.total_potential || 0
      })),
      activityByWeek,
      taskStats: {
        total: taskStats.total || 0,
        completed: taskStats.completed || 0,
        overdue: taskStats.overdue || 0,
        pending: taskStats.pending || 0,
        completionRate: taskStats.total > 0 ? Math.round((taskStats.completed / taskStats.total) * 100) : 0
      },
      tasksByPriority,
      roundProgress: roundProgress.map(r => ({
        id: r.id,
        name: r.name,
        targetAmount: r.target_amount,
        status: r.status,
        investorCount: r.investor_count,
        committed: r.committed || 0,
        softCommit: r.soft_commit || 0,
        potential: r.potential || 0,
        percentComplete: r.target_amount > 0 ? Math.round((r.committed / r.target_amount) * 100) : 0
      })),
      topInvestors: topInvestors.map(i => ({
        id: i.id,
        name: i.name,
        status: i.status,
        potentialChequeSize: i.potential_cheque_size,
        stage: i.stage
      })),
      conversionFunnel,
      activityTrend,
      ownerDistribution: ownerDistribution.map(o => ({
        ownerName: o.owner_name || 'Unassigned',
        firmCount: o.firm_count,
        totalPotential: o.total_potential || 0
      }))
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== BULK OPERATIONS ====================

// Bulk update investors status
app.post('/api/investors/bulk/status', authMiddleware, (req, res) => {
  try {
    const { investorIds, status } = req.body;

    if (!investorIds || !Array.isArray(investorIds) || investorIds.length === 0) {
      return res.status(400).json({ error: 'No investors selected' });
    }

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const updateStmt = db.prepare('UPDATE firms SET status = ? WHERE id = ?');
    const updateMany = db.transaction((ids, newStatus) => {
      for (const id of ids) {
        updateStmt.run(newStatus, id);
      }
    });

    updateMany(investorIds, status);

    res.json({ success: true, updatedCount: investorIds.length });
  } catch (error) {
    console.error('Bulk update status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Bulk update investors owner
app.post('/api/investors/bulk/owner', authMiddleware, (req, res) => {
  try {
    const { investorIds, ownerId } = req.body;

    if (!investorIds || !Array.isArray(investorIds) || investorIds.length === 0) {
      return res.status(400).json({ error: 'No investors selected' });
    }

    if (!ownerId) {
      return res.status(400).json({ error: 'Owner is required' });
    }

    const updateStmt = db.prepare('UPDATE firms SET owner_id = ? WHERE id = ?');
    const updateMany = db.transaction((ids, newOwnerId) => {
      for (const id of ids) {
        updateStmt.run(newOwnerId, id);
      }
    });

    updateMany(investorIds, ownerId);

    res.json({ success: true, updatedCount: investorIds.length });
  } catch (error) {
    console.error('Bulk update owner error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Bulk add investors to round
app.post('/api/investors/bulk/round', authMiddleware, (req, res) => {
  try {
    const { investorIds, roundId, commitmentStatus } = req.body;

    if (!investorIds || !Array.isArray(investorIds) || investorIds.length === 0) {
      return res.status(400).json({ error: 'No investors selected' });
    }

    if (!roundId) {
      return res.status(400).json({ error: 'Round is required' });
    }

    // Verify round exists
    const round = roundOps.findById.get(roundId);
    if (!round) {
      return res.status(404).json({ error: 'Round not found' });
    }

    let addedCount = 0;
    let skippedCount = 0;

    const checkExisting = db.prepare('SELECT id FROM round_investors WHERE round_id = ? AND firm_id = ?');
    const insertStmt = db.prepare(`
      INSERT INTO round_investors (id, round_id, firm_id, commitment_status)
      VALUES (?, ?, ?, ?)
    `);

    const addToRound = db.transaction((ids, rId, cStatus) => {
      for (const firmId of ids) {
        // Check if already in round
        const existing = checkExisting.get(rId, firmId);
        if (existing) {
          skippedCount++;
        } else {
          const id = crypto.randomUUID();
          insertStmt.run(id, rId, firmId, cStatus || 'Potential');
          addedCount++;
        }
      }
    });

    addToRound(investorIds, roundId, commitmentStatus);

    res.json({
      success: true,
      addedCount,
      skippedCount,
      message: `Added ${addedCount} investors to round${skippedCount > 0 ? `, ${skippedCount} already in round` : ''}`
    });
  } catch (error) {
    console.error('Bulk add to round error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Bulk delete investors
app.post('/api/investors/bulk/delete', authMiddleware, (req, res) => {
  try {
    const { investorIds } = req.body;

    if (!investorIds || !Array.isArray(investorIds) || investorIds.length === 0) {
      return res.status(400).json({ error: 'No investors selected' });
    }

    const deleteStmt = db.prepare('DELETE FROM firms WHERE id = ?');
    const deleteMany = db.transaction((ids) => {
      for (const id of ids) {
        deleteStmt.run(id);
      }
    });

    deleteMany(investorIds);

    res.json({ success: true, deletedCount: investorIds.length });
  } catch (error) {
    console.error('Bulk delete error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Serve frontend for all non-API routes in production
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('Database: SQLite with JWT authentication');
});
