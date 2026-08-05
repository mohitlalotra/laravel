import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const Signup = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  
  // Real-time requirements state
  const [validations, setValidations] = useState({
    length: false,
    uppercase: false,
    number: false,
    special: false
  });

  const navigate = useNavigate();

  useEffect(() => {
    // Evaluate password strength live
    setValidations({
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    });
  }, [password]);

  const showAlert = (message, type = 'error') => {
    setAlert({ message, type });
    const timer = setTimeout(() => setAlert(null), 5000);
    return () => clearTimeout(timer);
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    // Check all validations
    const allValid = Object.values(validations).every(val => val === true);
    if (!allValid) {
      return showAlert('Please ensure your password meets all secure strength requirements');
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Registration failed');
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
          <h2>Create Account</h2>
          <p>Begin stateful AI financial audits immediately</p>
        </div>

        <form onSubmit={handleSignup}>
          <div className="form-group">
            <label className="form-label" htmlFor="email-signup">Email Address</label>
            <input
              id="email-signup"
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
            <label className="form-label" htmlFor="password-signup">Create Password</label>
            <input
              id="password-signup"
              type="password"
              className="input-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
            
            {/* Live requirements checklist */}
            <div className="pwd-requirements">
              <div className={`req-item ${validations.length ? 'valid' : ''}`}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  {validations.length ? (
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                  ) : (
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none"/>
                  )}
                </svg>
                At least 8 characters
              </div>
              <div className={`req-item ${validations.uppercase ? 'valid' : ''}`}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  {validations.uppercase ? (
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                  ) : (
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none"/>
                  )}
                </svg>
                One uppercase letter (A-Z)
              </div>
              <div className={`req-item ${validations.number ? 'valid' : ''}`}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  {validations.number ? (
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                  ) : (
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none"/>
                  )}
                </svg>
                One numeric digit (0-9)
              </div>
              <div className={`req-item ${validations.special ? 'valid' : ''}`}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  {validations.special ? (
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                  ) : (
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none"/>
                  )}
                </svg>
                One special character (!@#$%^&*)
              </div>
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '15px' }} disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default Signup;
