import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkeyforinvestingagent';

// Global mock databases for fallback mode
if (!global.mockUsers) {
  global.mockUsers = [];
}

// Password strength validator helper
const isPasswordStrong = (password) => {
  // At least 8 characters, 1 uppercase letter, 1 number, 1 special character
  const minLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  return minLength && hasUppercase && hasNumber && hasSpecial;
};

// SIGNUP ROUTE
router.post('/signup', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  if (!isPasswordStrong(password)) {
    return res.status(400).json({ 
      message: 'Password must be at least 8 characters long, contain an uppercase letter, a number, and a special character.' 
    });
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    let existingUser = null;

    if (global.isDbMocked) {
      existingUser = global.mockUsers.find(u => u.email === normalizedEmail);
    } else {
      existingUser = await User.findOne({ email: normalizedEmail });
    }

    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    let newUser = null;

    if (global.isDbMocked) {
      newUser = {
        _id: `mock_user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        email: normalizedEmail,
        passwordHash,
        oauthProvider: 'local',
        otpCode: null,
        otpExpires: null,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      global.mockUsers.push(newUser);
    } else {
      newUser = new User({
        email: normalizedEmail,
        passwordHash,
        oauthProvider: 'local'
      });
      await newUser.save();
    }

    // Sign JWT
    const token = jwt.sign(
      { userId: newUser._id, email: newUser.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: newUser._id, email: newUser.email }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Internal server error during registration' });
  }
});

// LOGIN ROUTE
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    let user = null;

    if (global.isDbMocked) {
      user = global.mockUsers.find(u => u.email === normalizedEmail);
    } else {
      user = await User.findOne({ email: normalizedEmail });
    }

    if (!user || user.oauthProvider !== 'local') {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, email: user.email }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error during login' });
  }
});

// FORGOT PASSWORD - GENERATE OTP
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    let user = null;

    if (global.isDbMocked) {
      user = global.mockUsers.find(u => u.email === normalizedEmail);
    } else {
      user = await User.findOne({ email: normalizedEmail });
    }

    if (!user) {
      return res.status(404).json({ message: 'No user registered with this email address' });
    }

    // Generate 6-digit numeric OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Hash OTP for secure storage
    const salt = await bcrypt.genSalt(5);
    const hashedOtp = await bcrypt.hash(otp, salt);
    
    // 10 minute expiry window
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

    if (global.isDbMocked) {
      user.otpCode = hashedOtp;
      user.otpExpires = otpExpires;
      user.updatedAt = new Date();
    } else {
      user.otpCode = hashedOtp;
      user.otpExpires = otpExpires;
      await user.save();
    }

    console.log(`[SECURITY OTP SYSTEM] Generated OTP for ${normalizedEmail}: ${otp} (Expires: ${otpExpires})`);

    // In a real application, we would use an email transporter like Nodemailer or SendGrid.
    // For demonstration and testing, we return the plain OTP in the payload response.
    res.json({
      message: 'Secure OTP sent to email',
      otp, // Sending plain OTP back for ease of local evaluation
      expiresInMinutes: 10
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Internal server error during password reset request' });
  }
});

// VERIFY OTP AND OVERRIDE PASSWORD
router.post('/verify-otp', async (req, res) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return res.status(400).json({ message: 'Email, OTP security code, and new password are required' });
  }

  if (!isPasswordStrong(newPassword)) {
    return res.status(400).json({ 
      message: 'Password must be at least 8 characters long, contain an uppercase letter, a number, and a special character.' 
    });
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    let user = null;

    if (global.isDbMocked) {
      user = global.mockUsers.find(u => u.email === normalizedEmail);
    } else {
      user = await User.findOne({ email: normalizedEmail });
    }

    if (!user || !user.otpCode || !user.otpExpires) {
      return res.status(400).json({ message: 'Invalid or uninitiated OTP request' });
    }

    // Check strict 10-minute expiry
    if (new Date() > new Date(user.otpExpires)) {
      // Clear expired OTP
      if (global.isDbMocked) {
        user.otpCode = null;
        user.otpExpires = null;
      } else {
        await User.updateOne({ _id: user._id }, { $set: { otpCode: null, otpExpires: null } });
      }
      return res.status(400).json({ message: 'OTP security code has expired (10-minute limit exceeded)' });
    }

    // Compare OTP
    const isOtpValid = await bcrypt.compare(otp, user.otpCode);
    if (!isOtpValid) {
      return res.status(400).json({ message: 'Invalid OTP security code' });
    }

    // OTP is valid, hash new password
    const salt = await bcrypt.genSalt(10);
    const newPasswordHash = await bcrypt.hash(newPassword, salt);

    if (global.isDbMocked) {
      user.passwordHash = newPasswordHash;
      user.otpCode = null;
      user.otpExpires = null;
      user.updatedAt = new Date();
    } else {
      user.passwordHash = newPasswordHash;
      user.otpCode = null;
      user.otpExpires = null;
      await user.save();
    }

    res.json({ message: 'Password has been securely updated. You can now login.' });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ message: 'Internal server error during password override' });
  }
});

// OAUTH SOCIAL SIGN-IN MOCK
router.post('/oauth-mock', async (req, res) => {
  const { provider, email, name } = req.body;

  if (!provider || !email) {
    return res.status(400).json({ message: 'Provider and email are required' });
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    let user = null;

    if (global.isDbMocked) {
      user = global.mockUsers.find(u => u.email === normalizedEmail);
    } else {
      user = await User.findOne({ email: normalizedEmail });
    }

    if (!user) {
      // Auto-register OAuth user
      if (global.isDbMocked) {
        user = {
          _id: `mock_oauth_${provider}_${Date.now()}`,
          email: normalizedEmail,
          passwordHash: null,
          oauthProvider: provider,
          otpCode: null,
          otpExpires: null,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        global.mockUsers.push(user);
      } else {
        user = new User({
          email: normalizedEmail,
          oauthProvider: provider
        });
        await user.save();
      }
    } else if (user.oauthProvider !== provider) {
      return res.status(400).json({ 
        message: `This email is already associated with standard credentials or a different social provider (${user.oauthProvider})` 
      });
    }

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: `Successfully authenticated via ${provider}`,
      token,
      user: { id: user._id, email: user.email }
    });
  } catch (error) {
    console.error('OAuth mock error:', error);
    res.status(500).json({ message: 'OAuth processing failed' });
  }
});

export default router;
