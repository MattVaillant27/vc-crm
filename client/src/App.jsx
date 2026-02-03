import { useState, useEffect } from 'react';

const API_BASE = '/api';

// Auth helpers - JWT token management
const getToken = () => localStorage.getItem('token');
const setToken = (token) => localStorage.setItem('token', token);
const removeToken = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  localStorage.removeItem('preferences');
};
const getRefreshToken = () => localStorage.getItem('refreshToken');
const setRefreshToken = (token) => localStorage.setItem('refreshToken', token);
const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};
const setStoredUser = (user) => localStorage.setItem('user', JSON.stringify(user));
const getStoredPreferences = () => {
  try {
    return JSON.parse(localStorage.getItem('preferences') || '{}');
  } catch {
    return {};
  }
};
const setStoredPreferences = (prefs) => localStorage.setItem('preferences', JSON.stringify(prefs));

// Icons as simple SVG components
const Icons = {
  Logout: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
  Dashboard: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  Users: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Tasks: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  Plus: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  ArrowLeft: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  ),
  Mail: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Phone: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  Calendar: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  Check: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Trash: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  Edit: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  LinkedIn: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  ),
  Lightbulb: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 18h6" />
      <path d="M10 22h4" />
      <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
    </svg>
  ),
  Building: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
      <path d="M10 6h4" />
      <path d="M10 10h4" />
      <path d="M10 14h4" />
      <path d="M10 18h4" />
    </svg>
  ),
  User: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Search: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  ),
  Settings: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  Shield: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  UserPlus: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="8.5" cy="7" r="4" />
      <line x1="20" y1="8" x2="20" y2="14" />
      <line x1="23" y1="11" x2="17" y2="11" />
    </svg>
  ),
  Key: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
    </svg>
  ),
  Chart: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 20V10" />
      <path d="M18 20V4" />
      <path d="M6 20v-4" />
    </svg>
  ),
  DollarSign: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  ),
  Bell: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  ),
  Clock: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  AlertCircle: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  Activity: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  ),
  X: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  CheckSquare: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 11 12 14 22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  Square: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    </svg>
  ),
  MinusSquare: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  ),
};

// Utility functions
const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const getStatusClass = (status) => {
  const map = {
    'Active': 'active',
    'In Discussion': 'in-discussion',
    'Follow Up': 'follow-up',
    'Passed': 'passed',
    'Target': 'target',
    'Contacted': 'contacted',
    'Bounced': 'bounced',
    'Not a Fit': 'not-a-fit',
    'Greenfield': 'greenfield'
  };
  return map[status] || 'active';
};

const isOverdue = (date) => new Date(date) < new Date();

