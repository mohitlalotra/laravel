import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import researchRoutes from './routes/research.js';

// Load environmental variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB (will fallback to mock DB automatically if connection fails)
connectDB();

// Middleware
app.use(cors({
  origin: '*', // Allows integration from Vite local dev server
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// API Route Registration
app.use('/api/auth', authRoutes);
app.use('/api/research', researchRoutes);

// Server Health check & API indicators
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    message: 'AI Investment Research Agent API is active',
    database: global.isDbMocked ? 'MOCK_IN_MEMORY' : 'MONGODB_CONNECTED',
    engine: 'LangGraph.js v0.2'
  });
});

// GLOBAL EXPRESS ERROR BOUNDARY HANDLER
app.use((err, req, res, next) => {
  console.error('\x1b[31m%s\x1b[0m', '🔥 GLOBAL EXPRESS ERROR CAUGHT:');
  console.error(err.stack || err);
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'An unexpected internal server error occurred.',
    error: process.env.NODE_ENV === 'development' ? err.stack : 'InternalServerException'
  });
});

// Start listening
app.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(`🚀 API Server running on port ${PORT}`);
  console.log(`👉 Health check: http://localhost:${PORT}/`);
  console.log(`===================================================`);
});
