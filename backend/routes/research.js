import express from 'express';
import jwt from 'jsonwebtoken';
import authMiddleware from '../middleware/auth.js';
import compiledGraph from '../services/agentEngine.js';
import InvestmentReport from '../models/InvestmentReport.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkeyforinvestingagent';

if (!global.mockReports) {
  global.mockReports = [];
}

// SSE AUTH HELPER (Allows authentication via Query Param since standard EventSource does not support headers)
const sseAuth = (req, res, next) => {
  const token = req.query.token;
  
  if (!token) {
    return res.status(401).json({ message: 'No authentication token provided, access denied' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Session token invalid or expired' });
  }
};

// RUN AGENT FLOW - SSE STEAMING ENDPOINT
router.get('/run', sseAuth, async (req, res) => {
  const { companyName } = req.query;
  const userId = req.user.userId;

  if (!companyName) {
    res.write(`data: ${JSON.stringify({ type: 'error', message: 'Company name is required' })}\n\n`);
    return res.end();
  }

  // Set SSE Headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  res.write(`data: ${JSON.stringify({ type: 'status', message: `Initializing Multi-Agent Research Graph for "${companyName}"...` })}\n\n`);

  try {
    const initialState = {
      companyName: companyName,
      revisionCount: 0,
      logs: [],
      marketData: '',
      financialAnalysis: '',
      riskAssessment: '',
      committeeDecision: null
    };

    // Run compiled LangGraph.js and stream output nodes
    const stream = await compiledGraph.stream(initialState);
    let finalState = null;

    for await (const chunk of stream) {
      // Find active node name
      const nodeName = Object.keys(chunk)[0];
      const nodeData = chunk[nodeName];
      
      // Update intermediate state variables
      if (!finalState) {
        finalState = { ...initialState };
      }
      finalState = { ...finalState, ...nodeData };

      // Map graph nodes to human-readable statuses for frontend
      let displayMessage = "";
      if (nodeName === 'fetchMarketData') {
        displayMessage = `Active Agent Node: Market Data Fetcher aggregates pricing data and recent news headlines...`;
      } else if (nodeName === 'analyzeFinance') {
        displayMessage = `Active Agent Node: Financial Analyst examines growth ratios, cash flows, and moat strength...`;
      } else if (nodeName === 'auditRisk') {
        displayMessage = `Active Agent Node: Risk Auditor evaluates macroeconomic headwinds and antitrust regulatory risks...`;
      } else if (nodeName === 'investmentCommittee') {
        displayMessage = `Active Agent Node: Investment Committee evaluates reports and generates recommendation...`;
      } else if (nodeName === 'incrementRevision') {
        displayMessage = `Active Agent Node: Graph Controller requests revision. looping back to gather additional data...`;
      }

      res.write(`data: ${JSON.stringify({ 
        type: 'node_start', 
        node: nodeName,
        message: displayMessage,
        logs: finalState.logs
      })}\n\n`);

      // Add a small delay so the user has time to view the steps in the dashboard
      await new Promise(resolve => setTimeout(resolve, 800));
    }

    // Final decision payload assembly
    const finalReport = finalState.committeeDecision;

    if (!finalReport) {
      throw new Error("Investment Committee did not generate a final decision.");
    }

    // Save report to database (or mock database)
    let savedReport = null;

    if (global.isDbMocked) {
      savedReport = {
        _id: `mock_report_${Date.now()}`,
        userId: userId,
        companyName: companyName,
        graphLogs: finalState.logs,
        finalPayload: finalReport,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      global.mockReports.push(savedReport);
    } else {
      const report = new InvestmentReport({
        userId: userId,
        companyName: companyName,
        graphLogs: finalState.logs,
        finalPayload: finalReport
      });
      savedReport = await report.save();
    }

    // Send final payload and complete stream
    res.write(`data: ${JSON.stringify({ 
      type: 'complete', 
      report: savedReport
    })}\n\n`);
    
    res.end();
  } catch (error) {
    console.error("LangGraph execution error:", error);
    res.write(`data: ${JSON.stringify({ type: 'error', message: `LangGraph execution error: ${error.message}` })}\n\n`);
    res.end();
  }
});

// GET RESEARCH HISTORY
router.get('/history', authMiddleware, async (req, res) => {
  const userId = req.user.userId;

  try {
    let reports = [];

    if (global.isDbMocked) {
      reports = global.mockReports.filter(r => r.userId.toString() === userId.toString());
      // Sort newest first
      reports.sort((a, b) => b.createdAt - a.createdAt);
    } else {
      reports = await InvestmentReport.find({ userId }).sort({ createdAt: -1 });
    }

    res.json(reports);
  } catch (error) {
    console.error("History fetch error:", error);
    res.status(500).json({ message: "Failed to retrieve research archives" });
  }
});

// DELETE REPORT FROM HISTORY
router.delete('/report/:id', authMiddleware, async (req, res) => {
  const reportId = req.params.id;
  const userId = req.user.userId;

  try {
    if (global.isDbMocked) {
      const index = global.mockReports.findIndex(
        r => r._id.toString() === reportId.toString() && r.userId.toString() === userId.toString()
      );
      if (index === -1) {
        return res.status(404).json({ message: "Report not found" });
      }
      global.mockReports.splice(index, 1);
    } else {
      const deleted = await InvestmentReport.findOneAndDelete({ _id: reportId, userId });
      if (!deleted) {
        return res.status(404).json({ message: "Report not found" });
      }
    }

    res.json({ message: "Research archive successfully deleted" });
  } catch (error) {
    console.error("Delete report error:", error);
    res.status(500).json({ message: "Failed to delete report" });
  }
});

export default router;
