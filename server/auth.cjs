const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');
const { userOps, prefsOps, tokenOps, db } = require('./database.cjs');

// Load environment variables from server directory
require('dotenv').config({ path: path.join(__dirname, '.env') });

// JWT secrets - MUST be set via environment variables in production
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;

if (!JWT_SECRET || !JWT_REFRESH_SECRET) {
  console.error('FATAL: JWT_SECRET and JWT_REFRESH_SECRET must be set in environment variables');
  console.error('Create a .env file with these values. See .env.example for reference.');
  process.exit(1);
}

// Token expiration times
const ACCESS_TOKEN_EXPIRY = '15m';  // 15 minutes
const REFRESH_TOKEN_EXPIRY = '7d';  // 7 days
const REFRESH_TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

// Password policy
const MIN_PASSWORD_LENGTH = parseInt(process.env.MIN_PASSWORD_LENGTH) || 12;

// Rate limiting settings
const MAX_LOGIN_ATTEMPTS = parseInt(process.env.LOGIN_MAX_ATTEMPTS) || 5;
const LOCKOUT_DURATION_MINUTES = parseInt(process.env.LOGIN_LOCKOUT_MINUTES) || 15;

// In-memory rate limiting store (in production, use Redis)
const loginAttempts = new Map();

// Password validation
function validatePassword(password) {
  const errors = [];

  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.push(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

// Rate limiting check
function checkRateLimit(email) {
  const now = Date.now();
  const key = email.toLowerCase();
  const attempts = loginAttempts.get(key);

  if (!attempts) {
    return { allowed: true, remaining: MAX_LOGIN_ATTEMPTS };
  }

  // Check if lockout has expired
  if (attempts.lockedUntil && now < attempts.lockedUntil) {
    const remainingMinutes = Math.ceil((attempts.lockedUntil - now) / 60000);
    return {
      allowed: false,
      remaining: 0,
      lockedMinutes: remainingMinutes,
      message: `Account temporarily locked. Try again in ${remainingMinutes} minute(s).`
    };
  }

  // Reset if lockout expired
  if (attempts.lockedUntil && now >= attempts.lockedUntil) {
    loginAttempts.delete(key);
    return { allowed: true, remaining: MAX_LOGIN_ATTEMPTS };
  }

  // Clean old attempts (older than lockout duration)
  const recentAttempts = attempts.attempts.filter(
    t => now - t < LOCKOUT_DURATION_MINUTES * 60 * 1000
  );

  if (recentAttempts.length >= MAX_LOGIN_ATTEMPTS) {
    const lockedUntil = now + LOCKOUT_DURATION_MINUTES * 60 * 1000;
    loginAttempts.set(key, { attempts: recentAttempts, lockedUntil });
    return {
      allowed: false,
      remaining: 0,
      lockedMinutes: LOCKOUT_DURATION_MINUTES,
      message: `Too many failed attempts. Account locked for ${LOCKOUT_DURATION_MINUTES} minutes.`
    };
  }

  return { allowed: true, remaining: MAX_LOGIN_ATTEMPTS - recentAttempts.length };
}

// Record failed login attempt
function recordFailedAttempt(email) {
  const now = Date.now();
  const key = email.toLowerCase();
  const attempts = loginAttempts.get(key) || { attempts: [], lockedUntil: null };

  attempts.attempts.push(now);
  loginAttempts.set(key, attempts);

  return checkRateLimit(email);
}

// Clear login attempts on successful login
function clearLoginAttempts(email) {
  loginAttempts.delete(email.toLowerCase());
}

// Generate access token
function generateAccessToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
}

// Generate refresh token
function generateRefreshToken(userId) {
  const tokenId = crypto.randomUUID();
  const token = jwt.sign(
    { userId, tokenId },
    JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );

  // Store hash of token in database
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS).toISOString();

  tokenOps.create.run(tokenId, userId, tokenHash, expiresAt);

  return token;
}

// Verify access token
function verifyAccessToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// Verify refresh token
function verifyRefreshToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET);
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const storedToken = tokenOps.findByHash.get(tokenHash);

    if (!storedToken || storedToken.revoked) {
      return null;
    }

    return decoded;
  } catch (error) {
    return null;
  }
}

// Revoke refresh token
function revokeRefreshToken(token) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const storedToken = tokenOps.findByHash.get(tokenHash);
  if (storedToken) {
    tokenOps.revoke.run(storedToken.id);
  }
}

