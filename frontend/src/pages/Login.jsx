import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  
  const navigate = useNavigate();

  // Redirect to dashboard if user is already logged in
  useEffect(() => {
    if (localStorage.getItem('token')) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  const showAlert = (message, type = 'error') => {
    setAlert({ message, type });
    const timer = setTimeout(() => setAlert(null), 5000);
    return () => clearTimeout(timer);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      return showAlert('Please enter both email and password');
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.message || 'Authentication failed');
      }

      // Store credentials locally
      localStorage.setItem('token', data.token);
      localStorage.setItem('userEmail', data.user.email);
      
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showAlert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider) => {
    setLoading(true);
    try {
      const simulatedEmail = `oauth_${provider}_${Math.floor(Math.random() * 1000)}@example.com`;
      const res = await fetch('/api/auth/oauth-mock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          email: simulatedEmail,
          name: `${provider.charAt(0).toUpperCase() + provider.slice(1)} Investor`
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'OAuth mock connection failed');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('userEmail', data.user.email);
      
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showAlert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      {alert && (
        <div className={`alert-popup ${alert.type}`}>
          <span>{alert.message}</span>
          <button className="alert-close" onClick={() => setAlert(null)}>&times;</button>
        </div>
      )}

      <div className="glass-panel auth-card">
        <div className="auth-header">
          <h2>Welcome Back</h2>
          <p>Access Invenia's stateful AI research nodes</p>
        </div>

        {/* OAuth Social Buttons */}
        <div className="social-login-grid">
          <button 
            type="button" 
            className="btn-social" 
            onClick={() => handleOAuth('google')}
            disabled={loading}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114-3.483 0-6.312-2.829-6.312-6.312s2.829-6.312 6.312-6.312c1.621 0 3.09.613 4.218 1.628L21.36 4.39C19.06 2.25 15.93 1 12.24 1 6.13 1 1 6.13 1 12.24s5.13 11.24 11.24 11.24c5.89 0 10.9-4.22 10.9-11.24 0-.668-.073-1.314-.18-1.955H12.24z"/>
            </svg>
            Google
          </button>
          <button 
            type="button" 
            className="btn-social" 
            onClick={() => handleOAuth('facebook')}
            disabled={loading}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.8c4.56-.93 8-4.96 8-9.8z"/>
            </svg>
            Facebook
          </button>
        </div>

        <div className="divider">Or login with Email</div>

        {/* Standard Email/Password Form */}
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label" htmlFor="email-input">Email Address</label>
            <input
              id="email-input"
              type="email"
              className="input-control"
              placeholder="e.g. analyst@invenia.ai"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="password-input">Password</label>
              <Link to="/forgot-password" style={{ fontSize: '0.8rem', marginBottom: '8px', color: 'var(--color-primary)' }}>
                Forgot Password?
              </Link>
            </div>
            <input
              id="password-input"
              type="password"
              className="input-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '10px' }} disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-footer">
          Don't have an account? <Link to="/signup">Create account</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
