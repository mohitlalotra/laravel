import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import compiledGraph from './services/agentEngine.js';

const JWT_SECRET = 'supersecretjwtkeyforinvestingagent';

// Mock DB states
const mockUsers = [];
global.isDbMocked = true;

// Helper to log test outcomes
const logTest = (name, passed, detail = '') => {
  if (passed) {
    console.log(`\x1b[32m✔ PASS:\x1b[0m ${name} ${detail ? `(${detail})` : ''}`);
  } else {
    console.log(`\x1b[31m✘ FAIL:\x1b[0m ${name} ${detail ? `(${detail})` : ''}`);
  }
};

// 1. Password Strength Validation Rules
const testPasswordStrength = () => {
  const isPasswordStrong = (password) => {
    const minLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    return minLength && hasUppercase && hasNumber && hasSpecial;
  };

  logTest('Password validation - reject short', !isPasswordStrong('Aa1!'));
  logTest('Password validation - reject no uppercase', !isPasswordStrong('password123!'));
  logTest('Password validation - reject no number', !isPasswordStrong('Password!'));
  logTest('Password validation - reject no special', !isPasswordStrong('Password123'));
  logTest('Password validation - accept strong', isPasswordStrong('StrongP@ss123'));
};

// 2. OTP Expiration and Validation Gate Rules
const testOtpFlow = async () => {
  // Simulate forgot password OTP creation
  const otp = '999999';
  const salt = await bcrypt.genSalt(5);
  const hashedOtp = await bcrypt.hash(otp, salt);
  
  // Test case A: Valid OTP
  const isOtpValid = await bcrypt.compare(otp, hashedOtp);
  logTest('OTP Verification - correct code matches', isOtpValid);

  // Test case B: Incorrect OTP
  const isOtpInvalid = await bcrypt.compare('111111', hashedOtp);
  logTest('OTP Verification - incorrect code rejected', !isOtpInvalid);

  // Test case C: Expiration verification logic
  const validExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes forward
  const expiredExpiry = new Date(Date.now() - 1000); // 1 second ago

  const isExpired = (expiry) => new Date() > new Date(expiry);

  logTest('OTP Expiry - 10 minutes forward is valid', !isExpired(validExpiry));
  logTest('OTP Expiry - past date is expired', isExpired(expiredExpiry));
};

// 3. JWT Signature Validity
const testJwtSession = () => {
  const payload = { userId: 'user_123', email: 'test@invenia.ai' };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '10m' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    logTest('JWT Signature - verifies successfully', decoded.userId === 'user_123');
  } catch (err) {
    logTest('JWT Signature - verifies successfully', false, err.message);
  }

  try {
    jwt.verify(token, 'wrong_secret');
    logTest('JWT Signature - rejects wrong secret key', false);
  } catch (err) {
    logTest('JWT Signature - rejects wrong secret key', true);
  }
};

// 4. LangGraph Agent Workflows Execution Integrity
const testLangGraphWorkflow = async () => {
  console.log('\nStarting LangGraph State Engine integrity test...');
  try {
    const initialState = {
      companyName: 'Apple',
      revisionCount: 0,
      logs: [],
      marketData: '',
      financialAnalysis: '',
      riskAssessment: '',
      committeeDecision: null
    };

    const result = await compiledGraph.invoke(initialState);
    console.log("DEBUG LangGraph Result State:", JSON.stringify(result, null, 2));
    
    const decision = result.committeeDecision;
    const hasCorrectKeys = decision && 
                           decision.decision && 
                           decision.conviction_score && 
                           decision.thesis && 
                           decision.risks && 
                           decision.metrics;

    logTest('LangGraph Execution - runs all agent nodes successfully', !!result);
    logTest('LangGraph Execution - contains all committee metrics', hasCorrectKeys, `Decision: ${decision?.decision}, Conviction: ${decision?.conviction_score}`);
    logTest('LangGraph Execution - node transaction log history populated', result.logs.length > 0, `Log count: ${result.logs.length}`);
  } catch (error) {
    logTest('LangGraph Execution', false, error.stack || error.message);
  }
};

// Run suite
const runSuite = async () => {
  console.log('===================================================');
  console.log('🤖 RUNNING AI RESEARCH AGENT INTEGRITY TEST SUITE');
  console.log('===================================================');
  
  testPasswordStrength();
  await testOtpFlow();
  testJwtSession();
  await testLangGraphWorkflow();
  
  console.log('===================================================');
  console.log('Suite completed.');
};

runSuite();