// Revoke all refresh tokens for a user
function revokeAllUserTokens(userId) {
  tokenOps.revokeAllForUser.run(userId);
}

// Hash password
function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

// Verify password
function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

// Authentication middleware
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.replace('Bearer ', '');
  const decoded = verifyAccessToken(token);

  if (!decoded) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // Attach user info to request
  req.user = decoded;
  next();
}

// Admin-only middleware
function adminMiddleware(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// Optional auth middleware (doesn't fail if no token)
function optionalAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.replace('Bearer ', '');
    const decoded = verifyAccessToken(token);
    if (decoded) {
      req.user = decoded;
    }
  }

  next();
}

// Login handler
async function login(email, password, ipAddress = null, userAgent = null) {
  // Check rate limiting
  const rateCheck = checkRateLimit(email);
  if (!rateCheck.allowed) {
    logAuthEvent('login_blocked', null, email, ipAddress, userAgent, { reason: 'rate_limited' });
    return { success: false, error: rateCheck.message, rateLimited: true };
  }

  const user = userOps.findByEmail.get(email);

  if (!user) {
    recordFailedAttempt(email);
    logAuthEvent('login_failed', null, email, ipAddress, userAgent, { reason: 'user_not_found' });
    return { success: false, error: 'Invalid email or password' };
  }

  if (!user.is_active) {
    logAuthEvent('login_failed', user.id, email, ipAddress, userAgent, { reason: 'account_deactivated' });
    return { success: false, error: 'Account is deactivated' };
  }

  if (!verifyPassword(password, user.password)) {
    const attemptResult = recordFailedAttempt(email);
    logAuthEvent('login_failed', user.id, email, ipAddress, userAgent, {
      reason: 'invalid_password',
      attemptsRemaining: attemptResult.remaining
    });

    if (attemptResult.remaining <= 2 && attemptResult.remaining > 0) {
      return {
        success: false,
        error: `Invalid email or password. ${attemptResult.remaining} attempts remaining.`
      };
    }
    return { success: false, error: 'Invalid email or password' };
  }

  // Clear failed attempts on successful login
  clearLoginAttempts(email);

  // Update last login
  userOps.updateLastLogin.run(user.id);

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user.id);

  // Log successful login
  logAuthEvent('login_success', user.id, email, ipAddress, userAgent);

  // Get user preferences
  const preferences = prefsOps.findByUserId.get(user.id) || {};

  return {
    success: true,
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar
    },
    preferences: {
      theme: preferences.theme || 'light',
      dashboardLayout: preferences.dashboard_layout || 'default',
      defaultView: preferences.default_view || 'dashboard',
      notificationsEmail: preferences.notifications_email === 1,
      notificationsBrowser: preferences.notifications_browser === 1,
      itemsPerPage: preferences.items_per_page || 25,
      custom: JSON.parse(preferences.preferences_json || '{}')
    }
  };
}

// Refresh token handler
async function refreshTokens(refreshToken) {
  const decoded = verifyRefreshToken(refreshToken);

  if (!decoded) {
    return { success: false, error: 'Invalid refresh token' };
  }

  const user = userOps.findById.get(decoded.userId);

  if (!user || !user.is_active) {
    return { success: false, error: 'User not found or deactivated' };
  }

  // Revoke old refresh token (rotation)
  revokeRefreshToken(refreshToken);

  // Generate new tokens
  const accessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user.id);

  return {
    success: true,
    accessToken,
    refreshToken: newRefreshToken
  };
}

// Logout handler
async function logout(refreshToken) {
  if (refreshToken) {
    revokeRefreshToken(refreshToken);
  }
  return { success: true };
}

// Change password handler
async function changePassword(userId, currentPassword, newPassword, ipAddress = null, userAgent = null) {
  const user = userOps.findById.get(userId);

  if (!user) {
    return { success: false, error: 'User not found' };
  }

  if (!verifyPassword(currentPassword, user.password)) {
    logAuthEvent('password_change_failed', userId, user.email, ipAddress, userAgent, { reason: 'invalid_current_password' });
    return { success: false, error: 'Current password is incorrect' };
  }

  // Validate new password
  const validation = validatePassword(newPassword);
  if (!validation.valid) {
    return { success: false, error: validation.errors.join('. ') };
  }

  // Check that new password is different from current
  if (verifyPassword(newPassword, user.password)) {
    return { success: false, error: 'New password must be different from current password' };
  }

  const hashedPassword = hashPassword(newPassword);
  userOps.updatePassword.run(hashedPassword, userId);

  // Revoke all refresh tokens (force re-login on all devices)
  revokeAllUserTokens(userId);

  // Log password change
  logAuthEvent('password_changed', userId, user.email, ipAddress, userAgent);

  return { success: true };
}