// API helpers with automatic token refresh
const api = {
  async request(endpoint, options = {}) {
    const headers = {
      'Authorization': `Bearer ${getToken()}`,
      ...options.headers
    };
    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }

    let res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });

    // If unauthorized, try to refresh token
    if (res.status === 401) {
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        const refreshRes = await fetch(`${API_BASE}/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken })
        });

        if (refreshRes.ok) {
          const { token, refreshToken: newRefreshToken } = await refreshRes.json();
          setToken(token);
          setRefreshToken(newRefreshToken);

          // Retry original request with new token
          res = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
              ...headers,
              'Authorization': `Bearer ${token}`
            },
            body: options.body ? JSON.stringify(options.body) : undefined
          });
        } else {
          // Refresh failed, clear auth
          removeToken();
          window.location.reload();
          return null;
        }
      }
    }

    return res;
  },

  async get(endpoint) {
    const res = await this.request(endpoint);
    return res?.json();
  },
  async post(endpoint, data) {
    const res = await this.request(endpoint, { method: 'POST', body: data });
    return res?.json();
  },
  async put(endpoint, data) {
    const res = await this.request(endpoint, { method: 'PUT', body: data });
    return res?.json();
  },
  async patch(endpoint, data) {
    const res = await this.request(endpoint, { method: 'PATCH', body: data });
    return res?.json();
  },
  async delete(endpoint) {
    await this.request(endpoint, { method: 'DELETE' });
  }
};

// Inline Editable Field Component
function InlineEditField({ value, field, label, onSave, type = 'text', options = null }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (editValue === value) {
      setIsEditing(false);
      return;
    }
    setSaving(true);
    await onSave(field, editValue);
    setSaving(false);
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && type !== 'textarea') {
      handleSave();
    }
    if (e.key === 'Escape') {
      setEditValue(value || '');
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <div className="inline-edit-active">
        {type === 'textarea' ? (
          <textarea
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            className="inline-edit-input"
          />
        ) : type === 'select' ? (
          <select
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            autoFocus
            className="inline-edit-input"
          >
            {options?.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            className="inline-edit-input"
          />
        )}
        <div className="inline-edit-actions">
          <button onClick={handleSave} disabled={saving} className="inline-save-btn">
            {saving ? '...' : <Icons.Check />}
          </button>
          <button onClick={() => { setEditValue(value || ''); setIsEditing(false); }} className="inline-cancel-btn">
            &times;
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="inline-edit-display" onClick={() => setIsEditing(true)}>
      <span className={!value ? 'empty-value' : ''}>
        {value || 'Click to add...'}
      </span>
      <button className="inline-edit-btn">
        <Icons.Edit />
      </button>
    </div>
  );
}

// Login Page
function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState({ type: '', text: '' });
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Login failed');
        setLoading(false);
        return;
      }

      // Store tokens and user data
      setToken(data.token);
      setRefreshToken(data.refreshToken);
      setStoredUser(data.user);
      setStoredPreferences(data.preferences);

      onLogin(data.user);
    } catch (err) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setForgotMessage({ type: '', text: '' });
    setForgotLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });

      const data = await res.json();

      if (data.success) {
        setForgotMessage({
          type: 'success',
          text: data.message
        });
        // DEV MODE: Show token for testing
        if (data._devToken) {
          console.log('DEV: Reset token:', data._devToken);
          setForgotMessage({
            type: 'success',
            text: `${data.message} (Dev mode: Check console for reset link)`
          });
        }
      } else {
        setForgotMessage({ type: 'error', text: data.error || 'Failed to send reset email' });
      }
    } catch (err) {
      setForgotMessage({ type: 'error', text: 'Network error. Please try again.' });
    }
    setForgotLoading(false);
  };

  if (showForgotPassword) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-header">
            <img src="/synq-logo.svg" alt="SYNQ" className="login-logo" />
            <p>Reset Password</p>
          </div>
          <form onSubmit={handleForgotPassword}>
            {forgotMessage.text && (
              <div className={`login-message ${forgotMessage.type}`}>
                {forgotMessage.text}
              </div>
            )}
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={forgotEmail}
                onChange={e => setForgotEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>
            <p className="forgot-instructions">
              Enter your email address and we'll send you instructions to reset your password.
            </p>
            <button type="submit" className="btn btn-primary login-btn" disabled={forgotLoading}>
              {forgotLoading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
          <div className="login-footer">
            <button
              type="button"
              className="btn-link"
              onClick={() => {
                setShowForgotPassword(false);
                setForgotMessage({ type: '', text: '' });
              }}
            >
              Back to Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <img src="/synq-logo.svg" alt="SYNQ" className="login-logo" />
          <p>Investor Management</p>
        </div>
        <form onSubmit={handleSubmit}>
          {error && <div className="login-error">{error}</div>}
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary login-btn" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <div className="login-footer">
          <button
            type="button"
            className="btn-link"
            onClick={() => setShowForgotPassword(true)}
          >
            Forgot your password?
          </button>
        </div>
      </div>
    </div>
  );
}

// Password Reset Page
function ResetPasswordPage({ token, onComplete }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tokenValid, setTokenValid] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ valid: false, errors: [] });

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/verify-reset-token?token=${encodeURIComponent(token)}`);
        const data = await res.json();

        if (data.valid) {
          setTokenValid(true);
          setUserInfo({ email: data.email, name: data.name });
        } else {
          setError(data.error || 'Invalid or expired reset link');
        }
      } catch (err) {
        setError('Failed to verify reset link. Please try again.');
      }
      setLoading(false);
    };

    if (token) {
      verifyToken();
    } else {
      setError('No reset token provided');
      setLoading(false);
    }
  }, [token]);

  const validatePasswordStrength = async (password) => {
    if (!password) {
      setPasswordStrength({ valid: false, errors: [] });
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/auth/validate-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const result = await res.json();
      setPasswordStrength(result);
    } catch (err) {
      // Client-side fallback
      const errors = [];
      if (password.length < 12) errors.push('At least 12 characters');
      if (!/[A-Z]/.test(password)) errors.push('One uppercase letter');
      if (!/[a-z]/.test(password)) errors.push('One lowercase letter');
      if (!/[0-9]/.test(password)) errors.push('One number');
      if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) errors.push('One special character');
      setPasswordStrength({ valid: errors.length === 0, errors });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!passwordStrength.valid) {
      setError('Please ensure your password meets all requirements');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword })
      });

      const data = await res.json();

      if (data.success) {
        setSuccess(true);
      } else {
        setError(data.error || 'Failed to reset password');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="loading-spinner"></div>
          <p>Verifying reset link...</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-header">
            <img src="/synq-logo.svg" alt="SYNQ" className="login-logo" />
            <p>Password Reset Complete</p>
          </div>
          <div className="login-message success">
            Your password has been reset successfully.
          </div>
          <button
            className="btn btn-primary login-btn"
            onClick={onComplete}
          >
            Return to Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-header">
            <img src="/synq-logo.svg" alt="SYNQ" className="login-logo" />
            <p>Reset Password</p>
          </div>
          <div className="login-error">{error}</div>
          <p className="forgot-instructions">
            This password reset link is invalid or has expired. Please request a new one.
          </p>
          <button
            className="btn btn-primary login-btn"
            onClick={onComplete}
          >
            Return to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <img src="/synq-logo.svg" alt="SYNQ" className="login-logo" />
          <p>Reset Password</p>
        </div>
        <form onSubmit={handleSubmit}>
          {error && <div className="login-error">{error}</div>}
          <p className="reset-user-info">
            Resetting password for: <strong>{userInfo?.email}</strong>
          </p>
          <div className="password-requirements-info">
            <p><strong>Password Requirements:</strong></p>
            <ul>
              <li>At least 12 characters</li>
              <li>One uppercase letter (A-Z)</li>
              <li>One lowercase letter (a-z)</li>
              <li>One number (0-9)</li>
              <li>One special character (!@#$%^&* etc.)</li>
            </ul>
          </div>
          <div className="form-group">
            <label>New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                validatePasswordStrength(e.target.value);
              }}
              placeholder="Enter new password"
              required
            />
            {newPassword && (
              <div className={`password-strength ${passwordStrength.valid ? 'valid' : 'invalid'}`}>
                {passwordStrength.valid ? (
                  <span className="strength-valid">Password meets all requirements</span>
                ) : (
                  <div className="strength-errors">
                    <span>Missing: {passwordStrength.errors.join(', ')}</span>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="form-group">
            <label>Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              required
            />
            {confirmPassword && newPassword !== confirmPassword && (
              <span className="form-error">Passwords do not match</span>
            )}
          </div>
          <button
            type="submit"
            className="btn btn-primary login-btn"
            disabled={submitting || !passwordStrength.valid || newPassword !== confirmPassword}
          >
            {submitting ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
        <div className="login-footer">
          <button type="button" className="btn-link" onClick={onComplete}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// Global Search Component
function GlobalSearch({ investors, contacts, firms, tasks, onSelectInvestor, onSelectContact, onNavigate }) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = ['all', 'firms', 'contacts', 'tasks'];

  const getResults = () => {
    if (!query.trim()) return { firms: [], contacts: [], tasks: [], total: 0 };

    const q = query.toLowerCase();

    const firmResults = (firms || investors || []).filter(f =>
      (f.name || f.firm || '').toLowerCase().includes(q) ||
      (f.focus || '').toLowerCase().includes(q) ||
      (f.stage || '').toLowerCase().includes(q) ||
      (f.status || '').toLowerCase().includes(q) ||
      (f.notes || '').toLowerCase().includes(q) ||
      (f.insights || '').toLowerCase().includes(q)
    ).slice(0, 10);

    const contactResults = (contacts || []).filter(c =>
      (c.name || '').toLowerCase().includes(q) ||
      (c.title || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.firm?.name || '').toLowerCase().includes(q)
    ).slice(0, 10);

    const taskResults = (tasks || []).filter(t =>
      (t.title || '').toLowerCase().includes(q) ||
      (t.description || '').toLowerCase().includes(q)
    ).slice(0, 10);

    return {
      firms: selectedCategory === 'all' || selectedCategory === 'firms' ? firmResults : [],
      contacts: selectedCategory === 'all' || selectedCategory === 'contacts' ? contactResults : [],
      tasks: selectedCategory === 'all' || selectedCategory === 'tasks' ? taskResults : [],
      total: firmResults.length + contactResults.length + taskResults.length
    };
  };

  const results = getResults();
  const hasResults = results.total > 0;

  return (
    <div className="global-search-container">
      <div className="global-search-input-wrapper">
        <Icons.Search />
        <input
          type="text"
          placeholder="Search firms, contacts, tasks..."
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          className="global-search-input"
        />
        {query && (
          <button className="clear-search-btn" onClick={() => { setQuery(''); setIsOpen(false); }}>×</button>
        )}
      </div>

      {isOpen && query && (
        <div className="global-search-dropdown">
          <div className="search-category-tabs">
            {categories.map(cat => (
              <button
                key={cat}
                className={`search-category-tab ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
                {cat === 'all' && <span className="tab-count">{results.total}</span>}
                {cat === 'firms' && <span className="tab-count">{results.firms.length}</span>}
                {cat === 'contacts' && <span className="tab-count">{results.contacts.length}</span>}
                {cat === 'tasks' && <span className="tab-count">{results.tasks.length}</span>}
              </button>
            ))}
          </div>

          <div className="search-results">
            {!hasResults && (
              <div className="no-results">No results found for "{query}"</div>
            )}

            {results.firms.length > 0 && (
              <div className="result-section">
                <div className="result-section-header">Firms</div>
                {results.firms.map(firm => (
                  <div
                    key={firm.id}
                    className="search-result-item"
                    onClick={() => {
                      onSelectInvestor(firm);
                      setIsOpen(false);
                      setQuery('');
                    }}
                  >
                    <div className="result-icon"><Icons.Building /></div>
                    <div className="result-content">
                      <div className="result-title">{firm.name || firm.firm}</div>
                      <div className="result-meta">
                        <span className={`status-badge ${getStatusClass(firm.status)}`}>{firm.status}</span>
                        {firm.focus && <span className="result-detail">{firm.focus.substring(0, 50)}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {results.contacts.length > 0 && (
              <div className="result-section">
                <div className="result-section-header">Contacts</div>
                {results.contacts.map(contact => (
                  <div
                    key={contact.id}
                    className="search-result-item"
                    onClick={() => {
                      if (contact.firm) onSelectInvestor(contact.firm);
                      setIsOpen(false);
                      setQuery('');
                    }}
                  >
                    <div className="result-icon"><Icons.User /></div>
                    <div className="result-content">
                      <div className="result-title">{contact.name}</div>
                      <div className="result-meta">
                        {contact.title && <span className="result-detail">{contact.title}</span>}
                        {contact.firm?.name && <span className="result-firm">at {contact.firm.name}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {results.tasks.length > 0 && (
              <div className="result-section">
                <div className="result-section-header">Tasks</div>
                {results.tasks.map(task => (
                  <div
                    key={task.id}
                    className="search-result-item"
                    onClick={() => {
                      onNavigate('tasks');
                      setIsOpen(false);
                      setQuery('');
                    }}
                  >
                    <div className="result-icon"><Icons.Tasks /></div>
                    <div className="result-content">
                      <div className="result-title">{task.title}</div>
                      <div className="result-meta">
                        <span className={`priority-badge ${task.priority?.toLowerCase()}`}>{task.priority}</span>
                        <span className="result-detail">Due: {formatDate(task.dueDate)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {isOpen && <div className="search-overlay" onClick={() => setIsOpen(false)} />}
    </div>
  );
}

// Sortable Table Header Component
function SortableHeader({ label, sortKey, currentSort, onSort }) {
  const isActive = currentSort.key === sortKey;
  const direction = isActive ? currentSort.direction : null;

  return (
    <th
      className="sortable-header"
      onClick={() => onSort(sortKey)}
    >
      {label}
      <span className="sort-indicator">
        {direction === 'asc' && ' ▲'}
        {direction === 'desc' && ' ▼'}
        {!direction && ' ⇅'}
      </span>
    </th>
  );
}

// Sort helper function
const sortData = (data, sortKey, direction) => {
  if (!sortKey || !direction) return data;

  return [...data].sort((a, b) => {
    let aVal = a[sortKey];
    let bVal = b[sortKey];

    // Handle nested properties
    if (sortKey === 'firm.name' || sortKey === 'firmName') {
      aVal = a.firm?.name || a.firmName || '';
      bVal = b.firm?.name || b.firmName || '';
    }

    // Handle dates
    if (sortKey === 'createdAt' || sortKey === 'dueDate' || sortKey === 'date') {
      aVal = new Date(aVal || 0);
      bVal = new Date(bVal || 0);
      return direction === 'asc' ? aVal - bVal : bVal - aVal;
    }

    // Handle numbers
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return direction === 'asc' ? aVal - bVal : bVal - aVal;
    }

    // Handle strings
    aVal = (aVal || '').toString().toLowerCase();
    bVal = (bVal || '').toString().toLowerCase();

    if (direction === 'asc') {
      return aVal.localeCompare(bVal);
    } else {
      return bVal.localeCompare(aVal);
    }
  });
};

// Reusable List Filters Component
function ListFilters({ searchTerm, onSearchChange, filters = [], filterValues = {}, onFilterChange, resultCount, totalCount }) {
  return (
    <div className="list-filters-section">
      <div className="list-filters">
        <div className="search-box">
          <Icons.Search />
          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchTerm && (
            <button className="clear-search-btn" onClick={() => onSearchChange('')}>&times;</button>
          )}
        </div>
        {filters.map(filter => (
          <select
            key={filter.key}
            value={filterValues[filter.key] || 'all'}
            onChange={(e) => onFilterChange(filter.key, e.target.value)}
            className="filter-select"
          >
            <option value="all">{filter.label}</option>
            {filter.options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        ))}
      </div>
      <div className="filter-results-count">
        Showing {resultCount} of {totalCount} items
      </div>
    </div>
  );
}

// Clickable Link Component for nested objects
function ClickableLink({ children, onClick, className = '' }) {
  return (
    <span
      className={`clickable-link ${className}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {children}
    </span>
  );
}

// User Management Component (Admin Only)
function UserManagement({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await api.get('/users');
      setUsers(data || []);
    } catch (err) {
      console.error('Error loading users:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateUser = async (userData) => {
    try {
      await api.post('/users', userData);
      loadUsers();
      setShowUserModal(false);
    } catch (err) {
      console.error('Error creating user:', err);
    }
  };

  const handleUpdateUser = async (userId, userData) => {
    try {
      await api.put(`/users/${userId}`, userData);
      loadUsers();
      setEditingUser(null);
    } catch (err) {
      console.error('Error updating user:', err);
    }
  };

  const handleToggleUserStatus = async (user) => {
    try {
      if (user.is_active) {
        await api.post(`/users/${user.id}/deactivate`);
      } else {
        await api.post(`/users/${user.id}/activate`);
      }
      loadUsers();
    } catch (err) {
      console.error('Error toggling user status:', err);
    }
  };

  const handleResetPassword = async (userId, newPassword) => {
    try {
      await api.post(`/users/${userId}/reset-password`, { newPassword });
      setShowResetPasswordModal(null);
    } catch (err) {
      console.error('Error resetting password:', err);
    }
  };

  // Filter users
  const filteredUsers = users.filter(u => {
    const matchesSearch = !searchTerm ||
      u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || u.role === filterRole;
    const matchesStatus = filterStatus === 'all' ||
      (filterStatus === 'active' && u.is_active) ||
      (filterStatus === 'inactive' && !u.is_active);
    return matchesSearch && matchesRole && matchesStatus;
  });

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading-spinner"></div>
        <p>Loading users...</p>
      </div>
    );
  }

  return (
    <div className="page-content user-management">
      <div className="page-header">
        <h1><Icons.Shield /> User Management</h1>
        <button className="add-btn" onClick={() => setShowUserModal(true)}>
          <Icons.UserPlus /> Add User
        </button>
      </div>

      <div className="list-filters">
        <div className="search-box">
          <Icons.Search />
          <input
            type="text"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)} className="filter-select">
          <option value="all">All Roles</option>
          <option value="admin">Admin</option>
          <option value="user">User</option>
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="filter-select">
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="filter-results-count">
        Showing {filteredUsers.length} of {users.length} users
      </div>

      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last Login</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(user => (
              <tr key={user.id} className={!user.is_active ? 'inactive-row' : ''}>
                <td>
                  <div className="user-cell">
                    <div className="user-avatar-small">
                      {user.name?.split(' ').map(n => n[0]).join('') || 'U'}
                    </div>
                    <span>{user.name}</span>
                  </div>
                </td>
                <td>{user.email}</td>
                <td>
                  <span className={`role-badge ${user.role}`}>
                    {user.role === 'admin' ? 'Admin' : 'User'}
                  </span>
                </td>
                <td>
                  <span className={`status-badge ${user.is_active ? 'active' : 'inactive'}`}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>{user.last_login ? formatDate(user.last_login) : 'Never'}</td>
                <td>
                  <div className="action-buttons">
                    <button
                      className="icon-btn"
                      onClick={() => setEditingUser(user)}
                      title="Edit user"
                    >
                      <Icons.Edit />
                    </button>
                    <button
                      className="icon-btn"
                      onClick={() => setShowResetPasswordModal(user)}
                      title="Reset password"
                    >
                      <Icons.Key />
                    </button>
                    {user.id !== currentUser.id && (
                      <button
                        className={`icon-btn ${user.is_active ? 'deactivate' : 'activate'}`}
                        onClick={() => handleToggleUserStatus(user)}
                        title={user.is_active ? 'Deactivate user' : 'Activate user'}
                      >
                        {user.is_active ? <Icons.Trash /> : <Icons.Check />}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showUserModal && (
        <UserFormModal
          onClose={() => setShowUserModal(false)}
          onSave={handleCreateUser}
          title="Add New User"
        />
      )}

      {editingUser && (
        <UserFormModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSave={(data) => handleUpdateUser(editingUser.id, data)}
          title="Edit User"
        />
      )}

      {showResetPasswordModal && (
        <ResetPasswordModal
          user={showResetPasswordModal}
          onClose={() => setShowResetPasswordModal(null)}
          onSave={(password) => handleResetPassword(showResetPasswordModal.id, password)}
        />
      )}
    </div>
  );
}

// User Form Modal
function UserFormModal({ user, onClose, onSave, title }) {
  const [formData, setFormData] = useState({
    email: user?.email || '',
    name: user?.name || '',
    role: user?.role || 'user',
    password: ''
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.email || !formData.name) {
      setError('Email and name are required');
      return;
    }

    if (!user && !formData.password) {
      setError('Password is required for new users');
      return;
    }

    if (!user && formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setSaving(true);
    try {
      const dataToSend = { ...formData };
      if (user) {
        delete dataToSend.password; // Don't send password on update
      }
      await onSave(dataToSend);
    } catch (err) {
      setError(err.message || 'An error occurred');
    }
    setSaving(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal user-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}
          <div className="form-group">
            <label>Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Full name"
              required
            />
          </div>
          <div className="form-group">
            <label>Email *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Email address"
              required
              disabled={!!user}
            />
          </div>
          {!user && (
            <div className="form-group">
              <label>Password *</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Minimum 6 characters"
                required
              />
            </div>
          )}
          <div className="form-group">
            <label>Role</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="modal-actions">
            <button type="button" className="cancel-btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="save-btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Reset Password Modal
function ResetPasswordModal({ user, onClose, onSave }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSaving(true);
    try {
      await onSave(password);
    } catch (err) {
      setError(err.message || 'An error occurred');
    }
    setSaving(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal reset-password-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Reset Password for {user.name}</h2>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}
          <div className="form-group">
            <label>New Password *</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              required
            />
          </div>
          <div className="form-group">
            <label>Confirm Password *</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              required
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="cancel-btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="save-btn" disabled={saving}>
              {saving ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Profile Settings Component
function ProfileSettings({ user, onUserUpdate }) {
  const [activeTab, setActiveTab] = useState('profile');
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    avatar: user?.avatar || ''
  });
  const [preferences, setPreferences] = useState(getStoredPreferences());
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  });
  const [passwordStrength, setPasswordStrength] = useState({ valid: false, errors: [] });
  const [passwordRequirements, setPasswordRequirements] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Fetch password requirements on mount
  useEffect(() => {
    const fetchRequirements = async () => {
      try {
        const req = await api.get('/auth/password-requirements');
        setPasswordRequirements(req);
      } catch (err) {
        // Default requirements if fetch fails
        setPasswordRequirements({
          minLength: 12,
          requireUppercase: true,
          requireLowercase: true,
          requireNumber: true,
          requireSpecial: true
        });
      }
    };
    fetchRequirements();
  }, []);

  // Validate password strength in real-time
  const validatePasswordStrength = async (password) => {
    if (!password) {
      setPasswordStrength({ valid: false, errors: [] });
      return;
    }
    try {
      const result = await api.post('/auth/validate-password', { password });
      setPasswordStrength(result);
    } catch (err) {
      // Client-side validation as fallback
      const errors = [];
      if (password.length < 12) errors.push('At least 12 characters');
      if (!/[A-Z]/.test(password)) errors.push('One uppercase letter');
      if (!/[a-z]/.test(password)) errors.push('One lowercase letter');
      if (!/[0-9]/.test(password)) errors.push('One number');
      if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) errors.push('One special character');
      setPasswordStrength({ valid: errors.length === 0, errors });
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await api.put('/profile', { name: profileData.name, email: profileData.email });
      if (res.success) {
        setStoredUser(res.user);
        onUserUpdate(res.user);
        setMessage({ type: 'success', text: 'Profile updated successfully' });
      } else {
        setMessage({ type: 'error', text: res.error || 'Failed to update profile' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to update profile' });
    }
    setSaving(false);
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      const updated = await api.put('/preferences', preferences);
      setStoredPreferences(updated);
      setPreferences(updated);
      setMessage({ type: 'success', text: 'Preferences saved successfully' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save preferences' });
    }
    setSaving(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    if (!passwordStrength.valid) {
      setMessage({ type: 'error', text: 'Please ensure your password meets all requirements' });
      return;
    }

    if (passwords.new !== passwords.confirm) {
      setMessage({ type: 'error', text: 'New passwords do not match' });
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/change-password', {
        currentPassword: passwords.current,
        newPassword: passwords.new
      });

      if (res.error) {
        setMessage({ type: 'error', text: res.error });
      } else {
        setMessage({ type: 'success', text: 'Password changed successfully. Please log in again.' });
        setPasswords({ current: '', new: '', confirm: '' });
        setPasswordStrength({ valid: false, errors: [] });
        // Clear tokens after password change
        setTimeout(() => {
          setToken(null);
          setRefreshToken(null);
          window.location.reload();
        }, 2000);
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to change password' });
    }
    setSaving(false);
  };

  return (
    <div className="page-content profile-settings">
      <div className="page-header">
        <h1><Icons.Settings /> Settings</h1>
      </div>

      <div className="settings-container">
        <div className="settings-tabs">
          <button
            className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <Icons.User /> Profile
          </button>
          <button
            className={`tab-btn ${activeTab === 'preferences' ? 'active' : ''}`}
            onClick={() => setActiveTab('preferences')}
          >
            <Icons.Settings /> Preferences
          </button>
          <button
            className={`tab-btn ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <Icons.Key /> Security
          </button>
        </div>

        <div className="settings-content">
          {message.text && (
            <div className={`settings-message ${message.type}`}>
              {message.text}
            </div>
          )}

          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="settings-form">
              <h3>Profile Information</h3>
              <div className="profile-avatar-section">
                <div className="user-avatar-large">
                  {profileData.name?.split(' ').map(n => n[0]).join('') || 'U'}
                </div>
                <div className="avatar-info">
                  <p className="user-email">{user?.email}</p>
                  <span className={`role-badge ${user?.role}`}>
                    {user?.role === 'admin' ? 'Administrator' : 'User'}
                  </span>
                </div>
              </div>
              <div className="form-group">
                <label>Display Name</label>
                <input
                  type="text"
                  value={profileData.name}
                  onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                  placeholder="Your name"
                  minLength="2"
                  required
                />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={profileData.email}
                  onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                  placeholder="your.email@example.com"
                  required
                />
                <span className="form-hint">Changing your email will require you to verify the new address</span>
              </div>
              <div className="form-actions">
                <button type="submit" className="save-btn" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'preferences' && (
            <form onSubmit={handleSavePreferences} className="settings-form">
              <h3>Application Preferences</h3>
              <div className="form-group">
                <label>Theme</label>
                <select
                  value={preferences.theme || 'light'}
                  onChange={(e) => setPreferences({ ...preferences, theme: e.target.value })}
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <div className="form-group">
                <label>Default View</label>
                <select
                  value={preferences.defaultView || 'dashboard'}
                  onChange={(e) => setPreferences({ ...preferences, defaultView: e.target.value })}
                >
                  <option value="dashboard">Dashboard</option>
                  <option value="firms">Firms</option>
                  <option value="contacts">Contacts</option>
                  <option value="investors">Pipeline</option>
                  <option value="tasks">Tasks</option>
                </select>
              </div>
              <div className="form-group">
                <label>Items Per Page</label>
                <select
                  value={preferences.itemsPerPage || 25}
                  onChange={(e) => setPreferences({ ...preferences, itemsPerPage: parseInt(e.target.value) })}
                >
                  <option value="10">10</option>
                  <option value="25">25</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
              </div>
              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    checked={preferences.notificationsEmail !== false}
                    onChange={(e) => setPreferences({ ...preferences, notificationsEmail: e.target.checked })}
                  />
                  Email Notifications
                </label>
              </div>
              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    checked={preferences.notificationsBrowser !== false}
                    onChange={(e) => setPreferences({ ...preferences, notificationsBrowser: e.target.checked })}
                  />
                  Browser Notifications
                </label>
              </div>
              <div className="form-actions">
                <button type="submit" className="save-btn" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Preferences'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'security' && (
            <form onSubmit={handleChangePassword} className="settings-form">
              <h3>Change Password</h3>
              <div className="password-requirements-info">
                <p><strong>Password Requirements:</strong></p>
                <ul>
                  <li>At least {passwordRequirements?.minLength || 12} characters</li>
                  <li>One uppercase letter (A-Z)</li>
                  <li>One lowercase letter (a-z)</li>
                  <li>One number (0-9)</li>
                  <li>One special character (!@#$%^&* etc.)</li>
                </ul>
              </div>
              <div className="form-group">
                <label>Current Password</label>
                <input
                  type="password"
                  value={passwords.current}
                  onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                  placeholder="Enter current password"
                  required
                />
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input
                  type="password"
                  value={passwords.new}
                  onChange={(e) => {
                    setPasswords({ ...passwords, new: e.target.value });
                    validatePasswordStrength(e.target.value);
                  }}
                  placeholder="Enter new password"
                  required
                />
                {passwords.new && (
                  <div className={`password-strength ${passwordStrength.valid ? 'valid' : 'invalid'}`}>
                    {passwordStrength.valid ? (
                      <span className="strength-valid">Password meets all requirements</span>
                    ) : (
                      <div className="strength-errors">
                        <span>Missing: {passwordStrength.errors.join(', ')}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Confirm New Password</label>
                <input
                  type="password"
                  value={passwords.confirm}
                  onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                  placeholder="Confirm new password"
                  required
                />
                {passwords.confirm && passwords.new !== passwords.confirm && (
                  <span className="form-error">Passwords do not match</span>
                )}
              </div>
              <div className="form-actions">
                <button
                  type="submit"
                  className="save-btn"
                  disabled={saving || !passwordStrength.valid || passwords.new !== passwords.confirm}
                >
                  {saving ? 'Changing...' : 'Change Password'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// Components
function Sidebar({ currentView, setCurrentView, user, onLogout }) {
  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <img src="/synq-logo.svg" alt="SYNQ" className="sidebar-logo" />
        <p>Investor Management</p>
      </div>
      <nav>
        <div
          className={`nav-item ${currentView === 'dashboard' ? 'active' : ''}`}
          onClick={() => setCurrentView('dashboard')}
        >
          <Icons.Dashboard /> Dashboard
        </div>
        <div
          className={`nav-item ${currentView === 'firms' ? 'active' : ''}`}
          onClick={() => setCurrentView('firms')}
        >
          <Icons.Building /> Firms
        </div>
        <div
          className={`nav-item ${currentView === 'contacts' ? 'active' : ''}`}
          onClick={() => setCurrentView('contacts')}
        >
          <Icons.User /> Contacts
        </div>
        <div
          className={`nav-item ${currentView === 'investors' ? 'active' : ''}`}
          onClick={() => setCurrentView('investors')}
        >
          <Icons.Users /> Pipeline
        </div>
        <div
          className={`nav-item ${currentView === 'tasks' ? 'active' : ''}`}
          onClick={() => setCurrentView('tasks')}
        >
          <Icons.Tasks /> Tasks
        </div>
        <div
          className={`nav-item ${currentView === 'rounds' ? 'active' : ''}`}
          onClick={() => setCurrentView('rounds')}
        >
          <Icons.Chart /> Rounds
        </div>
        <div
          className={`nav-item ${currentView === 'reports' ? 'active' : ''}`}
          onClick={() => setCurrentView('reports')}
        >
          <Icons.Activity /> Reports
        </div>

        <div className="nav-divider"></div>

        {user?.role === 'admin' && (
          <div
            className={`nav-item ${currentView === 'user-management' ? 'active' : ''}`}
            onClick={() => setCurrentView('user-management')}
          >
            <Icons.Shield /> User Management
          </div>
        )}
        <div
          className={`nav-item ${currentView === 'settings' ? 'active' : ''}`}
          onClick={() => setCurrentView('settings')}
        >
          <Icons.Settings /> Settings
        </div>
      </nav>
      <div className="sidebar-footer">
        <div className="user-info" onClick={() => setCurrentView('settings')} style={{ cursor: 'pointer' }}>
          <div className="user-avatar">{user?.name?.split(' ').map(n => n[0]).join('') || 'U'}</div>
          <div className="user-details">
            <span className="user-name">{user?.name || 'User'}</span>
            <span className="user-role">{user?.role === 'admin' ? 'Admin' : 'User'}</span>
          </div>
        </div>
        <div className="nav-item logout" onClick={onLogout}>
          <Icons.Logout /> Logout
        </div>
      </div>
    </div>
  );
}

function Dashboard({ stats, investors, tasks, conversations, onSelectInvestor, onToggleTask, analytics }) {
  const [activeFilter, setActiveFilter] = useState(null);
  const [filterValue, setFilterValue] = useState(null);
  const [dashboardView, setDashboardView] = useState('overview'); // 'overview', 'activity', 'tasks', 'stale'

  const roundStats = stats.roundStats;

  // Calculate all aggregates upfront
  const aggregates = {
    // By status
    byStatus: {},
    // By stage
    byStage: {},
    // Pipeline totals
    committed: { count: 0, total: 0, investors: [] },
    inDiscussion: { count: 0, total: 0, investors: [] },
    followUp: { count: 0, total: 0, investors: [] },
    // Targets
    greenfield: { count: 0, investors: [] },
    target: { count: 0, investors: [] },
    // Tasks
    pendingTasks: tasks?.filter(t => !t.completed) || [],
    overdueTasks: tasks?.filter(t => !t.completed && isOverdue(t.dueDate)) || [],
    // Recent conversations
    recentConversations: []
  };

  // Calculate aggregates
  if (investors && Array.isArray(investors)) {
    investors.forEach(inv => {
      // By status
      if (!aggregates.byStatus[inv.status]) {
        aggregates.byStatus[inv.status] = { count: 0, total: 0, investors: [] };
      }
      aggregates.byStatus[inv.status].count++;
      aggregates.byStatus[inv.status].total += inv.potentialChequeSize || 0;
      aggregates.byStatus[inv.status].investors.push(inv);

      // By stage
      const stage = inv.stage || 'Unknown';
      if (!aggregates.byStage[stage]) {
        aggregates.byStage[stage] = { count: 0, total: 0, investors: [] };
      }
      aggregates.byStage[stage].count++;
      aggregates.byStage[stage].total += inv.potentialChequeSize || 0;
      aggregates.byStage[stage].investors.push(inv);

      // Pipeline categories
      if (inv.status === 'Active') {
        aggregates.committed.count++;
        aggregates.committed.total += inv.potentialChequeSize || 0;
        aggregates.committed.investors.push(inv);
      } else if (inv.status === 'In Discussion') {
        aggregates.inDiscussion.count++;
        aggregates.inDiscussion.total += inv.potentialChequeSize || 0;
        aggregates.inDiscussion.investors.push(inv);
      } else if (inv.status === 'Follow Up') {
        aggregates.followUp.count++;
        aggregates.followUp.total += inv.potentialChequeSize || 0;
        aggregates.followUp.investors.push(inv);
      } else if (inv.status === 'Greenfield') {
        aggregates.greenfield.count++;
        aggregates.greenfield.investors.push(inv);
      } else if (inv.status === 'Target') {
        aggregates.target.count++;
        aggregates.target.investors.push(inv);
      }
    });
  }

  // Recent conversations
  if (conversations && Array.isArray(conversations)) {
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    aggregates.recentConversations = conversations.filter(c => new Date(c.date) > oneWeekAgo);
  }

  // Filter handlers
  const handleFilterClick = (filterType, value) => {
    if (activeFilter === filterType && filterValue === value) {
      setActiveFilter(null);
      setFilterValue(null);
    } else {
      setActiveFilter(filterType);
      setFilterValue(value);
    }
  };

  const clearFilter = () => {
    setActiveFilter(null);
    setFilterValue(null);
  };

  // Get filtered results based on active filter
  const getFilteredResults = () => {
    if (!activeFilter) return null;

    switch (activeFilter) {
      case 'status':
        return aggregates.byStatus[filterValue]?.investors || [];
      case 'stage':
        return aggregates.byStage[filterValue]?.investors || [];
      case 'pipeline':
        if (filterValue === 'committed') return aggregates.committed.investors;
        if (filterValue === 'inDiscussion') return aggregates.inDiscussion.investors;
        if (filterValue === 'followUp') return aggregates.followUp.investors;
        return [];
      case 'total':
        return investors || [];
      case 'active':
        return [...(aggregates.byStatus['Active']?.investors || []), ...(aggregates.byStatus['In Discussion']?.investors || [])];
      case 'pending':
        return aggregates.pendingTasks;
      case 'recent':
        const recentFirmIds = [...new Set(aggregates.recentConversations.map(c => c.firmId).filter(Boolean))];
        return investors?.filter(i => recentFirmIds.includes(i.id)) || [];
      default:
        return [];
    }
  };

  const filteredResults = getFilteredResults();
  const isTaskFilter = activeFilter === 'pending';

  // Get filter title
  const getFilterTitle = () => {
    switch (activeFilter) {
      case 'status': return `${filterValue} Investors`;
      case 'stage': return `${filterValue} Stage`;
      case 'pipeline':
        if (filterValue === 'committed') return 'Committed Investors';
        if (filterValue === 'inDiscussion') return 'In Discussion';
        if (filterValue === 'followUp') return 'Follow Up';
        return 'Pipeline';
      case 'total': return 'All Investors';
      case 'active': return 'Active Conversations';
      case 'pending': return 'Pending Tasks';
      case 'recent': return 'Recent Conversations';
      default: return 'Results';
    }
  };

  // Tooltip component for hover aggregates
  const AggregateTooltip = ({ count, total, label }) => (
    <div className="aggregate-tooltip">
      <div className="tooltip-row"><strong>{count}</strong> {label}</div>
      {total > 0 && <div className="tooltip-row">{formatCurrency(total)} potential</div>}
    </div>
  );

  return (
    <div className="dashboard">
      <div className="page-header">
        <h2>Dashboard</h2>
      </div>

      {/* Stats Grid - All clickable with tooltips */}
      <div className="stats-grid">
        <div
          className={`stat-card highlight clickable ${activeFilter === 'total' ? 'selected' : ''}`}
          onClick={() => handleFilterClick('total', 'all')}
          title={`View all ${stats.totalInvestors} investors`}
        >
          <h3>Total Firms</h3>
          <div className="value">{stats.totalInvestors}</div>
          <div className="stat-breakdown">
            {Object.entries(aggregates.byStatus).slice(0, 3).map(([status, data]) => (
              <span key={status} className="stat-mini">{data.count} {status}</span>
            ))}
          </div>
        </div>
        <div
          className={`stat-card clickable ${activeFilter === 'active' ? 'selected' : ''}`}
          onClick={() => handleFilterClick('active', 'active')}
          title={`${stats.activeConversations} active conversations with ${formatCurrency(aggregates.committed.total + aggregates.inDiscussion.total)} potential`}
        >
          <h3>Active Pipeline</h3>
          <div className="value">{aggregates.committed.count + aggregates.inDiscussion.count}</div>
          <div className="stat-breakdown">
            <span className="stat-mini">{formatCurrency(aggregates.committed.total + aggregates.inDiscussion.total)}</span>
          </div>
        </div>
        <div
          className={`stat-card clickable ${activeFilter === 'pending' ? 'selected' : ''}`}
          onClick={() => handleFilterClick('pending', 'pending')}
          title={aggregates.overdueTasks.length > 0 ? `${aggregates.overdueTasks.length} overdue!` : 'No overdue tasks'}
        >
          <h3>Pending Tasks</h3>
          <div className="value">{aggregates.pendingTasks.length}</div>
          {aggregates.overdueTasks.length > 0 && (
            <div className="stat-breakdown">
              <span className="stat-mini overdue">{aggregates.overdueTasks.length} overdue</span>
            </div>
          )}
        </div>
        <div
          className={`stat-card clickable ${activeFilter === 'status' && filterValue === 'Greenfield' ? 'selected' : ''}`}
          onClick={() => handleFilterClick('status', 'Greenfield')}
          title={`${aggregates.greenfield.count} greenfield prospects to research`}
        >
          <h3>Greenfield</h3>
          <div className="value">{aggregates.greenfield.count}</div>
          <div className="stat-breakdown">
            <span className="stat-mini">prospects</span>
          </div>
        </div>
      </div>

      {/* Status breakdown - clickable badges */}
      <div className="card status-breakdown-card">
        <div className="card-header">
          <h3>Investors by Status</h3>
        </div>
        <div className="status-badges-grid">
          {Object.entries(aggregates.byStatus)
            .sort((a, b) => b[1].count - a[1].count)
            .map(([status, data]) => (
              <div
                key={status}
                className={`status-badge-card clickable ${activeFilter === 'status' && filterValue === status ? 'selected' : ''}`}
                onClick={() => handleFilterClick('status', status)}
                title={`${data.count} investors, ${formatCurrency(data.total)} potential`}
              >
                <span className={`status-badge large ${getStatusClass(status)}`}>{status}</span>
                <div className="badge-stats">
                  <span className="badge-count">{data.count}</span>
                  {data.total > 0 && <span className="badge-total">{formatCurrency(data.total)}</span>}
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Filter Results */}
      {activeFilter && (
        <>
          <div className="filter-indicator">
            <span>Filtering by: <strong>{getFilterTitle()}</strong></span>
            <span className="filter-count">{filteredResults?.length || 0} results</span>
            <button className="clear-filter" onClick={clearFilter}>
              Clear filter ×
            </button>
          </div>

          <div className="card filter-results-card">
            <div className="card-header">
              <h3>{getFilterTitle()}</h3>
            </div>

            {!filteredResults || filteredResults.length === 0 ? (
              <div className="empty-state">
                <p>No results match this filter.</p>
              </div>
            ) : isTaskFilter ? (
              <table className="table tasks-table">
                <thead>
                  <tr>
                    <th className="checkbox-col"></th>
                    <th>Task</th>
                    <th>Firm</th>
                    <th>Due Date</th>
                    <th>Priority</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredResults.map(task => {
                    const firm = investors?.find(i => i.id === task.investorId || i.id === task.firmId);
                    return (
                      <tr key={task.id} className={isOverdue(task.dueDate) ? 'overdue-row' : ''}>
                        <td className="checkbox-col">
                          <div
                            className={`table-checkbox ${task.completed ? 'checked' : ''}`}
                            onClick={() => onToggleTask && onToggleTask(task)}
                          >
                            {task.completed && <Icons.Check />}
                          </div>
                        </td>
                        <td>{task.title}</td>
                        <td>
                          {firm ? (
                            <ClickableLink onClick={() => onSelectInvestor(firm)}>
                              {firm.firm || firm.name}
                            </ClickableLink>
                          ) : '-'}
                        </td>
                        <td className={isOverdue(task.dueDate) ? 'overdue-text' : ''}>
                          {formatDate(task.dueDate)}
                        </td>
                        <td>
                          <span className={`priority-badge ${task.priority?.toLowerCase()}`}>
                            {task.priority}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Firm</th>
                    <th>Status</th>
                    <th>Stage</th>
                    <th>Potential</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredResults.map(investor => (
                    <tr key={investor.id} onClick={() => onSelectInvestor(investor)}>
                      <td><strong>{investor.name || investor.firm}</strong></td>
                      <td>
                        <span
                          className={`status-badge clickable-badge ${getStatusClass(investor.status)}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFilterClick('status', investor.status);
                          }}
                          title={`Click to filter by ${investor.status}`}
                        >
                          {investor.status}
                        </span>
                      </td>
                      <td>
                        {investor.stage ? (
                          <span
                            className="stage-link"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFilterClick('stage', investor.stage);
                            }}
                            title={`Click to filter by ${investor.stage}`}
                          >
                            {investor.stage}
                          </span>
                        ) : '-'}
                      </td>
                      <td className="potential-col">
                        {investor.potentialChequeSize ? formatCurrency(investor.potentialChequeSize) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {/* Dashboard view tabs */}
      {!activeFilter && (
        <div className="dashboard-tabs">
          <button
            className={`dashboard-tab ${dashboardView === 'overview' ? 'active' : ''}`}
            onClick={() => setDashboardView('overview')}
          >
            <Icons.Dashboard /> Overview
          </button>
          <button
            className={`dashboard-tab ${dashboardView === 'activity' ? 'active' : ''}`}
            onClick={() => setDashboardView('activity')}
          >
            <Icons.Activity /> Recent Activity
          </button>
          <button
            className={`dashboard-tab ${dashboardView === 'tasks' ? 'active' : ''}`}
            onClick={() => setDashboardView('tasks')}
          >
            <Icons.Tasks /> Upcoming Tasks
          </button>
          <button
            className={`dashboard-tab ${dashboardView === 'stale' ? 'active' : ''}`}
            onClick={() => setDashboardView('stale')}
          >
            <Icons.AlertCircle /> Stale Investors
          </button>
        </div>
      )}

      {/* Overview - Default view */}
      {!activeFilter && dashboardView === 'overview' && (
        <div className="dashboard-grid">
          {/* Recent Activity Card */}
          <div className="card dashboard-card">
            <div className="card-header">
              <h3><Icons.Activity /> Recent Activity</h3>
              <button className="btn btn-link" onClick={() => setDashboardView('activity')}>
                View All
              </button>
            </div>
            {analytics?.recentActivity?.length > 0 ? (
              <div className="activity-list">
                {analytics.recentActivity.slice(0, 5).map(activity => (
                  <div key={activity.id} className="activity-item" onClick={() => {
                    const inv = investors.find(i => i.id === activity.firmId);
                    if (inv) onSelectInvestor(inv);
                  }}>
                    <div className="activity-icon">
                      {activity.type === 'Call' ? <Icons.Phone /> :
                       activity.type === 'Email' ? <Icons.Mail /> :
                       activity.type === 'Meeting' ? <Icons.Calendar /> :
                       <Icons.Activity />}
                    </div>
                    <div className="activity-content">
                      <div className="activity-title">
                        <strong>{activity.firmName}</strong>
                        <span className="activity-type">{activity.type}</span>
                      </div>
                      <div className="activity-notes">{activity.notes?.substring(0, 80)}{activity.notes?.length > 80 ? '...' : ''}</div>
                      <div className="activity-date">{formatDate(activity.date)}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state small">
                <p>No recent activity</p>
              </div>
            )}
          </div>

          {/* Upcoming Tasks Card */}
          <div className="card dashboard-card">
            <div className="card-header">
              <h3><Icons.Tasks /> Upcoming Tasks</h3>
              <button className="btn btn-link" onClick={() => setDashboardView('tasks')}>
                View All
              </button>
            </div>
            {analytics?.upcomingTasks?.length > 0 || analytics?.overdueTasks?.length > 0 ? (
              <div className="task-list-compact">
                {analytics.overdueTasks?.slice(0, 2).map(task => (
                  <div key={task.id} className="task-item-compact overdue">
                    <div className="task-indicator overdue"></div>
                    <div className="task-content">
                      <div className="task-title">{task.title}</div>
                      <div className="task-meta">
                        <span className="task-firm">{task.firmName}</span>
                        <span className="task-due overdue">Overdue: {formatDate(task.dueDate)}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {analytics.upcomingTasks?.slice(0, 3).map(task => (
                  <div key={task.id} className="task-item-compact">
                    <div className={`task-indicator ${task.priority?.toLowerCase()}`}></div>
                    <div className="task-content">
                      <div className="task-title">{task.title}</div>
                      <div className="task-meta">
                        <span className="task-firm">{task.firmName}</span>
                        <span className="task-due">Due: {formatDate(task.dueDate)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state small">
                <p>No upcoming tasks</p>
              </div>
            )}
          </div>

          {/* Stale Investors Card */}
          <div className="card dashboard-card">
            <div className="card-header">
              <h3><Icons.AlertCircle /> Needs Attention</h3>
              <button className="btn btn-link" onClick={() => setDashboardView('stale')}>
                View All
              </button>
            </div>
            {analytics?.staleInvestors?.length > 0 ? (
              <div className="stale-list">
                {analytics.staleInvestors.slice(0, 5).map(inv => (
                  <div key={inv.id} className="stale-item" onClick={() => {
                    const investor = investors.find(i => i.id === inv.id);
                    if (investor) onSelectInvestor(investor);
                  }}>
                    <div className="stale-info">
                      <div className="stale-name">{inv.name}</div>
                      <span className={`status-badge small ${getStatusClass(inv.status)}`}>{inv.status}</span>
                    </div>
                    <div className="stale-meta">
                      {inv.daysSinceActivity ? (
                        <span className="days-stale">{inv.daysSinceActivity} days ago</span>
                      ) : (
                        <span className="days-stale never">No activity</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state small">
                <p>All investors are up to date!</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Activity View */}
      {!activeFilter && dashboardView === 'activity' && (
        <div className="card">
          <div className="card-header">
            <h3>Recent Activity</h3>
          </div>
          {analytics?.recentActivity?.length > 0 ? (
            <div className="activity-list full">
              {analytics.recentActivity.map(activity => (
                <div key={activity.id} className="activity-item" onClick={() => {
                  const inv = investors.find(i => i.id === activity.firmId);
                  if (inv) onSelectInvestor(inv);
                }}>
                  <div className="activity-icon">
                    {activity.type === 'Call' ? <Icons.Phone /> :
                     activity.type === 'Email' ? <Icons.Mail /> :
                     activity.type === 'Meeting' ? <Icons.Calendar /> :
                     <Icons.Activity />}
                  </div>
                  <div className="activity-content">
                    <div className="activity-title">
                      <strong>{activity.firmName}</strong>
                      <span className="activity-type">{activity.type}</span>
                    </div>
                    <div className="activity-notes">{activity.notes}</div>
                    <div className="activity-date">{formatDate(activity.date)}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No recent activity to show.</p>
            </div>
          )}
        </div>
      )}

      {/* Full Tasks View */}
      {!activeFilter && dashboardView === 'tasks' && (
        <div className="card">
          <div className="card-header">
            <h3>Upcoming & Overdue Tasks</h3>
          </div>
          {(analytics?.overdueTasks?.length > 0 || analytics?.upcomingTasks?.length > 0) ? (
            <table className="table tasks-table">
              <thead>
                <tr>
                  <th className="checkbox-col"></th>
                  <th>Task</th>
                  <th>Firm</th>
                  <th>Due Date</th>
                  <th>Priority</th>
                </tr>
              </thead>
              <tbody>
                {analytics.overdueTasks?.map(task => {
                  const fullTask = tasks?.find(t => t.id === task.id);
                  return (
                    <tr key={task.id} className="overdue-row">
                      <td className="checkbox-col">
                        <div
                          className="table-checkbox"
                          onClick={() => fullTask && onToggleTask(fullTask)}
                        >
                        </div>
                      </td>
                      <td>{task.title}</td>
                      <td>
                        <ClickableLink onClick={() => {
                          const inv = investors.find(i => i.id === task.firmId);
                          if (inv) onSelectInvestor(inv);
                        }}>
                          {task.firmName}
                        </ClickableLink>
                      </td>
                      <td className="overdue-text">{formatDate(task.dueDate)}</td>
                      <td>
                        <span className={`priority-badge ${task.priority?.toLowerCase()}`}>
                          {task.priority}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {analytics.upcomingTasks?.map(task => {
                  const fullTask = tasks?.find(t => t.id === task.id);
                  return (
                    <tr key={task.id}>
                      <td className="checkbox-col">
                        <div
                          className="table-checkbox"
                          onClick={() => fullTask && onToggleTask(fullTask)}
                        >
                        </div>
                      </td>
                      <td>{task.title}</td>
                      <td>
                        <ClickableLink onClick={() => {
                          const inv = investors.find(i => i.id === task.firmId);
                          if (inv) onSelectInvestor(inv);
                        }}>
                          {task.firmName}
                        </ClickableLink>
                      </td>
                      <td>{formatDate(task.dueDate)}</td>
                      <td>
                        <span className={`priority-badge ${task.priority?.toLowerCase()}`}>
                          {task.priority}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <p>No upcoming or overdue tasks.</p>
            </div>
          )}
        </div>
      )}

      {/* Full Stale Investors View */}
      {!activeFilter && dashboardView === 'stale' && (
        <div className="card">
          <div className="card-header">
            <h3>Stale Investors (No Activity in 30+ Days)</h3>
          </div>
          {analytics?.staleInvestors?.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Firm</th>
                  <th>Status</th>
                  <th>Last Activity</th>
                  <th>Days Since</th>
                </tr>
              </thead>
              <tbody>
                {analytics.staleInvestors.map(inv => (
                  <tr key={inv.id} onClick={() => {
                    const investor = investors.find(i => i.id === inv.id);
                    if (investor) onSelectInvestor(investor);
                  }}>
                    <td><strong>{inv.name}</strong></td>
                    <td>
                      <span className={`status-badge ${getStatusClass(inv.status)}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td>{inv.lastActivity ? formatDate(inv.lastActivity) : 'Never'}</td>
                    <td className="stale-days">
                      {inv.daysSinceActivity ? `${inv.daysSinceActivity} days` : 'No activity'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <Icons.Check />
              <p>Great job! All active investors have been contacted recently.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Reporting Dashboard Component
function ReportingDashboard({ onSelectInvestor }) {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeChart, setActiveChart] = useState('status'); // status, stage, funnel, tasks

  useEffect(() => {
    loadReportData();
  }, []);

  const loadReportData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get('/reports/overview');
      if (data && !data.error) {
        setReportData(data);
      } else {
        setError(data?.error || 'Failed to load report data');
      }
    } catch (err) {
      console.error('Error loading report data:', err);
      setError('Failed to load report data. Please try again.');
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="page-content">
        <div className="page-header">
          <h2><Icons.Chart /> Reports & Analytics</h2>
        </div>
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading report data...</p>
        </div>
      </div>
    );
  }

  if (error || !reportData) {
    return (
      <div className="page-content">
        <div className="page-header">
          <h2><Icons.Chart /> Reports & Analytics</h2>
          <button className="btn btn-secondary" onClick={loadReportData}>
            Retry
          </button>
        </div>
        <div className="empty-state">
          <Icons.AlertCircle />
          <p>{error || 'Unable to load report data. Please try again.'}</p>
        </div>
      </div>
    );
  }

  // Safely access nested data with defaults
  const pipelineByStatus = reportData.pipelineByStatus || [];
  const pipelineByStage = reportData.pipelineByStage || [];
  const taskStats = reportData.taskStats || { total: 0, completed: 0, overdue: 0, pending: 0, completionRate: 0 };
  const tasksByPriority = reportData.tasksByPriority || [];
  const topInvestors = reportData.topInvestors || [];
  const ownerDistribution = reportData.ownerDistribution || [];
  const roundProgress = reportData.roundProgress || [];
  const conversionFunnel = reportData.conversionFunnel || { total: 0, target: 0, contacted: 0, inDiscussion: 0, followUp: 0, active: 0 };

  // Calculate max values for bar scaling
  const maxStatusCount = Math.max(...pipelineByStatus.map(p => p.count || 0), 1);
  const maxStageCount = Math.max(...pipelineByStage.map(p => p.count || 0), 1);
  const maxFunnelCount = Math.max(
    conversionFunnel.total || 0,
    conversionFunnel.target || 0,
    conversionFunnel.contacted || 0,
    conversionFunnel.inDiscussion || 0,
    conversionFunnel.followUp || 0,
    conversionFunnel.active || 0,
    1
  );

  // Format funnel data
  const funnelStages = [
    { name: 'Total Firms', value: conversionFunnel.total || 0, color: '#6b7280' },
    { name: 'Targets', value: conversionFunnel.target || 0, color: '#8b5cf6' },
    { name: 'Contacted', value: conversionFunnel.contacted || 0, color: '#06b6d4' },
    { name: 'In Discussion', value: conversionFunnel.inDiscussion || 0, color: '#3b82f6' },
    { name: 'Follow Up', value: conversionFunnel.followUp || 0, color: '#f59e0b' },
    { name: 'Active', value: conversionFunnel.active || 0, color: '#10b981' }
  ];

  // Calculate total pipeline value
  const totalPipelineValue = pipelineByStatus.reduce((sum, p) => sum + (p.totalPotential || 0), 0);

  return (
    <div className="page-content reporting-dashboard">
      <div className="page-header">
        <h2><Icons.Chart /> Reports & Analytics</h2>
        <button className="btn btn-secondary" onClick={loadReportData}>
          Refresh Data
        </button>
      </div>

      {/* Summary Stats */}
      <div className="report-summary-grid">
        <div className="report-stat-card">
          <div className="report-stat-icon pipeline">
            <Icons.Users />
          </div>
          <div className="report-stat-content">
            <span className="report-stat-value">{conversionFunnel.total || 0}</span>
            <span className="report-stat-label">Total Firms</span>
          </div>
        </div>
        <div className="report-stat-card">
          <div className="report-stat-icon active">
            <Icons.Check />
          </div>
          <div className="report-stat-content">
            <span className="report-stat-value">{conversionFunnel.active || 0}</span>
            <span className="report-stat-label">Active Investors</span>
          </div>
        </div>
        <div className="report-stat-card">
          <div className="report-stat-icon tasks">
            <Icons.Tasks />
          </div>
          <div className="report-stat-content">
            <span className="report-stat-value">{taskStats.completionRate || 0}%</span>
            <span className="report-stat-label">Task Completion</span>
          </div>
        </div>
        <div className="report-stat-card">
          <div className="report-stat-icon potential">
            <Icons.DollarSign />
          </div>
          <div className="report-stat-content">
            <span className="report-stat-value">
              {formatCurrency(totalPipelineValue)}
            </span>
            <span className="report-stat-label">Total Pipeline</span>
          </div>
        </div>
      </div>

      {/* Chart Selection Tabs */}
      <div className="report-tabs">
        <button
          className={`report-tab ${activeChart === 'status' ? 'active' : ''}`}
          onClick={() => setActiveChart('status')}
        >
          By Status
        </button>
        <button
          className={`report-tab ${activeChart === 'stage' ? 'active' : ''}`}
          onClick={() => setActiveChart('stage')}
        >
          By Stage
        </button>
        <button
          className={`report-tab ${activeChart === 'funnel' ? 'active' : ''}`}
          onClick={() => setActiveChart('funnel')}
        >
          Conversion Funnel
        </button>
        <button
          className={`report-tab ${activeChart === 'tasks' ? 'active' : ''}`}
          onClick={() => setActiveChart('tasks')}
        >
          Tasks
        </button>
      </div>

      {/* Charts */}
      <div className="report-charts-container">
        {/* Pipeline by Status */}
        {activeChart === 'status' && (
          <div className="report-chart-card">
            <h3>Pipeline by Status</h3>
            {pipelineByStatus.length > 0 ? (
              <div className="horizontal-bar-chart">
                {pipelineByStatus.map(item => (
                  <div key={item.status || 'unknown'} className="bar-chart-row">
                    <div className="bar-label">
                      <span className={`status-badge ${getStatusClass(item.status)}`}>{item.status || 'Unknown'}</span>
                    </div>
                    <div className="bar-container">
                      <div
                        className={`bar-fill ${getStatusClass(item.status)}`}
                        style={{ width: `${((item.count || 0) / maxStatusCount) * 100}%` }}
                      />
                    </div>
                    <div className="bar-values">
                      <span className="bar-count">{item.count || 0}</span>
                      <span className="bar-amount">{formatCurrency(item.totalPotential || 0)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state small">
                <p>No pipeline data available</p>
              </div>
            )}
          </div>
        )}

        {/* Pipeline by Stage */}
        {activeChart === 'stage' && (
          <div className="report-chart-card">
            <h3>Pipeline by Stage</h3>
            {pipelineByStage.length > 0 ? (
              <div className="horizontal-bar-chart">
                {pipelineByStage.map(item => (
                  <div key={item.stage || 'unknown'} className="bar-chart-row">
                    <div className="bar-label">
                      <span className="stage-label">{item.stage || 'Unknown'}</span>
                    </div>
                    <div className="bar-container">
                      <div
                        className="bar-fill stage"
                        style={{ width: `${((item.count || 0) / maxStageCount) * 100}%` }}
                      />
                    </div>
                    <div className="bar-values">
                      <span className="bar-count">{item.count || 0}</span>
                      <span className="bar-amount">{formatCurrency(item.totalPotential || 0)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state small">
                <p>No stage data available</p>
              </div>
            )}
          </div>
        )}

        {/* Conversion Funnel */}
        {activeChart === 'funnel' && (
          <div className="report-chart-card">
            <h3>Conversion Funnel</h3>
            <div className="funnel-chart">
              {funnelStages.map((stage, index) => (
                <div key={stage.name} className="funnel-stage">
                  <div className="funnel-bar-container">
                    <div
                      className="funnel-bar"
                      style={{
                        width: `${Math.max((stage.value / maxFunnelCount) * 100, 5)}%`,
                        background: stage.color
                      }}
                    >
                      <span className="funnel-value">{stage.value}</span>
                    </div>
                  </div>
                  <div className="funnel-label">{stage.name}</div>
                  {index < funnelStages.length - 1 && stage.value > 0 && funnelStages[index + 1].value > 0 && (
                    <div className="funnel-conversion">
                      {Math.round((funnelStages[index + 1].value / stage.value) * 100)}%
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tasks */}
        {activeChart === 'tasks' && (
          <div className="report-chart-card">
            <h3>Task Overview</h3>
            <div className="task-stats-grid">
              <div className="task-stat completed">
                <div className="task-stat-circle">
                  <span className="task-stat-number">{taskStats.completed || 0}</span>
                </div>
                <span className="task-stat-label">Completed</span>
              </div>
              <div className="task-stat pending">
                <div className="task-stat-circle">
                  <span className="task-stat-number">{taskStats.pending || 0}</span>
                </div>
                <span className="task-stat-label">Pending</span>
              </div>
              <div className="task-stat overdue">
                <div className="task-stat-circle">
                  <span className="task-stat-number">{taskStats.overdue || 0}</span>
                </div>
                <span className="task-stat-label">Overdue</span>
              </div>
            </div>

            {tasksByPriority.length > 0 && (
              <>
                <h4>By Priority</h4>
                <div className="priority-breakdown">
                  {tasksByPriority.map(item => (
                    <div key={item.priority || 'unknown'} className="priority-row">
                      <span className={`priority-badge ${(item.priority || 'medium').toLowerCase()}`}>{item.priority || 'Unknown'}</span>
                      <div className="priority-bar-container">
                        <div
                          className="priority-bar completed"
                          style={{ width: `${(item.total || 0) > 0 ? ((item.completed || 0) / item.total) * 100 : 0}%` }}
                        />
                        <div
                          className="priority-bar pending"
                          style={{ width: `${(item.total || 0) > 0 ? ((item.pending || 0) / item.total) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="priority-counts">
                        {item.completed || 0}/{item.total || 0}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Secondary Charts Row */}
      <div className="report-secondary-grid">
        {/* Top Investors */}
        <div className="card report-card">
          <div className="card-header">
            <h3>Top Investors by Potential</h3>
          </div>
          <div className="top-investors-list">
            {topInvestors.length > 0 ? topInvestors.map((investor, index) => (
              <div
                key={investor.id || index}
                className="top-investor-item"
                onClick={() => onSelectInvestor && onSelectInvestor(investor)}
              >
                <span className="investor-rank">#{index + 1}</span>
                <div className="investor-info">
                  <span className="investor-name">{investor.name || 'Unknown'}</span>
                  <span className={`status-badge small ${getStatusClass(investor.status)}`}>{investor.status || 'Unknown'}</span>
                </div>
                <span className="investor-potential">{formatCurrency(investor.potentialChequeSize || 0)}</span>
              </div>
            )) : (
              <div className="empty-state small">
                <p>No investors with potential cheque size</p>
              </div>
            )}
          </div>
        </div>

        {/* Owner Distribution */}
        <div className="card report-card">
          <div className="card-header">
            <h3>Owner Distribution</h3>
          </div>
          <div className="owner-distribution-list">
            {ownerDistribution.length > 0 ? ownerDistribution.map((owner, index) => (
              <div key={owner.ownerName || index} className="owner-item">
                <div className="owner-info">
                  <div className="owner-avatar">
                    {(owner.ownerName || 'U').split(' ').map(n => n[0]).join('').substring(0, 2)}
                  </div>
                  <span className="owner-name">{owner.ownerName || 'Unassigned'}</span>
                </div>
                <div className="owner-stats">
                  <span className="owner-count">{owner.firmCount || 0} firms</span>
                  <span className="owner-potential">{formatCurrency(owner.totalPotential || 0)}</span>
                </div>
              </div>
            )) : (
              <div className="empty-state small">
                <p>No owner data available</p>
              </div>
            )}
          </div>
        </div>

        {/* Round Progress */}
        {roundProgress.length > 0 && (
          <div className="card report-card full-width">
            <div className="card-header">
              <h3>Round Progress</h3>
            </div>
            <div className="round-progress-list">
              {roundProgress.map(round => (
                <div key={round.id} className="round-progress-item">
                  <div className="round-info">
                    <span className="round-name">{round.name || 'Unnamed Round'}</span>
                    <span className="round-status">{round.status || 'Unknown'}</span>
                  </div>
                  <div className="round-progress-bar-container">
                    <div className="round-progress-bar">
                      <div
                        className="round-bar-segment committed"
                        style={{ width: `${(round.targetAmount || 0) > 0 ? ((round.committed || 0) / round.targetAmount) * 100 : 0}%` }}
                      />
                      <div
                        className="round-bar-segment soft"
                        style={{ width: `${(round.targetAmount || 0) > 0 ? ((round.softCommit || 0) / round.targetAmount) * 100 : 0}%` }}
                      />
                      <div
                        className="round-bar-segment potential"
                        style={{ width: `${(round.targetAmount || 0) > 0 ? ((round.potential || 0) / round.targetAmount) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                  <div className="round-amounts">
                    <span className="committed">{formatCurrency(round.committed || 0)} committed</span>
                    <span className="target">of {formatCurrency(round.targetAmount || 0)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Bulk Actions Toolbar Component
function BulkActionsToolbar({ selectedIds, investors, rounds, users, onBulkAction, onClearSelection }) {
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showRoundDropdown, setShowRoundDropdown] = useState(false);
  const [showOwnerDropdown, setShowOwnerDropdown] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [processing, setProcessing] = useState(false);

  const allStatuses = ['Active', 'In Discussion', 'Follow Up', 'Passed', 'Target', 'Contacted', 'Bounced', 'Not a Fit', 'Greenfield'];
  const activeRounds = rounds.filter(r => r.status === 'Active' || r.status === 'Planning');

  const handleBulkStatus = async (status) => {
    setProcessing(true);
    await onBulkAction('status', { status });
    setShowStatusDropdown(false);
    setProcessing(false);
  };

  const handleBulkOwner = async (ownerId) => {
    setProcessing(true);
    await onBulkAction('owner', { ownerId });
    setShowOwnerDropdown(false);
    setProcessing(false);
  };

  const handleBulkRound = async (roundId) => {
    setProcessing(true);
    await onBulkAction('round', { roundId });
    setShowRoundDropdown(false);
    setProcessing(false);
  };

  const handleBulkDelete = async () => {
    setProcessing(true);
    await onBulkAction('delete', {});
    setShowDeleteConfirm(false);
    setProcessing(false);
  };

  if (selectedIds.length === 0) return null;

  return (
    <div className="bulk-actions-toolbar">
      <div className="bulk-selection-info">
        <button className="btn btn-sm btn-secondary" onClick={onClearSelection}>
          <Icons.X />
        </button>
        <span className="selection-count">{selectedIds.length} selected</span>
      </div>

      <div className="bulk-actions">
        {/* Update Status */}
        <div className="bulk-action-dropdown">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => setShowStatusDropdown(!showStatusDropdown)}
            disabled={processing}
          >
            Update Status
          </button>
          {showStatusDropdown && (
            <div className="dropdown-menu">
              {allStatuses.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleBulkStatus(status)}
                >
                  <span className={`status-badge small ${getStatusClass(status)}`}>{status}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Assign Owner */}
        <div className="bulk-action-dropdown">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => setShowOwnerDropdown(!showOwnerDropdown)}
            disabled={processing}
          >
            Assign Owner
          </button>
          {showOwnerDropdown && (
            <div className="dropdown-menu">
              {users.map(user => (
                <button
                  key={user.id}
                  className="dropdown-item"
                  onClick={() => handleBulkOwner(user.id)}
                >
                  {user.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Add to Round */}
        <div className="bulk-action-dropdown">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => setShowRoundDropdown(!showRoundDropdown)}
            disabled={processing || activeRounds.length === 0}
          >
            Add to Round
          </button>
          {showRoundDropdown && (
            <div className="dropdown-menu">
              {activeRounds.length > 0 ? activeRounds.map(round => (
                <button
                  key={round.id}
                  className="dropdown-item"
                  onClick={() => handleBulkRound(round.id)}
                >
                  {round.name}
                </button>
              )) : (
                <div className="dropdown-item disabled">No active rounds</div>
              )}
            </div>
          )}
        </div>

        {/* Delete */}
        <div className="bulk-action-dropdown">
          <button
            className="btn btn-sm btn-danger"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={processing}
          >
            <Icons.Trash /> Delete
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirm Delete</h3>
              <button className="close-btn" onClick={() => setShowDeleteConfirm(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete <strong>{selectedIds.length}</strong> investor{selectedIds.length !== 1 ? 's' : ''}?</p>
              <p className="text-muted">This action cannot be undone. All related contacts, tasks, and conversations will also be deleted.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDeleteConfirm(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleBulkDelete} disabled={processing}>
                {processing ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dropdown overlay */}
      {(showStatusDropdown || showRoundDropdown || showOwnerDropdown) && (
        <div
          className="dropdown-overlay"
          onClick={() => {
            setShowStatusDropdown(false);
            setShowRoundDropdown(false);
            setShowOwnerDropdown(false);
          }}
        />
      )}
    </div>
  );
}

function InvestorList({ investors, onSelect, onAdd, rounds, users, onBulkAction }) {
  const [viewMode, setViewMode] = useState('pipeline'); // 'pipeline' or 'targets'
  const [sort, setSort] = useState({ key: 'name', direction: 'asc' });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);

  const handleSort = (key) => {
    setSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Separate pipeline (active conversations) from targets
  const pipelineStatuses = ['In Discussion', 'Follow Up', 'Active', 'Passed'];
  const targetStatuses = ['Target', 'Contacted', 'Bounced', 'Not a Fit', 'Greenfield'];

  const pipelineInvestors = investors.filter(i => pipelineStatuses.includes(i.status));
  const targetInvestors = investors.filter(i => targetStatuses.includes(i.status));

  const baseInvestors = viewMode === 'pipeline' ? pipelineInvestors : targetInvestors;
  const currentStatuses = viewMode === 'pipeline' ? pipelineStatuses : targetStatuses;

  // Apply search and filters
  const filteredInvestors = baseInvestors.filter(investor => {
    const matchesSearch = !searchTerm ||
      (investor.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (investor.firm || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (investor.focus || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || investor.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const sortedInvestors = sortData(filteredInvestors, sort.key, sort.direction);

  const statusOptions = currentStatuses.map(s => ({ value: s, label: s }));

  // Selection handlers
  const handleSelectAll = () => {
    if (selectedIds.length === sortedInvestors.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedInvestors.map(i => i.id));
    }
  };

  const handleSelectOne = (id, e) => {
    e.stopPropagation();
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  // Clear selection when changing views
  useEffect(() => {
    setSelectedIds([]);
  }, [viewMode]);

  // Handle bulk actions
  const handleBulkAction = async (action, data) => {
    await onBulkAction(action, { investorIds: selectedIds, ...data });
    setSelectedIds([]);
  };

  const isAllSelected = sortedInvestors.length > 0 && selectedIds.length === sortedInvestors.length;
  const isSomeSelected = selectedIds.length > 0 && selectedIds.length < sortedInvestors.length;

  return (
    <div>
      <div className="page-header">
        <h2>Pipeline</h2>
        <button className="btn btn-primary" onClick={onAdd}>
          <Icons.Plus /> Add Investor
        </button>
      </div>

      <div className="investor-tabs">
        <button
          className={`investor-tab ${viewMode === 'pipeline' ? 'active' : ''}`}
          onClick={() => { setViewMode('pipeline'); setStatusFilter('all'); }}
        >
          Active Pipeline ({pipelineInvestors.length})
        </button>
        <button
          className={`investor-tab ${viewMode === 'targets' ? 'active' : ''}`}
          onClick={() => { setViewMode('targets'); setStatusFilter('all'); }}
        >
          Targets ({targetInvestors.length})
        </button>
      </div>

      <ListFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        filters={[
          { key: 'status', label: 'All Statuses', options: statusOptions }
        ]}
        filterValues={{ status: statusFilter }}
        onFilterChange={(key, value) => setStatusFilter(value)}
        resultCount={filteredInvestors.length}
        totalCount={baseInvestors.length}
      />

      {/* Bulk Actions Toolbar */}
      <BulkActionsToolbar
        selectedIds={selectedIds}
        investors={investors}
        rounds={rounds || []}
        users={users || []}
        onBulkAction={handleBulkAction}
        onClearSelection={clearSelection}
      />

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th className="checkbox-col">
                <div
                  className={`select-all-checkbox ${isAllSelected ? 'checked' : ''} ${isSomeSelected ? 'indeterminate' : ''}`}
                  onClick={handleSelectAll}
                >
                  {isAllSelected ? <Icons.CheckSquare /> : isSomeSelected ? <Icons.MinusSquare /> : <Icons.Square />}
                </div>
              </th>
              {viewMode === 'targets' ? (
                <SortableHeader label="Firm" sortKey="firm" currentSort={sort} onSort={handleSort} />
              ) : (
                <SortableHeader label="Name" sortKey="name" currentSort={sort} onSort={handleSort} />
              )}
              {viewMode === 'pipeline' && <SortableHeader label="Firm" sortKey="firm" currentSort={sort} onSort={handleSort} />}
              {viewMode === 'targets' && <SortableHeader label="Focus" sortKey="focus" currentSort={sort} onSort={handleSort} />}
              {viewMode === 'targets' && <SortableHeader label="Stage" sortKey="stage" currentSort={sort} onSort={handleSort} />}
              <SortableHeader label="Status" sortKey="status" currentSort={sort} onSort={handleSort} />
              {viewMode === 'targets' && <SortableHeader label="Fund Size" sortKey="fundSize" currentSort={sort} onSort={handleSort} />}
              {viewMode === 'pipeline' && <SortableHeader label="Potential" sortKey="potentialChequeSize" currentSort={sort} onSort={handleSort} />}
              {viewMode === 'pipeline' && <SortableHeader label="Added" sortKey="createdAt" currentSort={sort} onSort={handleSort} />}
            </tr>
          </thead>
          <tbody>
            {sortedInvestors.map(investor => (
              <tr
                key={investor.id}
                onClick={() => onSelect(investor)}
                className={selectedIds.includes(investor.id) ? 'selected-row' : ''}
              >
                <td className="checkbox-col" onClick={(e) => handleSelectOne(investor.id, e)}>
                  <div className={`row-checkbox ${selectedIds.includes(investor.id) ? 'checked' : ''}`}>
                    {selectedIds.includes(investor.id) ? <Icons.CheckSquare /> : <Icons.Square />}
                  </div>
                </td>
                <td><strong>{viewMode === 'targets' ? investor.firm : (investor.name || investor.firm)}</strong></td>
                {viewMode === 'pipeline' && <td>{investor.firm}</td>}
                {viewMode === 'targets' && <td className="truncate">{investor.focus || '-'}</td>}
                {viewMode === 'targets' && <td>{investor.stage || '-'}</td>}
                <td>
                  <span className={`status-badge ${getStatusClass(investor.status)}`}>
                    {investor.status}
                  </span>
                </td>
                {viewMode === 'targets' && <td>{investor.fundSize || '-'}</td>}
                {viewMode === 'pipeline' && <td className="potential-col">{investor.potentialChequeSize ? formatCurrency(investor.potentialChequeSize) : '-'}</td>}
                {viewMode === 'pipeline' && <td>{formatDate(investor.createdAt)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        {sortedInvestors.length === 0 && (
          <div className="empty-state">
            <p>No {viewMode === 'pipeline' ? 'pipeline' : 'target'} investors match your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function FirmList({ firms, onSelect, onAdd }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [sort, setSort] = useState({ key: 'name', direction: 'asc' });

  // Get unique statuses and stages for filters
  const statuses = [...new Set(firms.map(f => f.status).filter(Boolean))];
  const stages = [...new Set(firms.map(f => f.stage).filter(Boolean))];

  const handleSort = (key) => {
    setSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Filter firms
  const filteredFirms = firms.filter(firm => {
    const matchesSearch = !searchTerm ||
      firm.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      firm.focus?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || firm.status === statusFilter;
    const matchesStage = stageFilter === 'all' || firm.stage === stageFilter;
    return matchesSearch && matchesStatus && matchesStage;
  });

  // Sort filtered firms
  const sortedFirms = sortData(filteredFirms, sort.key, sort.direction);

  return (
    <div>
      <div className="page-header">
        <h2>Firms</h2>
        <button className="btn btn-primary" onClick={onAdd}>
          <Icons.Plus /> Add Firm
        </button>
      </div>

      {/* Filters */}
      <div className="list-filters">
        <div className="search-box">
          <Icons.Search />
          <input
            type="text"
            placeholder="Search firms..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button className="clear-search-btn" onClick={() => setSearchTerm('')}>&times;</button>
          )}
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Statuses</option>
          {statuses.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Stages</option>
          {stages.map(stage => (
            <option key={stage} value={stage}>{stage}</option>
          ))}
        </select>
      </div>

      <div className="filter-results-count">
        Showing {filteredFirms.length} of {firms.length} firms
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <SortableHeader label="Firm Name" sortKey="name" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Stage" sortKey="stage" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Focus" sortKey="focus" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Status" sortKey="status" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Potential" sortKey="potentialChequeSize" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Contacts" sortKey="contactCount" currentSort={sort} onSort={handleSort} />
            </tr>
          </thead>
          <tbody>
            {sortedFirms.map(firm => (
              <tr key={firm.id} onClick={() => onSelect(firm)}>
                <td><strong>{firm.name || firm.firm}</strong></td>
                <td>{firm.stage || '-'}</td>
                <td className="truncate">{firm.focus || '-'}</td>
                <td>
                  <span className={`status-badge ${getStatusClass(firm.status)}`}>
                    {firm.status}
                  </span>
                </td>
                <td className="potential-col">{firm.potentialChequeSize ? formatCurrency(firm.potentialChequeSize) : '-'}</td>
                <td>{firm.contactCount || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {sortedFirms.length === 0 && (
          <div className="empty-state">
            <p>No firms match your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ContactList({ contacts, firms, onSelectContact, onSelectFirm, onAdd }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [firmFilter, setFirmFilter] = useState('all');
  const [sort, setSort] = useState({ key: 'name', direction: 'asc' });

  const handleSort = (key) => {
    setSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Get firm name by ID
  const getFirmName = (firmId) => {
    const firm = firms.find(f => f.id === firmId);
    return firm?.name || firm?.firm || 'Unknown';
  };

  // Filter contacts
  const filteredContacts = contacts.filter(contact => {
    const matchesSearch = !searchTerm ||
      contact.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contact.title?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFirm = firmFilter === 'all' || contact.firmId === firmFilter;
    return matchesSearch && matchesFirm;
  });

  // Add firmName to contacts for sorting
  const contactsWithFirmName = filteredContacts.map(c => ({
    ...c,
    firmName: getFirmName(c.firmId)
  }));

  // Sort contacts
  const sortedContacts = sortData(contactsWithFirmName, sort.key, sort.direction);

  return (
    <div>
      <div className="page-header">
        <h2>Contacts</h2>
        <button className="btn btn-primary" onClick={onAdd}>
          <Icons.Plus /> Add Contact
        </button>
      </div>

      {/* Filters */}
      <div className="list-filters">
        <div className="search-box">
          <Icons.Search />
          <input
            type="text"
            placeholder="Search contacts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button className="clear-search-btn" onClick={() => setSearchTerm('')}>&times;</button>
          )}
        </div>
        <select
          value={firmFilter}
          onChange={(e) => setFirmFilter(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Firms</option>
          {firms.map(firm => (
            <option key={firm.id} value={firm.id}>{firm.name || firm.firm}</option>
          ))}
        </select>
      </div>

      <div className="filter-results-count">
        Showing {filteredContacts.length} of {contacts.length} contacts
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <SortableHeader label="Name" sortKey="name" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Title" sortKey="title" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Firm" sortKey="firmName" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Email" sortKey="email" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Phone" sortKey="phone" currentSort={sort} onSort={handleSort} />
              <th>Primary</th>
            </tr>
          </thead>
          <tbody>
            {sortedContacts.map(contact => (
              <tr key={contact.id} onClick={() => onSelectContact ? onSelectContact(contact) : onSelectFirm && onSelectFirm(firms.find(f => f.id === contact.firmId))}>
                <td>
                  <strong>{contact.name}</strong>
                </td>
                <td>{contact.title || '-'}</td>
                <td>
                  <ClickableLink
                    onClick={() => {
                      const firm = firms.find(f => f.id === contact.firmId);
                      if (firm && onSelectFirm) onSelectFirm(firm);
                    }}
                  >
                    {contact.firmName}
                  </ClickableLink>
                </td>
                <td>{contact.email || '-'}</td>
                <td>{contact.phone || '-'}</td>
                <td>
                  {contact.isPrimary && <span className="primary-badge">Primary</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sortedContacts.length === 0 && (
          <div className="empty-state">
            <p>No contacts match your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Field Categories for the profile widget
const FIELD_CATEGORIES = {
  contact: { label: 'Contact Info', icon: 'Mail', fields: ['name', 'email', 'phone', 'linkedin', 'title'] },
  company: { label: 'Company', icon: 'Users', fields: ['firm', 'ownerId'] },
  fund: { label: 'Fund Details', icon: 'Dashboard', fields: ['stage', 'focus', 'fundSize', 'chequeSize', 'potentialChequeSize'] },
  status: { label: 'Status & Dates', icon: 'Calendar', fields: ['status', 'createdAt', 'outreachDate'] },
  notes: { label: 'Notes & Insights', icon: 'Lightbulb', fields: ['notes', 'insights'] }
};

const FIELD_LABELS = {
  name: 'Name',
  email: 'Email',
  phone: 'Phone',
  linkedin: 'LinkedIn',
  title: 'Title',
  firm: 'Firm',
  ownerId: 'Contact Owner',
  stage: 'Stage',
  focus: 'Focus Area',
  fundSize: 'Fund Size',
  chequeSize: 'Cheque Size',
  potentialChequeSize: 'Potential Cheque',
  status: 'Status',
  createdAt: 'Added',
  outreachDate: 'Outreach Date',
  notes: 'Notes',
  insights: 'AI Insights'
};

// Format currency helper
const formatCurrency = (amount, currency = 'USD') => {
  if (!amount || amount === 0) return '-';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

function InvestorDetail({ investor, onBack, onUpdate, onDelete, users, investors = [] }) {
  const [conversations, setConversations] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [activeTab, setActiveTab] = useState('timeline');
  const [showConvoModal, setShowConvoModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showEditInvestorModal, setShowEditInvestorModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [editingConvo, setEditingConvo] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [editingContact, setEditingContact] = useState(null);
  const [localInvestor, setLocalInvestor] = useState(investor);

  // Profile widget state
  const [fieldSearch, setFieldSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [showEmptyFields, setShowEmptyFields] = useState(false);

  const owner = users?.find(u => u.id === localInvestor.ownerId);
  const contacts = localInvestor.contacts || [];

  useEffect(() => {
    setLocalInvestor(investor);
    loadData();
  }, [investor.id]);

  const loadData = async () => {
    const [convos, allTasks, updatedInvestor, timelineData] = await Promise.all([
      api.get(`/conversations?investorId=${investor.id}`),
      api.get(`/tasks?investorId=${investor.id}`),
      api.get(`/investors/${investor.id}`),
      api.get(`/investors/${investor.id}/timeline`)
    ]);
    setConversations(convos);
    setTasks(allTasks);
    setLocalInvestor(updatedInvestor);
    setTimeline(timelineData || []);
  };

  // Inline field save handler
  const handleInlineFieldSave = async (field, value) => {
    // Merge with existing investor data and send full update
    const updateData = { ...localInvestor, [field]: value };
    await api.put(`/investors/${localInvestor.id}`, updateData);
    setLocalInvestor(prev => ({ ...prev, [field]: value }));
    onUpdate();
  };

  const addConversation = async (data) => {
    await api.post('/conversations', { ...data, investorId: localInvestor.id });
    loadData();
    setShowConvoModal(false);
  };

  const updateConversation = async (data) => {
    await api.put(`/conversations/${editingConvo.id}`, data);
    loadData();
    setEditingConvo(null);
  };

  const addTask = async (data) => {
    await api.post('/tasks', { ...data, investorId: localInvestor.id });
    loadData();
    setShowTaskModal(false);
  };

  const updateTask = async (data) => {
    await api.put(`/tasks/${editingTask.id}`, data);
    loadData();
    setEditingTask(null);
  };

  const toggleTask = async (task) => {
    await api.put(`/tasks/${task.id}`, { completed: !task.completed });
    loadData();
  };

  const handleEditInvestor = async (data) => {
    await api.put(`/investors/${localInvestor.id}`, data);
    onUpdate();
    setShowEditInvestorModal(false);
    loadData();
  };

  // Contact handlers
  const addContact = async (data) => {
    await api.post('/contacts', { ...data, firmId: localInvestor.id });
    loadData();
    setShowContactModal(false);
  };

  const updateContact = async (data) => {
    await api.put(`/contacts/${editingContact.id}`, data);
    loadData();
    setEditingContact(null);
  };

  const deleteContact = async (contactId) => {
    if (window.confirm('Are you sure you want to delete this contact?')) {
      await api.delete(`/contacts/${contactId}`);
      loadData();
    }
  };

  const isTarget = ['Target', 'Contacted', 'Bounced', 'Not a Fit'].includes(localInvestor.status);

  // Get raw value for a field (for inline editing)
  const getRawFieldValue = (field) => {
    if (field === 'ownerId') return localInvestor.ownerId || '';
    return localInvestor[field] || '';
  };

  // Get display value for a field
  const getFieldValue = (field) => {
    const value = localInvestor[field];
    if (field === 'ownerId') return owner?.name || '';
    if (field === 'createdAt' || field === 'outreachDate') {
      return value ? formatDate(value) : '';
    }
    if (field === 'potentialChequeSize') {
      return value ? formatCurrency(value) : '';
    }
    if (field === 'linkedin' && value) {
      return value;
    }
    return value || '';
  };

  // Determine field type for inline editing
  const getFieldType = (field) => {
    if (field === 'notes' || field === 'insights') return 'textarea';
    if (field === 'email') return 'email';
    if (field === 'linkedin') return 'url';
    if (field === 'status') return 'select';
    if (field === 'ownerId') return 'select';
    if (field === 'potentialChequeSize') return 'number';
    return 'text';
  };

  // Get options for select fields
  const getFieldOptions = (field) => {
    if (field === 'status') {
      return ['Active', 'In Discussion', 'Follow Up', 'Passed', 'Target', 'Contacted', 'Bounced', 'Not a Fit'];
    }
    if (field === 'ownerId') {
      return users?.map(u => u.id) || [];
    }
    return null;
  };

  // Fields that should not be inline editable
  const nonEditableFields = ['createdAt', 'outreachDate'];

  // Filter fields based on search and category
  const getFilteredFields = () => {
    let fieldsToShow = [];

    if (activeCategory === 'all') {
      Object.values(FIELD_CATEGORIES).forEach(cat => {
        fieldsToShow.push(...cat.fields);
      });
    } else {
      fieldsToShow = FIELD_CATEGORIES[activeCategory]?.fields || [];
    }

    return fieldsToShow.filter(field => {
      const label = FIELD_LABELS[field]?.toLowerCase() || field.toLowerCase();
      const value = String(getFieldValue(field)).toLowerCase();
      const searchLower = fieldSearch.toLowerCase();

      const matchesSearch = !fieldSearch || label.includes(searchLower) || value.includes(searchLower);
      const hasValue = showEmptyFields || getFieldValue(field);

      return matchesSearch && hasValue;
    });
  };

  // Count filled fields per category
  const getCategoryCount = (categoryKey) => {
    if (categoryKey === 'all') {
      let count = 0;
      Object.values(FIELD_CATEGORIES).forEach(cat => {
        cat.fields.forEach(field => {
          if (getFieldValue(field)) count++;
        });
      });
      return count;
    }
    const cat = FIELD_CATEGORIES[categoryKey];
    return cat.fields.filter(field => getFieldValue(field)).length;
  };

  const filteredFields = getFilteredFields();

  return (
    <div>
      <div className="back-btn" onClick={onBack}>
        <Icons.ArrowLeft /> Back to Investors
      </div>

      <div className="investor-header">
        <div className="investor-avatar">
          {(investor.name || investor.firm).split(' ').map(n => n[0]).join('').slice(0, 2)}
        </div>
        <div className="investor-info">
          <div className="investor-name-row">
            <h2>{investor.name || investor.firm}</h2>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowEditInvestorModal(true)}>
              <Icons.Edit /> Edit
            </button>
          </div>
          <div className="firm">{investor.title ? `${investor.title} at ` : ''}{investor.firm}</div>
          <div className="investor-meta">
            {investor.email && <span><Icons.Mail /> {investor.email}</span>}
            {investor.phone && <span><Icons.Phone /> {investor.phone}</span>}
            {investor.linkedin && (
              <a href={investor.linkedin} target="_blank" rel="noopener noreferrer" className="linkedin-link">
                <Icons.LinkedIn /> LinkedIn
              </a>
            )}
            <span className={`status-badge ${getStatusClass(investor.status)}`}>
              {investor.status}
            </span>
          </div>
          {owner && (
            <div className="owner-info">
              <span className="owner-label">Contact Owner:</span> {owner.name}
            </div>
          )}
        </div>
      </div>

      {/* All Fields Widget */}
      <div className="card profile-fields-widget">
        <div className="card-header">
          <h3>All Fields</h3>
          <div className="field-widget-controls">
            <label className="toggle-empty">
              <input
                type="checkbox"
                checked={showEmptyFields}
                onChange={(e) => setShowEmptyFields(e.target.checked)}
              />
              Show empty
            </label>
          </div>
        </div>

        {/* Search and Filter Bar */}
        <div className="field-search-bar">
          <input
            type="text"
            placeholder="Search fields..."
            value={fieldSearch}
            onChange={(e) => setFieldSearch(e.target.value)}
            className="field-search-input"
          />
          {fieldSearch && (
            <button className="clear-search" onClick={() => setFieldSearch('')}>&times;</button>
          )}
        </div>

        {/* Category Pills */}
        <div className="field-category-pills">
          <button
            className={`category-pill ${activeCategory === 'all' ? 'active' : ''}`}
            onClick={() => setActiveCategory('all')}
          >
            All ({getCategoryCount('all')})
          </button>
          {Object.entries(FIELD_CATEGORIES).map(([key, cat]) => (
            <button
              key={key}
              className={`category-pill ${activeCategory === key ? 'active' : ''}`}
              onClick={() => setActiveCategory(key)}
            >
              {cat.label} ({getCategoryCount(key)})
            </button>
          ))}
        </div>

        {/* Fields Grid with Inline Editing */}
        <div className="fields-grid">
          {filteredFields.length === 0 ? (
            <div className="no-fields-message">
              {fieldSearch ? 'No fields match your search' : 'No fields to display'}
            </div>
          ) : (
            filteredFields.map(field => {
              const value = getFieldValue(field);
              const rawValue = getRawFieldValue(field);
              const isLongText = field === 'notes' || field === 'insights';
              const isEditable = !nonEditableFields.includes(field);
              const fieldType = getFieldType(field);
              const options = getFieldOptions(field);

              return (
                <div
                  key={field}
                  className={`field-item ${!value ? 'empty' : ''} ${isLongText ? 'full-width' : ''}`}
                >
                  <div className="field-label">{FIELD_LABELS[field] || field}</div>
                  <div className={`field-value ${isLongText ? 'long-text' : ''}`}>
                    {isEditable ? (
                      field === 'status' ? (
                        <InlineEditField
                          value={rawValue}
                          field={field}
                          label={FIELD_LABELS[field]}
                          onSave={handleInlineFieldSave}
                          type="select"
                          options={['Active', 'In Discussion', 'Follow Up', 'Passed', 'Target', 'Contacted', 'Bounced', 'Not a Fit']}
                        />
                      ) : field === 'ownerId' ? (
                        <select
                          value={rawValue}
                          onChange={(e) => handleInlineFieldSave('ownerId', e.target.value)}
                          className="inline-select"
                        >
                          <option value="">Select owner...</option>
                          {users?.map(u => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                          ))}
                        </select>
                      ) : (
                        <InlineEditField
                          value={rawValue}
                          field={field}
                          label={FIELD_LABELS[field]}
                          onSave={handleInlineFieldSave}
                          type={fieldType}
                        />
                      )
                    ) : (
                      value || <span className="empty-value">Not set</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Contacts Section */}
      {contacts.length > 0 && (
        <div className="card contacts-card">
          <div className="card-header">
            <h3>Contacts at {localInvestor.firm} ({contacts.length})</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setShowContactModal(true)}>
              <Icons.Plus /> Add Contact
            </button>
          </div>
          <div className="contacts-list">
            {contacts.map(contact => (
              <div
                key={contact.id}
                className="contact-card clickable"
                onClick={() => setEditingContact(contact)}
                style={{ cursor: 'pointer' }}
              >
                <div className="contact-avatar">
                  {contact.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div className="contact-info">
                  <div className="contact-name">
                    {contact.name}
                    {contact.isPrimary && <span className="primary-badge">Primary</span>}
                  </div>
                  {contact.title && <div className="contact-title">{contact.title}</div>}
                  <div className="contact-details">
                    {contact.email && <span><Icons.Mail /> {contact.email}</span>}
                    {contact.phone && <span><Icons.Phone /> {contact.phone}</span>}
                    {contact.linkedin && (
                      <a
                        href={contact.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                      >
                        <Icons.LinkedIn />
                      </a>
                    )}
                  </div>
                </div>
                <div className="contact-actions" onClick={e => e.stopPropagation()}>
                  <button className="edit-btn" onClick={() => setEditingContact(contact)}>
                    <Icons.Edit />
                  </button>
                  <button className="delete-btn" onClick={() => deleteContact(contact.id)}>
                    <Icons.Trash />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {contacts.length === 0 && (
        <div className="card">
          <div className="card-header">
            <h3>Contacts</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setShowContactModal(true)}>
              <Icons.Plus /> Add Contact
            </button>
          </div>
          <div className="empty-state">
            <p>No contacts added yet. Add your first contact at this firm.</p>
          </div>
        </div>
      )}

      {/* AI Insights Card (highlighted separately if present) */}
      {localInvestor.insights && (
        <div className="card insights-card">
          <div className="card-header">
            <h3><Icons.Lightbulb /> AI Insights</h3>
          </div>
          <p>{localInvestor.insights}</p>
        </div>
      )}

      <div className="tabs">
        <div
          className={`tab ${activeTab === 'timeline' ? 'active' : ''}`}
          onClick={() => setActiveTab('timeline')}
        >
          <Icons.Activity /> Timeline ({timeline.length})
        </div>
        <div
          className={`tab ${activeTab === 'conversations' ? 'active' : ''}`}
          onClick={() => setActiveTab('conversations')}
        >
          Conversations ({conversations.length})
        </div>
        <div
          className={`tab ${activeTab === 'tasks' ? 'active' : ''}`}
          onClick={() => setActiveTab('tasks')}
        >
          Tasks ({tasks.length})
        </div>
      </div>

      {/* Activity Timeline Tab */}
      {activeTab === 'timeline' && (
        <div className="card">
          <div className="card-header">
            <h3>Activity Timeline</h3>
            <div className="header-actions">
              <button className="btn btn-secondary btn-sm" onClick={() => setShowConvoModal(true)}>
                <Icons.Plus /> Add Conversation
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowTaskModal(true)}>
                <Icons.Plus /> Add Task
              </button>
            </div>
          </div>
          {timeline.length === 0 ? (
            <div className="empty-state">
              <Icons.Activity />
              <p>No activity yet. Add a conversation or task to get started.</p>
            </div>
          ) : (
            <div className="timeline">
              {timeline.map((item, index) => (
                <div key={item.id} className={`timeline-item ${item.type}`}>
                  <div className="timeline-marker">
                    {item.type === 'conversation' ? (
                      item.subType === 'Call' ? <Icons.Phone /> :
                      item.subType === 'Email' ? <Icons.Mail /> :
                      item.subType === 'Meeting' ? <Icons.Calendar /> :
                      <Icons.Activity />
                    ) : (
                      item.completed ? <Icons.Check /> :
                      item.subType === 'overdue' ? <Icons.AlertCircle /> :
                      <Icons.Tasks />
                    )}
                  </div>
                  <div className="timeline-content">
                    <div className="timeline-header">
                      <span className={`timeline-type ${item.type} ${item.subType?.toLowerCase()}`}>
                        {item.type === 'conversation' ? item.subType : 'Task'}
                      </span>
                      <span className="timeline-date">{formatDate(item.date)}</span>
                    </div>
                    {item.type === 'conversation' ? (
                      <>
                        <div className="timeline-notes">{item.notes}</div>
                        {item.contactName && (
                          <div className="timeline-contact">With: {item.contactName}</div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className={`timeline-title ${item.completed ? 'completed' : ''}`}>
                          {item.title}
                        </div>
                        {item.description && (
                          <div className="timeline-notes">{item.description}</div>
                        )}
                        <div className="timeline-meta">
                          <span className={`priority-badge small ${item.priority?.toLowerCase()}`}>
                            {item.priority}
                          </span>
                          {item.completed && <span className="completed-badge">Completed</span>}
                          {!item.completed && item.subType === 'overdue' && (
                            <span className="overdue-badge">Overdue</span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                  {item.type === 'conversation' && (
                    <button
                      className="timeline-edit-btn"
                      onClick={() => {
                        const convo = conversations.find(c => c.id === item.id);
                        if (convo) setEditingConvo(convo);
                      }}
                    >
                      <Icons.Edit />
                    </button>
                  )}
                  {item.type === 'task' && (
                    <button
                      className="timeline-edit-btn"
                      onClick={() => {
                        const task = tasks.find(t => t.id === item.id);
                        if (task) setEditingTask(task);
                      }}
                    >
                      <Icons.Edit />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'conversations' && (
        <div className="card">
          <div className="card-header">
            <h3>Conversation History</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setShowConvoModal(true)}>
              <Icons.Plus /> Add
            </button>
          </div>
          {conversations.length === 0 ? (
            <div className="empty-state">
              <p>No conversations yet. Add one to get started.</p>
            </div>
          ) : (
            conversations.map(convo => (
              <div key={convo.id} className="conversation-card">
                <div className="conversation-header">
                  <span className="conversation-type">{convo.type}</span>
                  <div className="conversation-actions">
                    <span className="conversation-date">{formatDate(convo.date)}</span>
                    <button className="edit-btn" onClick={() => setEditingConvo(convo)}>
                      <Icons.Edit />
                    </button>
                  </div>
                </div>
                <div className="conversation-notes">{convo.notes}</div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'tasks' && (
        <div className="card">
          <div className="card-header">
            <h3>Tasks</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>
              <Icons.Plus /> Add
            </button>
          </div>
          {tasks.length === 0 ? (
            <div className="empty-state">
              <p>No tasks yet. Add one to get started.</p>
            </div>
          ) : (
            tasks.map(task => (
              <div key={task.id} className="task-item">
                <div
                  className={`task-checkbox ${task.completed ? 'checked' : ''}`}
                  onClick={() => toggleTask(task)}
                >
                  {task.completed && <Icons.Check />}
                </div>
                <div className="task-content">
                  <div className={`task-title ${task.completed ? 'completed' : ''}`}>
                    {task.title}
                  </div>
                  <div className="task-meta">
                    <span className={`task-due ${!task.completed && isOverdue(task.dueDate) ? 'overdue' : ''}`}>
                      <Icons.Calendar /> {formatDate(task.dueDate)}
                    </span>
                    <span className={`priority-badge ${task.priority.toLowerCase()}`}>
                      {task.priority}
                    </span>
                  </div>
                </div>
                <button className="edit-btn" onClick={() => setEditingTask(task)}>
                  <Icons.Edit />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {showConvoModal && (
        <ConversationModal
          onClose={() => setShowConvoModal(false)}
          onSave={addConversation}
        />
      )}

      {editingConvo && (
        <ConversationModal
          conversation={editingConvo}
          onClose={() => setEditingConvo(null)}
          onSave={updateConversation}
        />
      )}

      {showTaskModal && (
        <TaskModal
          onClose={() => setShowTaskModal(false)}
          onSave={addTask}
        />
      )}

      {editingTask && (
        <TaskModal
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSave={updateTask}
        />
      )}

      {showEditInvestorModal && (
        <InvestorModal
          investor={investor}
          users={users}
          firms={investors}
          onClose={() => setShowEditInvestorModal(false)}
          onSave={handleEditInvestor}
        />
      )}

      {showContactModal && (
        <ContactModal
          onClose={() => setShowContactModal(false)}
          onSave={addContact}
        />
      )}

      {editingContact && (
        <ContactModal
          contact={editingContact}
          onClose={() => setEditingContact(null)}
          onSave={updateContact}
        />
      )}
    </div>
  );
}

// ==================== ROUNDS COMPONENTS ====================

function RoundsList({ rounds, onSelect, onAdd }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const formatCurrency = (amount, currency = 'USD') => {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const filteredRounds = rounds.filter(round => {
    const matchesSearch = round.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || round.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'Active': return 'active';
      case 'Closing': return 'in-discussion';
      case 'Closed': return 'passed';
      case 'On Hold': return 'bounced';
      default: return 'target';
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h2>Investment Rounds</h2>
        <button className="btn btn-primary" onClick={onAdd}>
          <Icons.Plus /> New Round
        </button>
      </div>

      <div className="card">
        <div className="list-filters">
          <div className="search-box">
            <Icons.Search />
            <input
              type="text"
              placeholder="Search rounds..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="filter-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="Planning">Planning</option>
            <option value="Active">Active</option>
            <option value="Closing">Closing</option>
            <option value="Closed">Closed</option>
            <option value="On Hold">On Hold</option>
          </select>
        </div>

        <div className="filter-results-count">
          {filteredRounds.length} round{filteredRounds.length !== 1 ? 's' : ''}
        </div>

        {filteredRounds.length === 0 ? (
          <div className="empty-state">
            <Icons.Chart />
            <p>No rounds found. Create your first investment round to get started.</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Round Name</th>
                <th>Stage</th>
                <th>Status</th>
                <th>Target</th>
                <th>Committed</th>
                <th>Pipeline</th>
                <th>Progress</th>
                <th>Investors</th>
              </tr>
            </thead>
            <tbody>
              {filteredRounds.map(round => (
                <tr key={round.id} onClick={() => onSelect(round)}>
                  <td><strong>{round.name}</strong></td>
                  <td>{round.stage || '-'}</td>
                  <td>
                    <span className={`status-badge ${getStatusColor(round.status)}`}>
                      {round.status}
                    </span>
                  </td>
                  <td>{formatCurrency(round.targetAmount, round.currency)}</td>
                  <td className="potential-col">{formatCurrency(round.stats?.totalCommitted, round.currency)}</td>
                  <td>{formatCurrency(round.stats?.totalPipeline, round.currency)}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{
                        width: '60px',
                        height: '8px',
                        background: '#e5e7eb',
                        borderRadius: '4px',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          width: `${Math.min(round.stats?.percentageOfTarget || 0, 100)}%`,
                          height: '100%',
                          background: round.stats?.percentageOfTarget >= 100 ? '#10b981' : '#4f8cff',
                          borderRadius: '4px'
                        }} />
                      </div>
                      <span style={{ fontSize: '12px', color: '#6b7280' }}>
                        {round.stats?.percentageOfTarget || 0}%
                      </span>
                    </div>
                  </td>
                  <td>{round.stats?.investorCount || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function RoundDetail({ round, investors, onBack, onUpdate }) {
  const [showAddInvestorModal, setShowAddInvestorModal] = useState(false);
  const [showEditRoundModal, setShowEditRoundModal] = useState(false);
  const [localRound, setLocalRound] = useState(round);

  useEffect(() => {
    setLocalRound(round);
  }, [round]);

  const formatCurrency = (amount, currency = 'USD') => {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getCommitmentStatusColor = (status) => {
    switch (status) {
      case 'Funded': return 'active';
      case 'Signed': return 'active';
      case 'Hard Commit': return 'in-discussion';
      case 'Soft Commit': return 'follow-up';
      case 'Potential': return 'target';
      case 'Declined': return 'passed';
      default: return 'target';
    }
  };

  const handleAddInvestor = async (data) => {
    try {
      await api.post(`/rounds/${localRound.id}/investors`, data);
      onUpdate();
      setShowAddInvestorModal(false);
    } catch (err) {
      console.error('Error adding investor:', err);
      alert(err.message || 'Failed to add investor');
    }
  };

  const handleRemoveInvestor = async (investorId) => {
    if (!confirm('Remove this investor from the round?')) return;
    try {
      await api.delete(`/rounds/${localRound.id}/investors/${investorId}`);
      onUpdate();
    } catch (err) {
      console.error('Error removing investor:', err);
    }
  };

  const handleUpdateRound = async (data) => {
    try {
      await api.put(`/rounds/${localRound.id}`, data);
      onUpdate();
      setShowEditRoundModal(false);
    } catch (err) {
      console.error('Error updating round:', err);
    }
  };

  const handleDeleteRound = async () => {
    if (!confirm('Are you sure you want to delete this round? This cannot be undone.')) return;
    try {
      await api.delete(`/rounds/${localRound.id}`);
      onBack();
    } catch (err) {
      console.error('Error deleting round:', err);
    }
  };

  // Calculate stats
  const totalCommitted = localRound.investors
    ?.filter(i => ['Hard Commit', 'Signed', 'Funded'].includes(i.commitmentStatus))
    .reduce((sum, i) => sum + (i.commitmentAmount || 0), 0) || 0;

  const totalPipeline = localRound.investors
    ?.reduce((sum, i) => sum + (i.commitmentAmount || 0), 0) || 0;

  const progressPercent = localRound.targetAmount > 0
    ? Math.round((totalCommitted / localRound.targetAmount) * 100)
    : 0;

  return (
    <div className="page-content">
      <div className="back-btn" onClick={onBack}>
        <Icons.ArrowLeft /> Back to Rounds
      </div>

      <div className="investor-header">
        <div className="investor-avatar">
          <Icons.Chart />
        </div>
        <div className="investor-info">
          <div className="investor-name-row">
            <h2>{localRound.name}</h2>
            <span className={`status-badge ${localRound.status === 'Active' ? 'active' : 'target'}`}>
              {localRound.status}
            </span>
          </div>
          <div className="investor-meta">
            <span><Icons.DollarSign /> Target: {formatCurrency(localRound.targetAmount, localRound.currency)}</span>
            {localRound.stage && <span>Stage: {localRound.stage}</span>}
            {localRound.startDate && <span><Icons.Calendar /> Started: {formatDate(localRound.startDate)}</span>}
            {localRound.targetCloseDate && <span>Target Close: {formatDate(localRound.targetCloseDate)}</span>}
          </div>
        </div>
        <div className="action-buttons">
          <button className="btn btn-secondary btn-sm" onClick={() => setShowEditRoundModal(true)}>
            <Icons.Edit /> Edit
          </button>
          <button className="btn btn-danger btn-sm" onClick={handleDeleteRound}>
            <Icons.Trash /> Delete
          </button>
        </div>
      </div>

      {/* Progress Card */}
      <div className="card fund-details-card">
        <div className="card-header">
          <h3>Round Progress</h3>
        </div>
        <div className="fund-details-grid">
          <div className="fund-detail">
            <div className="fund-detail-label">Target Amount</div>
            <div className="fund-detail-value">{formatCurrency(localRound.targetAmount, localRound.currency)}</div>
          </div>
          <div className="fund-detail">
            <div className="fund-detail-label">Total Committed</div>
            <div className="fund-detail-value" style={{ color: '#10b981' }}>{formatCurrency(totalCommitted, localRound.currency)}</div>
          </div>
          <div className="fund-detail">
            <div className="fund-detail-label">Total Pipeline</div>
            <div className="fund-detail-value">{formatCurrency(totalPipeline, localRound.currency)}</div>
          </div>
          <div className="fund-detail">
            <div className="fund-detail-label">Progress</div>
            <div className="fund-detail-value" style={{ color: progressPercent >= 100 ? '#10b981' : '#4f8cff' }}>
              {progressPercent}%
            </div>
          </div>
          {localRound.valuation && (
            <div className="fund-detail">
              <div className="fund-detail-label">Valuation</div>
              <div className="fund-detail-value">{formatCurrency(localRound.valuation, localRound.currency)}</div>
            </div>
          )}
          {localRound.minimumAmount && (
            <div className="fund-detail">
              <div className="fund-detail-label">Minimum</div>
              <div className="fund-detail-value">{formatCurrency(localRound.minimumAmount, localRound.currency)}</div>
            </div>
          )}
        </div>
      </div>

      {/* Round Details */}
      {(localRound.notes || localRound.terms) && (
        <div className="card">
          <div className="card-header">
            <h3>Details</h3>
          </div>
          {localRound.notes && (
            <div style={{ marginBottom: '16px' }}>
              <strong>Notes:</strong>
              <p style={{ marginTop: '8px', color: '#4b5563' }}>{localRound.notes}</p>
            </div>
          )}
          {localRound.terms && (
            <div>
              <strong>Terms:</strong>
              <p style={{ marginTop: '8px', color: '#4b5563' }}>{localRound.terms}</p>
            </div>
          )}
        </div>
      )}

      {/* Investors in Round */}
      <div className="card">
        <div className="card-header">
          <h3>Investors ({localRound.investors?.length || 0})</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAddInvestorModal(true)}>
            <Icons.Plus /> Add Investor
          </button>
        </div>

        {!localRound.investors || localRound.investors.length === 0 ? (
          <div className="empty-state">
            <p>No investors added to this round yet.</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Firm</th>
                <th>Commitment Status</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Notes</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {localRound.investors.map(investor => (
                <tr key={investor.id}>
                  <td><strong>{investor.firmName}</strong></td>
                  <td>
                    <span className={`status-badge ${getCommitmentStatusColor(investor.commitmentStatus)}`}>
                      {investor.commitmentStatus}
                    </span>
                  </td>
                  <td className="potential-col">{formatCurrency(investor.commitmentAmount, localRound.currency)}</td>
                  <td>{formatDate(investor.commitmentDate)}</td>
                  <td className="truncate">{investor.notes || '-'}</td>
                  <td>
                    <button
                      className="delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveInvestor(investor.id);
                      }}
                    >
                      <Icons.Trash />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Investor Modal */}
      {showAddInvestorModal && (
        <AddRoundInvestorModal
          investors={investors}
          existingInvestorIds={localRound.investors?.map(i => i.firmId) || []}
          onClose={() => setShowAddInvestorModal(false)}
          onSave={handleAddInvestor}
        />
      )}

      {/* Edit Round Modal */}
      {showEditRoundModal && (
        <RoundModal
          round={localRound}
          investors={investors}
          onClose={() => setShowEditRoundModal(false)}
          onSave={handleUpdateRound}
        />
      )}
    </div>
  );
}

function AddRoundInvestorModal({ investors, existingInvestorIds, onClose, onSave }) {
  const [form, setForm] = useState({
    firmId: '',
    commitmentAmount: '',
    commitmentStatus: 'Potential',
    commitmentDate: '',
    notes: ''
  });

  // Filter out investors already in the round
  const availableInvestors = investors.filter(i => !existingInvestorIds.includes(i.id));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      commitmentAmount: form.commitmentAmount ? parseInt(form.commitmentAmount) : null
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Add Investor to Round</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Firm *</label>
              <select
                value={form.firmId}
                onChange={e => setForm({ ...form, firmId: e.target.value })}
                required
              >
                <option value="">Select a firm...</option>
                {availableInvestors.map(investor => (
                  <option key={investor.id} value={investor.id}>
                    {investor.firm || investor.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Commitment Amount</label>
                <input
                  type="number"
                  value={form.commitmentAmount}
                  onChange={e => setForm({ ...form, commitmentAmount: e.target.value })}
                  placeholder="Enter amount"
                />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select
                  value={form.commitmentStatus}
                  onChange={e => setForm({ ...form, commitmentStatus: e.target.value })}
                >
                  <option value="Potential">Potential</option>
                  <option value="Soft Commit">Soft Commit</option>
                  <option value="Hard Commit">Hard Commit</option>
                  <option value="Signed">Signed</option>
                  <option value="Funded">Funded</option>
                  <option value="Declined">Declined</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Commitment Date</label>
              <input
                type="date"
                value={form.commitmentDate}
                onChange={e => setForm({ ...form, commitmentDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                placeholder="Any additional notes..."
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Add Investor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RoundModal({ round, investors, onClose, onSave }) {
  const [form, setForm] = useState(round || {
    name: '',
    targetAmount: '',
    minimumAmount: '',
    maximumAmount: '',
    currency: 'USD',
    status: 'Planning',
    stage: 'Seed',
    startDate: '',
    targetCloseDate: '',
    leadInvestorId: '',
    notes: '',
    terms: '',
    valuation: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      targetAmount: form.targetAmount ? parseInt(form.targetAmount) : null,
      minimumAmount: form.minimumAmount ? parseInt(form.minimumAmount) : null,
      maximumAmount: form.maximumAmount ? parseInt(form.maximumAmount) : null,
      valuation: form.valuation ? parseInt(form.valuation) : null
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-large" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{round ? 'Edit Round' : 'Create New Round'}</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label>Round Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Seed Round, Series A"
                  required
                />
              </div>
              <div className="form-group">
                <label>Stage</label>
                <select
                  value={form.stage}
                  onChange={e => setForm({ ...form, stage: e.target.value })}
                >
                  <option value="Pre-Seed">Pre-Seed</option>
                  <option value="Seed">Seed</option>
                  <option value="Series A">Series A</option>
                  <option value="Series B">Series B</option>
                  <option value="Series C">Series C</option>
                  <option value="Growth">Growth</option>
                  <option value="Bridge">Bridge</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Status</label>
                <select
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value })}
                >
                  <option value="Planning">Planning</option>
                  <option value="Active">Active</option>
                  <option value="Closing">Closing</option>
                  <option value="Closed">Closed</option>
                  <option value="On Hold">On Hold</option>
                </select>
              </div>
              <div className="form-group">
                <label>Currency</label>
                <select
                  value={form.currency}
                  onChange={e => setForm({ ...form, currency: e.target.value })}
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="CAD">CAD</option>
                </select>
              </div>
            </div>

            <div className="form-section-header">Funding Details</div>

            <div className="form-row">
              <div className="form-group">
                <label>Target Amount</label>
                <input
                  type="number"
                  value={form.targetAmount}
                  onChange={e => setForm({ ...form, targetAmount: e.target.value })}
                  placeholder="Enter target amount"
                />
              </div>
              <div className="form-group">
                <label>Valuation</label>
                <input
                  type="number"
                  value={form.valuation}
                  onChange={e => setForm({ ...form, valuation: e.target.value })}
                  placeholder="Pre-money valuation"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Minimum Amount</label>
                <input
                  type="number"
                  value={form.minimumAmount}
                  onChange={e => setForm({ ...form, minimumAmount: e.target.value })}
                  placeholder="Minimum to close"
                />
              </div>
              <div className="form-group">
                <label>Maximum Amount</label>
                <input
                  type="number"
                  value={form.maximumAmount}
                  onChange={e => setForm({ ...form, maximumAmount: e.target.value })}
                  placeholder="Maximum to accept"
                />
              </div>
            </div>

            <div className="form-section-header">Timeline</div>

            <div className="form-row">
              <div className="form-group">
                <label>Start Date</label>
                <input
                  type="date"
                  value={form.startDate ? form.startDate.split('T')[0] : ''}
                  onChange={e => setForm({ ...form, startDate: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Target Close Date</label>
                <input
                  type="date"
                  value={form.targetCloseDate ? form.targetCloseDate.split('T')[0] : ''}
                  onChange={e => setForm({ ...form, targetCloseDate: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Lead Investor</label>
              <select
                value={form.leadInvestorId || ''}
                onChange={e => setForm({ ...form, leadInvestorId: e.target.value })}
              >
                <option value="">Select lead investor...</option>
                {investors?.map(investor => (
                  <option key={investor.id} value={investor.id}>
                    {investor.firm || investor.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Terms</label>
              <textarea
                value={form.terms || ''}
                onChange={e => setForm({ ...form, terms: e.target.value })}
                placeholder="Key terms and conditions..."
              />
            </div>

            <div className="form-group">
              <label>Notes</label>
              <textarea
                value={form.notes || ''}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                placeholder="Additional notes..."
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {round ? 'Save Changes' : 'Create Round'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================== END ROUNDS COMPONENTS ====================

function TaskList({ tasks, investors, onToggle, onAdd, onSelectFirm }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('pending'); // 'all', 'pending', 'completed'
  const [sort, setSort] = useState({ key: 'dueDate', direction: 'asc' });

  const handleSort = (key) => {
    setSort(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Get firm name for a task
  const getFirmForTask = (task) => {
    return investors.find(i => i.id === task.investorId || i.id === task.firmId);
  };

  // Add firm info to tasks for filtering/sorting
  const tasksWithFirm = tasks.map(task => {
    const firm = getFirmForTask(task);
    return {
      ...task,
      firmName: firm?.firm || firm?.name || 'No Firm',
      firmObj: firm
    };
  });

  // Filter tasks
  const filteredTasks = tasksWithFirm.filter(task => {
    const matchesSearch = !searchTerm ||
      task.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.firmName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'pending' && !task.completed) ||
      (statusFilter === 'completed' && task.completed);
    return matchesSearch && matchesPriority && matchesStatus;
  });

  // Sort tasks
  const sortedTasks = sortData(filteredTasks, sort.key, sort.direction);

  const priorityOptions = [
    { value: 'High', label: 'High' },
    { value: 'Medium', label: 'Medium' },
    { value: 'Low', label: 'Low' }
  ];

  const statusOptions = [
    { value: 'pending', label: 'Pending' },
    { value: 'completed', label: 'Completed' }
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Tasks</h2>
        <button className="btn btn-primary" onClick={onAdd}>
          <Icons.Plus /> Add Task
        </button>
      </div>

      <ListFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        filters={[
          { key: 'priority', label: 'All Priorities', options: priorityOptions },
          { key: 'status', label: 'All Tasks', options: statusOptions }
        ]}
        filterValues={{ priority: priorityFilter, status: statusFilter }}
        onFilterChange={(key, value) => {
          if (key === 'priority') setPriorityFilter(value);
          if (key === 'status') setStatusFilter(value);
        }}
        resultCount={filteredTasks.length}
        totalCount={tasks.length}
      />

      <div className="card">
        <table className="table tasks-table">
          <thead>
            <tr>
              <th className="checkbox-col"></th>
              <SortableHeader label="Task" sortKey="title" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Firm" sortKey="firmName" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Due Date" sortKey="dueDate" currentSort={sort} onSort={handleSort} />
              <SortableHeader label="Priority" sortKey="priority" currentSort={sort} onSort={handleSort} />
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {sortedTasks.map(task => (
              <tr key={task.id} className={task.completed ? 'completed-row' : ''}>
                <td className="checkbox-col">
                  <div
                    className={`table-checkbox ${task.completed ? 'checked' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggle && onToggle(task);
                    }}
                  >
                    {task.completed && <Icons.Check />}
                  </div>
                </td>
                <td>
                  <span className={task.completed ? 'completed-text' : ''}>
                    {task.title}
                  </span>
                </td>
                <td>
                  {task.firmObj ? (
                    <ClickableLink onClick={() => onSelectFirm && onSelectFirm(task.firmObj)}>
                      {task.firmName}
                    </ClickableLink>
                  ) : (
                    <span className="text-muted">-</span>
                  )}
                </td>
                <td>
                  <span className={`${!task.completed && isOverdue(task.dueDate) ? 'overdue-text' : ''}`}>
                    {formatDate(task.dueDate)}
                  </span>
                </td>
                <td>
                  <span className={`priority-badge ${task.priority?.toLowerCase()}`}>
                    {task.priority}
                  </span>
                </td>
                <td>
                  <span className={`status-indicator ${task.completed ? 'completed' : 'pending'}`}>
                    {task.completed ? 'Done' : 'Pending'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sortedTasks.length === 0 && (
          <div className="empty-state">
            <p>No tasks match your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function TaskItem({ task, investors, onToggle, onSelectFirm, showFirm = true }) {
  const investor = investors.find(i => i.id === task.investorId || i.id === task.firmId);

  return (
    <div className="task-item">
      <div
        className={`task-checkbox ${task.completed ? 'checked' : ''}`}
        onClick={() => onToggle && onToggle(task)}
      >
        {task.completed && <Icons.Check />}
      </div>
      <div className="task-content">
        <div className={`task-title ${task.completed ? 'completed' : ''}`}>
          {task.title}
        </div>
        <div className="task-meta">
          {showFirm && investor && (
            <ClickableLink
              className="task-firm"
              onClick={() => onSelectFirm && onSelectFirm(investor)}
            >
              {investor.name ? `${investor.name} (${investor.firm})` : investor.firm}
            </ClickableLink>
          )}
          <span className={`task-due ${!task.completed && isOverdue(task.dueDate) ? 'overdue' : ''}`}>
            <Icons.Calendar /> {formatDate(task.dueDate)}
          </span>
          <span className={`priority-badge ${task.priority?.toLowerCase()}`}>
            {task.priority}
          </span>
        </div>
      </div>
    </div>
  );
}

// Modals
function InvestorModal({ onClose, onSave, investor, users, firms = [] }) {
  const [form, setForm] = useState(investor || {
    name: '',
    firm: '',
    firmId: '',
    title: '',
    email: '',
    phone: '',
    linkedin: '',
    status: 'Target',
    ownerId: users?.[0]?.id || '',
    notes: '',
    insights: '',
    stage: '',
    focus: '',
    fundSize: '',
    chequeSize: '',
    potentialChequeSize: ''
  });

  const isTargetStatus = ['Target', 'Contacted', 'Bounced', 'Not a Fit'].includes(form.status);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-large" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{investor ? 'Edit Investor' : 'Add New Investor'}</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Contact name (optional for targets)"
                />
              </div>
              <div className="form-group">
                <label>Firm *</label>
                <select
                  value={form.firmId || form.firm || ''}
                  onChange={e => {
                    const selectedFirm = firms.find(f => f.id === e.target.value);
                    setForm({
                      ...form,
                      firmId: e.target.value,
                      firm: selectedFirm?.name || e.target.value
                    });
                  }}
                  required
                >
                  <option value="">Select a firm...</option>
                  {firms.map(firm => (
                    <option key={firm.id} value={firm.id}>{firm.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value })}
                >
                  <optgroup label="Pipeline">
                    <option>Active</option>
                    <option>In Discussion</option>
                    <option>Follow Up</option>
                    <option>Passed</option>
                  </optgroup>
                  <optgroup label="Targets">
                    <option>Greenfield</option>
                    <option>Target</option>
                    <option>Contacted</option>
                    <option>Bounced</option>
                    <option>Not a Fit</option>
                  </optgroup>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>LinkedIn URL</label>
                <input
                  type="url"
                  value={form.linkedin || ''}
                  onChange={e => setForm({ ...form, linkedin: e.target.value })}
                  placeholder="https://linkedin.com/in/..."
                />
              </div>
              {users && (
                <div className="form-group">
                  <label>Contact Owner</label>
                  <select
                    value={form.ownerId || ''}
                    onChange={e => setForm({ ...form, ownerId: e.target.value })}
                  >
                    <option value="">Select owner...</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>{user.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Fund Details Section */}
            <div className="form-section-header">Fund Details</div>
            <div className="form-row">
              <div className="form-group">
                <label>Stage</label>
                <input
                  type="text"
                  value={form.stage || ''}
                  onChange={e => setForm({ ...form, stage: e.target.value })}
                  placeholder="e.g., Seed, Series A, Growth"
                />
              </div>
              <div className="form-group">
                <label>Focus Area</label>
                <input
                  type="text"
                  value={form.focus || ''}
                  onChange={e => setForm({ ...form, focus: e.target.value })}
                  placeholder="e.g., SaaS, Fintech, Healthcare"
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Fund Size</label>
                <input
                  type="text"
                  value={form.fundSize || ''}
                  onChange={e => setForm({ ...form, fundSize: e.target.value })}
                  placeholder="e.g., $100M"
                />
              </div>
              <div className="form-group">
                <label>Cheque Size</label>
                <input
                  type="text"
                  value={form.chequeSize || ''}
                  onChange={e => setForm({ ...form, chequeSize: e.target.value })}
                  placeholder="e.g., $500K - $2M"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Potential Cheque Size (USD)</label>
              <input
                type="number"
                value={form.potentialChequeSize || ''}
                onChange={e => setForm({ ...form, potentialChequeSize: parseInt(e.target.value) || 0 })}
                placeholder="e.g., 500000"
                min="0"
                step="10000"
              />
              <span className="form-hint">Your estimated investment amount from this investor</span>
            </div>

            <div className="form-group">
              <label>Notes</label>
              <textarea
                value={form.notes || ''}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                placeholder="Add any relevant notes about this investor..."
              />
            </div>
            <div className="form-group">
              <label>AI Insights</label>
              <textarea
                value={form.insights || ''}
                onChange={e => setForm({ ...form, insights: e.target.value })}
                placeholder="AI-generated recommendations will appear here..."
                className="insights-textarea"
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {investor ? 'Save Changes' : 'Add Investor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ConversationModal({ onClose, onSave, conversation }) {
  const [form, setForm] = useState(conversation || {
    type: 'Call',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{conversation ? 'Edit Conversation' : 'Log Conversation'}</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label>Type</label>
                <select
                  value={form.type}
                  onChange={e => setForm({ ...form, type: e.target.value })}
                >
                  <option>Call</option>
                  <option>Email</option>
                  <option>Meeting</option>
                  <option>Video Call</option>
                </select>
              </div>
              <div className="form-group">
                <label>Date</label>
                <input
                  type="date"
                  value={form.date ? form.date.split('T')[0] : ''}
                  onChange={e => setForm({ ...form, date: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label>Notes *</label>
              <textarea
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                placeholder="What was discussed? Key takeaways?"
                required
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {conversation ? 'Save Changes' : 'Save Conversation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ContactModal({ onClose, onSave, contact, firms }) {
  const [form, setForm] = useState(contact || {
    name: '',
    title: '',
    email: '',
    phone: '',
    linkedin: '',
    isPrimary: false,
    firmId: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{contact ? 'Edit Contact' : 'Add Contact'}</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {firms && firms.length > 0 && !contact && (
              <div className="form-group">
                <label>Firm *</label>
                <select
                  value={form.firmId}
                  onChange={e => setForm({ ...form, firmId: e.target.value })}
                  required
                >
                  <option value="">Select a firm...</option>
                  {firms.map(firm => (
                    <option key={firm.id} value={firm.id}>{firm.name || firm.firm}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="form-row">
              <div className="form-group">
                <label>Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Contact name"
                  required
                />
              </div>
              <div className="form-group">
                <label>Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Partner, Associate"
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="contact@firm.com"
                />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
            </div>
            <div className="form-group">
              <label>LinkedIn URL</label>
              <input
                type="url"
                value={form.linkedin || ''}
                onChange={e => setForm({ ...form, linkedin: e.target.value })}
                placeholder="https://linkedin.com/in/..."
              />
            </div>
            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={form.isPrimary || false}
                  onChange={e => setForm({ ...form, isPrimary: e.target.checked })}
                />
                Primary contact
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {contact ? 'Save Changes' : 'Add Contact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TaskModal({ onClose, onSave, investors, task }) {
  const [form, setForm] = useState(task || {
    title: '',
    description: '',
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    priority: 'Medium',
    investorId: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{task ? 'Edit Task' : 'Create Task'}</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="What needs to be done?"
                required
              />
            </div>
            <div className="form-group">
              <label>Related Firm / Investor *</label>
              <select
                value={form.investorId}
                onChange={e => setForm({ ...form, investorId: e.target.value })}
                required
              >
                <option value="">Select a firm...</option>
                {investors?.map(inv => (
                  <option key={inv.id} value={inv.id}>
                    {inv.firm || inv.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Due Date</label>
                <input
                  type="date"
                  value={form.dueDate ? form.dueDate.split('T')[0] : ''}
                  onChange={e => setForm({ ...form, dueDate: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select
                  value={form.priority}
                  onChange={e => setForm({ ...form, priority: e.target.value })}
                >
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={form.description || ''}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Add more details..."
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {task ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Reminder Modal
function ReminderModal({ onClose, onSave, investors, reminder }) {
  const [form, setForm] = useState(reminder || {
    title: '',
    description: '',
    remindAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    firmId: '',
    type: 'manual'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{reminder ? 'Edit Reminder' : 'Create Reminder'}</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="Reminder title..."
                required
              />
            </div>
            <div className="form-group">
              <label>Remind At *</label>
              <input
                type="datetime-local"
                value={form.remindAt ? form.remindAt.slice(0, 16) : ''}
                onChange={e => setForm({ ...form, remindAt: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Related Firm (Optional)</label>
              <select
                value={form.firmId || ''}
                onChange={e => setForm({ ...form, firmId: e.target.value })}
              >
                <option value="">No related firm</option>
                {investors?.map(inv => (
                  <option key={inv.id} value={inv.id}>
                    {inv.firm || inv.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={form.description || ''}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Add more details..."
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {reminder ? 'Save Changes' : 'Create Reminder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Reminders Panel (Sidebar overlay)
function RemindersPanel({ reminders, activeReminders, onClose, onDismiss, onSnooze, onDelete, onSelectInvestor, investors, onAddReminder }) {
  const [snoozeId, setSnoozeId] = useState(null);
  const [snoozeTime, setSnoozeTime] = useState('1h');

  const handleSnooze = (reminderId) => {
    let newTime = new Date();
    switch (snoozeTime) {
      case '1h':
        newTime.setHours(newTime.getHours() + 1);
        break;
      case '3h':
        newTime.setHours(newTime.getHours() + 3);
        break;
      case '1d':
        newTime.setDate(newTime.getDate() + 1);
        break;
      case '1w':
        newTime.setDate(newTime.getDate() + 7);
        break;
      default:
        newTime.setHours(newTime.getHours() + 1);
    }
    onSnooze(reminderId, newTime.toISOString());
    setSnoozeId(null);
  };

  const formatReminderTime = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = date - now;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMs < 0) {
      const absMins = Math.abs(diffMins);
      const absHours = Math.abs(diffHours);
      const absDays = Math.abs(diffDays);
      if (absDays > 0) return `${absDays}d ago`;
      if (absHours > 0) return `${absHours}h ago`;
      return `${absMins}m ago`;
    } else {
      if (diffDays > 0) return `in ${diffDays}d`;
      if (diffHours > 0) return `in ${diffHours}h`;
      if (diffMins > 0) return `in ${diffMins}m`;
      return 'now';
    }
  };

  const isPast = (dateStr) => new Date(dateStr) < new Date();

  return (
    <div className="reminders-panel-overlay" onClick={onClose}>
      <div className="reminders-panel" onClick={e => e.stopPropagation()}>
        <div className="reminders-panel-header">
          <h3><Icons.Bell /> Reminders</h3>
          <div className="panel-actions">
            <button className="btn btn-primary btn-sm" onClick={onAddReminder}>
              <Icons.Plus /> New
            </button>
            <button className="panel-close" onClick={onClose}>&times;</button>
          </div>
        </div>

        {activeReminders.length > 0 && (
          <div className="reminders-section">
            <h4 className="section-title urgent">
              <Icons.AlertCircle /> Due Now
            </h4>
            {activeReminders.map(reminder => (
              <div key={reminder.id} className={`reminder-card active ${isPast(reminder.remindAt) ? 'overdue' : ''}`}>
                <div className="reminder-content">
                  <div className="reminder-title">{reminder.title}</div>
                  {reminder.firmName && (
                    <div
                      className="reminder-firm"
                      onClick={() => {
                        const inv = investors.find(i => i.id === reminder.firmId);
                        if (inv) {
                          onSelectInvestor(inv);
                          onClose();
                        }
                      }}
                    >
                      <Icons.Building /> {reminder.firmName}
                    </div>
                  )}
                  {reminder.description && (
                    <div className="reminder-description">{reminder.description}</div>
                  )}
                  <div className="reminder-time">
                    <Icons.Clock /> {formatReminderTime(reminder.remindAt)}
                  </div>
                </div>
                <div className="reminder-actions">
                  {snoozeId === reminder.id ? (
                    <div className="snooze-options">
                      <select value={snoozeTime} onChange={e => setSnoozeTime(e.target.value)}>
                        <option value="1h">1 hour</option>
                        <option value="3h">3 hours</option>
                        <option value="1d">1 day</option>
                        <option value="1w">1 week</option>
                      </select>
                      <button className="btn btn-sm" onClick={() => handleSnooze(reminder.id)}>
                        <Icons.Clock />
                      </button>
                      <button className="btn btn-sm" onClick={() => setSnoozeId(null)}>
                        <Icons.X />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button className="btn btn-sm" title="Snooze" onClick={() => setSnoozeId(reminder.id)}>
                        <Icons.Clock />
                      </button>
                      <button className="btn btn-sm btn-success" title="Dismiss" onClick={() => onDismiss(reminder.id)}>
                        <Icons.Check />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="reminders-section">
          <h4 className="section-title">
            <Icons.Calendar /> Upcoming
          </h4>
          {reminders.filter(r => !activeReminders.find(ar => ar.id === r.id)).length === 0 ? (
            <div className="empty-reminders">
              <p>No upcoming reminders</p>
            </div>
          ) : (
            reminders
              .filter(r => !activeReminders.find(ar => ar.id === r.id))
              .map(reminder => (
                <div key={reminder.id} className="reminder-card">
                  <div className="reminder-content">
                    <div className="reminder-title">{reminder.title}</div>
                    {reminder.firmName && (
                      <div
                        className="reminder-firm clickable"
                        onClick={() => {
                          const inv = investors.find(i => i.id === reminder.firmId);
                          if (inv) {
                            onSelectInvestor(inv);
                            onClose();
                          }
                        }}
                      >
                        <Icons.Building /> {reminder.firmName}
                      </div>
                    )}
                    <div className="reminder-time">
                      <Icons.Clock /> {formatReminderTime(reminder.remindAt)}
                    </div>
                  </div>
                  <div className="reminder-actions">
                    <button className="btn btn-sm btn-danger" title="Delete" onClick={() => onDelete(reminder.id)}>
                      <Icons.Trash />
                    </button>
                  </div>
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  );
}

// Main App
export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentView, setCurrentView] = useState('dashboard');
  const [selectedInvestor, setSelectedInvestor] = useState(null);
  const [investors, setInvestors] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [firms, setFirms] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({
    totalInvestors: 0,
    activeConversations: 0,
    pendingTasks: 0,
    recentConversations: 0
  });
  const [showInvestorModal, setShowInvestorModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [rounds, setRounds] = useState([]);
  const [selectedRound, setSelectedRound] = useState(null);
  const [showRoundModal, setShowRoundModal] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [activeReminders, setActiveReminders] = useState([]);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [showRemindersPanel, setShowRemindersPanel] = useState(false);

  // Check for existing session on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = getToken();
      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.ok) {
          const userData = await res.json();
          setUser(userData);
        } else {
          removeToken();
        }
      } catch (err) {
        removeToken();
      }
      setAuthLoading(false);
    };

    checkAuth();
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const handleLogout = async () => {
    try {
      const refreshToken = getRefreshToken();
      await fetch(`${API_BASE}/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({ refreshToken })
      });
    } catch (err) {
      console.error('Logout error:', err);
    }
    removeToken();
    setUser(null);
  };

  const loadData = async () => {
    try {
      const [investorData, taskData, statsData, usersData, contactsData, firmsData, conversationsData, roundsData, analyticsData, remindersData, activeRemindersData] = await Promise.all([
        api.get('/investors'),
        api.get('/tasks'),
        api.get('/stats'),
        api.get('/users-list'),
        api.get('/contacts'),
        api.get('/firms'),
        api.get('/conversations'),
        api.get('/rounds'),
        api.get('/dashboard/analytics'),
        api.get('/reminders'),
        api.get('/reminders/active')
      ]);
      setInvestors(investorData || []);
      setTasks(taskData || []);
      setStats(statsData || {});
      setUsers(usersData || []);
      setContacts(contactsData || []);
      setFirms(firmsData || []);
      setConversations(conversationsData || []);
      setRounds(roundsData || []);
      setAnalytics(analyticsData || null);
      setReminders(remindersData || []);
      setActiveReminders(activeRemindersData || []);
    } catch (err) {
      console.error('Error loading data:', err);
    }
  };

  const handleSelectInvestor = (investor) => {
    setSelectedInvestor(investor);
    setCurrentView('investor-detail');
  };

  const handleSelectRound = async (round) => {
    try {
      const roundData = await api.get(`/rounds/${round.id}`);
      setSelectedRound(roundData);
      setCurrentView('round-detail');
    } catch (err) {
      console.error('Error loading round:', err);
    }
  };

  const handleAddRound = async (data) => {
    await api.post('/rounds', data);
    loadData();
    setShowRoundModal(false);
  };

  const handleUpdateRound = async () => {
    await loadData();
    if (selectedRound) {
      const updated = await api.get(`/rounds/${selectedRound.id}`);
      setSelectedRound(updated);
    }
  };

  const handleAddInvestor = async (data) => {
    await api.post('/investors', data);
    loadData();
    setShowInvestorModal(false);
  };

  const handleToggleTask = async (task) => {
    await api.put(`/tasks/${task.id}`, { completed: !task.completed });
    loadData();
  };

  const handleAddTask = async (data) => {
    await api.post('/tasks', data);
    loadData();
    setShowTaskModal(false);
  };

  // Bulk action handler for investors
  const handleBulkAction = async (action, data) => {
    try {
      switch (action) {
        case 'status':
          await api.post('/investors/bulk/status', {
            investorIds: data.investorIds,
            status: data.status
          });
          break;
        case 'owner':
          await api.post('/investors/bulk/owner', {
            investorIds: data.investorIds,
            ownerId: data.ownerId
          });
          break;
        case 'round':
          await api.post('/investors/bulk/round', {
            investorIds: data.investorIds,
            roundId: data.roundId,
            commitmentStatus: 'Potential'
          });
          break;
        case 'delete':
          await api.post('/investors/bulk/delete', {
            investorIds: data.investorIds
          });
          break;
        default:
          console.error('Unknown bulk action:', action);
          return;
      }
      await loadData();
    } catch (err) {
      console.error('Bulk action error:', err);
    }
  };

  const handleUpdateInvestor = async () => {
    await loadData();
    // Refresh the selected investor with updated data
    const updated = (await api.get('/investors')).find(i => i.id === selectedInvestor.id);
    if (updated) setSelectedInvestor(updated);
  };

  const handleAddContact = async (data) => {
    await api.post('/contacts', data);
    loadData();
    setShowContactModal(false);
  };

  // Reminder handlers
  const handleAddReminder = async (data) => {
    await api.post('/reminders', data);
    loadData();
    setShowReminderModal(false);
  };

  const handleDismissReminder = async (reminderId) => {
    await api.post(`/reminders/${reminderId}/dismiss`);
    loadData();
  };

  const handleSnoozeReminder = async (reminderId, newTime) => {
    await api.post(`/reminders/${reminderId}/snooze`, { remindAt: newTime });
    loadData();
  };

  const handleDeleteReminder = async (reminderId) => {
    await api.delete(`/reminders/${reminderId}`);
    loadData();
  };

  const renderContent = () => {
    if (currentView === 'investor-detail' && selectedInvestor) {
      return (
        <InvestorDetail
          investor={selectedInvestor}
          users={users}
          investors={investors}
          onBack={() => {
            setSelectedInvestor(null);
            setCurrentView('investors');
          }}
          onUpdate={handleUpdateInvestor}
        />
      );
    }

    switch (currentView) {
      case 'dashboard':
        return (
          <Dashboard
            stats={stats}
            investors={investors}
            tasks={tasks}
            conversations={conversations}
            onSelectInvestor={handleSelectInvestor}
            onToggleTask={handleToggleTask}
            analytics={analytics}
          />
        );
      case 'investors':
        return (
          <InvestorList
            investors={investors}
            onSelect={handleSelectInvestor}
            onAdd={() => setShowInvestorModal(true)}
            rounds={rounds}
            users={users}
            onBulkAction={handleBulkAction}
          />
        );
      case 'firms':
        return (
          <FirmList
            firms={firms}
            onSelect={handleSelectInvestor}
            onAdd={() => setShowInvestorModal(true)}
          />
        );
      case 'contacts':
        return (
          <ContactList
            contacts={contacts}
            firms={firms}
            onSelectContact={null}
            onSelectFirm={handleSelectInvestor}
            onAdd={() => setShowContactModal(true)}
          />
        );
      case 'tasks':
        return (
          <TaskList
            tasks={tasks}
            investors={investors}
            onToggle={handleToggleTask}
            onSelectFirm={handleSelectInvestor}
            onAdd={() => setShowTaskModal(true)}
          />
        );
      case 'rounds':
        return (
          <RoundsList
            rounds={rounds}
            onSelect={handleSelectRound}
            onAdd={() => setShowRoundModal(true)}
          />
        );
      case 'round-detail':
        if (!selectedRound) return null;
        return (
          <RoundDetail
            round={selectedRound}
            investors={investors}
            onBack={() => {
              setSelectedRound(null);
              setCurrentView('rounds');
            }}
            onUpdate={handleUpdateRound}
          />
        );
      case 'reports':
        return (
          <ReportingDashboard
            onSelectInvestor={(inv) => {
              const fullInvestor = investors.find(i => i.id === inv.id);
              if (fullInvestor) handleSelectInvestor(fullInvestor);
            }}
          />
        );
      case 'user-management':
        if (user?.role !== 'admin') {
          return <div className="page-content"><p>Access denied. Admin privileges required.</p></div>;
        }
        return <UserManagement currentUser={user} />;
      case 'settings':
        return <ProfileSettings user={user} onUserUpdate={setUser} />;
      default:
        return null;
    }
  };

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  // Check for password reset token in URL
  const urlParams = new URLSearchParams(window.location.search);
  const resetToken = urlParams.get('token');
  const isResetPage = window.location.pathname === '/reset-password' || resetToken;

  // Show password reset page if token present
  if (isResetPage && resetToken && !user) {
    return (
      <ResetPasswordPage
        token={resetToken}
        onComplete={() => {
          // Clear the URL and go back to login
          window.history.replaceState({}, document.title, '/');
          window.location.reload();
        }}
      />
    );
  }

  // Show login if not authenticated
  if (!user) {
    return <LoginPage onLogin={setUser} />;
  }

  return (
    <div className="app">
      <Sidebar
        currentView={currentView}
        setCurrentView={setCurrentView}
        user={user}
        onLogout={handleLogout}
      />
      <main className="main-content">
        <div className="main-header">
          <GlobalSearch
            investors={investors}
            contacts={contacts}
            firms={firms}
            tasks={tasks}
            onSelectInvestor={handleSelectInvestor}
            onSelectContact={(contact) => {
              const firm = firms.find(f => f.id === contact.firmId);
              if (firm) handleSelectInvestor(firm);
            }}
            onNavigate={setCurrentView}
          />
          <button
            className={`notification-bell ${activeReminders.length > 0 ? 'has-notifications' : ''}`}
            onClick={() => setShowRemindersPanel(true)}
            title={`${activeReminders.length} active reminders`}
          >
            <Icons.Bell />
            {activeReminders.length > 0 && (
              <span className="notification-badge">{activeReminders.length}</span>
            )}
          </button>
        </div>
        {renderContent()}
      </main>

      {showInvestorModal && (
        <InvestorModal
          users={users}
          firms={investors}
          onClose={() => setShowInvestorModal(false)}
          onSave={handleAddInvestor}
        />
      )}

      {showTaskModal && (
        <TaskModal
          onClose={() => setShowTaskModal(false)}
          onSave={handleAddTask}
          investors={investors}
        />
      )}

      {showContactModal && (
        <ContactModal
          firms={firms}
          onClose={() => setShowContactModal(false)}
          onSave={handleAddContact}
        />
      )}

      {showRoundModal && (
        <RoundModal
          investors={investors}
          onClose={() => setShowRoundModal(false)}
          onSave={handleAddRound}
        />
      )}

      {showReminderModal && (
        <ReminderModal
          investors={investors}
          onClose={() => setShowReminderModal(false)}
          onSave={handleAddReminder}
        />
      )}

      {showRemindersPanel && (
        <RemindersPanel
          reminders={reminders}
          activeReminders={activeReminders}
          investors={investors}
          onClose={() => setShowRemindersPanel(false)}
          onDismiss={handleDismissReminder}
          onSnooze={handleSnoozeReminder}
          onDelete={handleDeleteReminder}
          onSelectInvestor={handleSelectInvestor}
          onAddReminder={() => {
            setShowRemindersPanel(false);
            setShowReminderModal(true);
          }}
        />
      )}
    </div>
  );
}
