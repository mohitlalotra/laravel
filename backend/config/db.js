import mongoose from 'mongoose';

global.isDbMocked = false;

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/investment_research';
    console.log(`Connecting to MongoDB at: ${mongoURI}...`);
    
    // Set a strict 4-second timeout for local connection testing
    mongoose.set('strictQuery', false);
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 4000,
    });
    
    console.log('MongoDB Connected Successfully!');
  } catch (error) {
    console.error('\x1b[33m%s\x1b[0m', '⚠️ WARNING: Failed to connect to MongoDB.');
    console.error('\x1b[33m%s\x1b[0m', 'Entering in-memory MOCK DATABASE mode to allow offline execution.');
    global.isDbMocked = true;
  }
};

export default connectDB;