// Update user profile
async function updateProfile(userId, updates) {
  const user = userOps.findById.get(userId);

  if (!user) {
    return { success: false, error: 'User not found' };
  }

  const { name, email } = updates;

  // Validate email if being changed
  if (email && email !== user.email) {
    const existing = userOps.findByEmail.get(email);
    if (existing) {
      return { success: false, error: 'Email already in use by another account' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { success: false, error: 'Invalid email format' };
    }
  }

  // Validate name
  if (name && name.trim().length < 2) {
    return { success: false, error: 'Name must be at least 2 characters' };
  }

  // Update user
  userOps.update.run(
    name || user.name,
    email || user.email,
    user.role,
    user.avatar,
    userId
  );

  const updatedUser = userOps.findById.get(userId);

  return {
    success: true,
    user: {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      role: updatedUser.role,
      avatar: updatedUser.avatar
    }
  };
}

// Register new user (admin only)
async function registerUser(email, password, name, role = 'user', createdBy = null) {
  const existing = userOps.findByEmail.get(email);

  if (existing) {
    return { success: false, error: 'Email already registered' };
  }

  // Validate email format
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, error: 'Invalid email format' };
  }

  // Validate password
  const validation = validatePassword(password);
  if (!validation.valid) {
    return { success: false, error: validation.errors.join('. ') };
  }

  // Validate name
  if (!name || name.trim().length < 2) {
    return { success: false, error: 'Name must be at least 2 characters' };
  }

  const userId = crypto.randomUUID();
  const hashedPassword = hashPassword(password);

  userOps.create.run(userId, email, hashedPassword, name.trim(), role, null);

  // Create default preferences
  prefsOps.upsert.run(userId, 'light', 'default', 'dashboard', 1, 1, 25, '{}');

  const user = userOps.findById.get(userId);

  // Log user creation
  logAuthEvent('user_created', userId, email, null, null, { createdBy, role });

  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }
  };
}

