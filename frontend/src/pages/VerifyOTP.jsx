import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';

const VerifyOTP = () => {
  const [searchParams] = useSearchParams();
  const emailParam = searchParams.get('email') || '';
  const otpParam = searchParams.get('otp') || '';

  const [email, setEmail] = useState(emailParam);
  const [otpCells, setOtpCells] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  // Live password requirements
  const [validations, setValidations] = useState({
    length: false,
    uppercase: false,
    number: false,
    special: false
  });

  const cellRefs = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null)
  ];

  const navigate = useNavigate();

  useEffect(() => {
    // Populate OTP from URL if available (sandbox mode helper)
    if (otpParam && otpParam.length === 6) {
      setOtpCells(otpParam.split(''));
    }
  }, [otpParam]);

  useEffect(() => {
    // Live validation check
    setValidations({
      length: newPassword.length >= 8,
      uppercase: /[A-Z]/.test(newPassword),
      number: /[0-9]/.test(newPassword),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword)
    });
  }, [newPassword]);

  const showAlert = (message, type = 'error') => {
    setAlert({ message, type });
    const timer = setTimeout(() => setAlert(null), 5000);
    return () => clearTimeout(timer);
  };

  // Focus shifting logic for segmented inputs
  const handleCellChange = (index, value) => {
    if (isNaN(value)) return; // Allow numeric only

    const newCells = [...otpCells];
    // Take only the last character if pasted
    newCells[index] = value.substring(value.length - 1);
    setOtpCells(newCells);

    // If typing forward, shift focus
    if (value !== '' && index < 5) {
      cellRefs[index + 1].current.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    // Backspace: shift focus back
    if (e.key === 'Backspace' && otpCells[index] === '' && index > 0) {
      cellRefs[index - 1].current.focus();
    }
  };

  const handleVerifyReset = async (e) => {
    e.preventDefault();
    const otpCode = otpCells.join('');

    if (!email) {
      return showAlert('Please enter your account email');
    }
    if (otpCode.length !== 6) {
      return showAlert('Please complete the 6-digit OTP code');
    }

    const allValid = Object.values(validations).every(val => val === true);
    if (!allValid) {
      return showAlert('Please ensure your new password meets all security rules');
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: otpCode, newPassword })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'OTP verification failed');
      }

      showAlert('Password securely updated! Redirecting to login...', 'success');
      setTimeout(() => navigate('/login'), 2000);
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
          <h2>Verification Gate</h2>
          <p>Provide the 6-digit security code and your new credentials</p>
        </div>

        <form onSubmit={handleVerifyReset}>
          <div className="form-group">
            <label className="form-label" htmlFor="email-verify">Account Email</label>
            <input
              id="email-verify"
              type="email"
              className="input-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">6-Digit OTP Code</label>
            <div className="otp-inputs">
              {otpCells.map((val, idx) => (
                <input
                  key={idx}
                  ref={cellRefs[idx]}
                  type="text"
                  pattern="[0-9]*"
                  className="otp-box"
                  value={val}
                  onChange={(e) => handleCellChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  disabled={loading}
                  required
                />
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="new-password">New Secure Password</label>
            <input
              id="new-password"
              type="password"
              className="input-control"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={loading}
              required
            />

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
            {loading ? 'Overriding Password...' : 'Verify & Set Password'}
          </button>
        </form>

        <div className="auth-footer">
          Return to <Link to="/login">Sign In</Link>
        </div>
      </div>
    </div>
  );
};

export default VerifyOTP;
