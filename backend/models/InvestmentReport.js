import mongoose from 'mongoose';

const InvestmentReportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.Mixed, // Allows ObjectId (Mongoose) or String (Mock session mode)
    required: true
  },
  companyName: {
    type: String,
    required: true,
    trim: true
  },
  graphLogs: {
    type: [String],
    default: []
  },
  finalPayload: {
    decision: {
      type: String, // INVEST or PASS
      required: true
    },
    conviction_score: {
      type: Number,
      required: true,
      min: 1,
      max: 10
    },
    thesis: {
      type: String,
      required: true
    },
    risks: {
      type: [String],
      required: true
    },
    metrics: [
      {
        label: String,
        value: String,
        status: String // positive, neutral, warning
      }
    ]
  }
}, {
  timestamps: true
});

const InvestmentReport = mongoose.model('InvestmentReport', InvestmentReportSchema);
export default InvestmentReport;