// Authentication event logging
function logAuthEvent(event, userId, email, ipAddress, userAgent, metadata = {}) {
  try {
    const stmt = db.prepare(`
      INSERT INTO auth_logs (id, event, user_id, email, ip_address, user_agent, metadata, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    stmt.run(
      crypto.randomUUID(),
      event,
      userId,
      email,
      ipAddress,
      userAgent,
      JSON.stringify(metadata)
    );
  } catch (err) {
    // Log to console if database logging fails (table might not exist yet)
    console.log(`[AUTH] ${event}: ${email} - ${JSON.stringify(metadata)}`);
  }
}

// Get auth logs (admin only)
function getAuthLogs(limit = 100, userId = null) {
  try {
    if (userId) {
      const stmt = db.prepare(`
        SELECT * FROM auth_logs
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT ?
      `);
      return stmt.all(userId, limit);
    }
    const stmt = db.prepare(`
      SELECT * FROM auth_logs
      ORDER BY created_at DESC
      LIMIT ?
    `);
    return stmt.all(limit);
  } catch (err) {
    return [];
  }
}

// Get password requirements for frontend
function getPasswordRequirements() {
  return {
    minLength: MIN_PASSWORD_LENGTH,
    requireUppercase: true,
    requireLowercase: true,
    requireNumber: true,
    requireSpecial: true
  };
}

// Password reset token expiry (1 hour)
const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000;

// Request password reset
async function requestPasswordReset(email, ipAddress = null, userAgent = null) {
  const user = userOps.findByEmail.get(email);

  // Always return success to prevent email enumeration
  if (!user) {
    logAuthEvent('password_reset_requested', null, email, ipAddress, userAgent, { found: false });
    return { success: true, message: 'If an account exists with this email, a reset link has been sent.' };
  }

  if (!user.is_active) {
    logAuthEvent('password_reset_requested', user.id, email, ipAddress, userAgent, { found: true, active: false });
    return { success: true, message: 'If an account exists with this email, a reset link has been sent.' };
  }

  // Generate a secure reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
  const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS).toISOString();
  const tokenId = crypto.randomUUID();

  // Invalidate any existing reset tokens for this user
  try {
    db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE user_id = ? AND used = 0').run(user.id);
  } catch (err) {
    // Table might not exist yet
  }

  // Store the new token
  try {
    db.prepare(`
      INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at)
      VALUES (?, ?, ?, ?)
    `).run(tokenId, user.id, tokenHash, expiresAt);
  } catch (err) {
    console.error('Failed to store reset token:', err);
    return { success: false, error: 'Failed to process reset request' };
  }

  logAuthEvent('password_reset_requested', user.id, email, ipAddress, userAgent, { found: true, tokenId });

  // In a real app, you would send an email here with the reset link
  // For now, we'll return the token (in production, NEVER do this)
  console.log(`\n========================================`);
  console.log(`PASSWORD RESET TOKEN for ${email}:`);
  console.log(`Token: ${resetToken}`);
  console.log(`Expires: ${expiresAt}`);
  console.log(`Reset URL: http://localhost:5173/reset-password?token=${resetToken}`);
  console.log(`========================================\n`);

  return {
    success: true,
    message: 'If an account exists with this email, a reset link has been sent.',
    // DEV ONLY - remove in production
    _devToken: process.env.NODE_ENV === 'development' ? resetToken : undefined
  };
}

// Verify password reset token
function verifyResetToken(token) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  try {
    const storedToken = db.prepare(`
      SELECT prt.*, u.email, u.name
      FROM password_reset_tokens prt
      JOIN users u ON prt.user_id = u.id
      WHERE prt.token_hash = ?
        AND prt.used = 0
        AND prt.expires_at > datetime('now')
        AND u.is_active = 1
    `).get(tokenHash);

    if (!storedToken) {
      return { valid: false, error: 'Invalid or expired reset token' };
    }

    return {
      valid: true,
      userId: storedToken.user_id,
      email: storedToken.email,
      name: storedToken.name,
      tokenId: storedToken.id
    };
  } catch (err) {
    console.error('Error verifying reset token:', err);
    return { valid: false, error: 'Failed to verify token' };
  }
}

// Reset password with token
async function resetPasswordWithToken(token, newPassword, ipAddress = null, userAgent = null) {
  // Verify the token first
  const tokenVerification = verifyResetToken(token);

  if (!tokenVerification.valid) {
    return { success: false, error: tokenVerification.error };
  }

  // Validate new password
  const validation = validatePassword(newPassword);
  if (!validation.valid) {
    return { success: false, error: validation.errors.join('. ') };
  }

  const { userId, email, tokenId } = tokenVerification;

  // Get current user to check password isn't the same
  const user = userOps.findById.get(userId);
  if (user && verifyPassword(newPassword, user.password)) {
    return { success: false, error: 'New password must be different from your previous password' };
  }

  // Update the password
  const hashedPassword = hashPassword(newPassword);
  userOps.updatePassword.run(hashedPassword, userId);

  // Mark token as used
  try {
    db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE id = ?').run(tokenId);
  } catch (err) {
    console.error('Failed to mark token as used:', err);
  }

  // Revoke all refresh tokens (force re-login on all devices)
  revokeAllUserTokens(userId);

  // Log the password reset
  logAuthEvent('password_reset_completed', userId, email, ipAddress, userAgent);

  return { success: true, message: 'Password has been reset successfully. Please log in with your new password.' };
}

// Clean up expired reset tokens (call periodically)
function cleanupExpiredResetTokens() {
  try {
    const result = db.prepare(`
      DELETE FROM password_reset_tokens
      WHERE expires_at < datetime('now') OR used = 1
    `).run();
    return result.changes;
  } catch (err) {
    return 0;
  }
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
  hashPassword,
  verifyPassword,
  validatePassword,
  authMiddleware,
  adminMiddleware,
  optionalAuthMiddleware,
  login,
  refreshTokens,
  logout,
  changePassword,
  updateProfile,
  registerUser,
  logAuthEvent,
  getAuthLogs,
  getPasswordRequirements,
  requestPasswordReset,
  verifyResetToken,
  resetPasswordWithToken,
  cleanupExpiredResetTokens
};
