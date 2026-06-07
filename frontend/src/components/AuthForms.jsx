import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, User } from 'lucide-react';

export default function AuthForms() {
  const [isLogin, setIsLogin] = useState(true);
  const { login, register } = useAuth();
  
  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        const res = await register({ name, email, password, role });
        if (res.success) {
          setIsLogin(true); // Switch to login screen on success
          // Reset form fields
          setName('');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card glass-panel">
        <div className="auth-header">
          <h2 className="gradient-text">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p>
            {isLogin 
              ? 'Sign in to access your dashboard and products' 
              : 'Join us and start shopping or managing products'}
          </p>
        </div>

        {/* Toggle Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          <button 
            type="button" 
            className={`btn btn-secondary ${isLogin ? 'btn-primary' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setIsLogin(true)}
          >
            Log In
          </button>
          <button 
            type="button" 
            className={`btn btn-secondary ${!isLogin ? 'btn-primary' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setIsLogin(false)}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* Name Field (Register only) */}
          {!isLogin && (
            <div className="form-group">
              <label>Full Name</label>
              <div style={{ position: 'relative' }}>
                <User size={18} style={{ position: 'absolute', left: '16px', top: '14px', color: '#64748b' }} />
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  className="form-input"
                  style={{ paddingLeft: '48px' }}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          {/* Email Field */}
          <div className="form-group">
            <label>Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: '16px', top: '14px', color: '#64748b' }} />
              <input
                type="email"
                placeholder="you@example.com"
                className="form-input"
                style={{ paddingLeft: '48px' }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="form-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '16px', top: '14px', color: '#64748b' }} />
              <input
                type="password"
                placeholder="••••••••"
                className="form-input"
                style={{ paddingLeft: '48px' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Role selector (Register only) */}
          {!isLogin && (
            <>
              <div className="form-group">
                <label>Select Role</label>
                <div className="role-selector">
                  <div 
                    className={`role-option ${role === 'user' ? 'active' : ''}`}
                    onClick={() => setRole('user')}
                  >
                    User / Customer
                  </div>
                  <div 
                    className={`role-option ${role === 'admin' ? 'active' : ''}`}
                    onClick={() => setRole('admin')}
                  >
                    Admin / Merchant
                  </div>
                </div>
              </div>


            </>
          )}

          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '16px', height: '48px' }}
            disabled={submitting}
          >
            {submitting ? 'Please wait...' : (isLogin ? 'Log In' : 'Sign Up')}
          </button>
        </form>
      </div>
    </div>
  );
}
