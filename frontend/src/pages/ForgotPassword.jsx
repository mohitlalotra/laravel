import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  const [capturedOtp, setCapturedOtp] = useState(null);

  const navigate = useNavigate();

  const showAlert = (message, type = 'error') => {
    setAlert({ message, type });
    const timer = setTimeout(() => setAlert(null), 7000);
    return () => clearTimeout(timer);
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!email) {
      return showAlert('Please provide a valid email address');
    }

    setLoading(true);
    setCapturedOtp(null);
    
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to request reset token');
      }

      // We captured the mock OTP from API payload response for testing
      setCapturedOtp(data.otp);
      showAlert(`A security code was generated for ${email}.`, 'success');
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
          <h2>Reset Password</h2>
          <p>Request a secure 6-digit OTP passcode to unlock account access</p>
        </div>

        <form onSubmit={handleRequestOtp}>
          <div className="form-group">
            <label className="form-label" htmlFor="email-forgot">Account Email</label>
            <input
              id="email-forgot"
              type="email"
              className="input-control"
              placeholder="e.g. analyst@invenia.ai"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '10px' }} disabled={loading}>
            {loading ? 'Generating Code...' : 'Request OTP Code'}
          </button>
        </form>

        {/* Developer Sandbox Log Area to copy code */}
        {capturedOtp && (
          <div style={{
            marginTop: '25px',
            background: 'rgba(110, 68, 255, 0.08)',
            border: '1px dashed rgba(110, 68, 255, 0.4)',
            borderRadius: '8px',
            padding: '16px',
            textAlign: 'center',
            animation: 'fadeIn 0.4s ease'
          }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
              ⚙️ SECURITY SANDBOX LOGGER:
            </p>
            <p style={{ fontSize: '1.4rem', fontFamily: 'var(--font-display)', fontWeight: 'bold', color: '#00f5a0', letterSpacing: '2px' }}>
              {capturedOtp}
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
              Valid for 10 minutes. Copy this code and proceed.
            </p>
            <button 
              className="btn-secondary" 
              style={{ padding: '8px 16px', fontSize: '0.8rem', marginTop: '12px' }}
              onClick={() => navigate(`/verify-otp?email=${encodeURIComponent(email)}&otp=${capturedOtp}`)}
            >
              Verify Code &rarr;
            </button>
          </div>
        )}

        <div className="auth-footer">
          Return to <Link to="/login">Sign In</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
