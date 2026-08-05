import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
    type: String,
    // Optional if authenticated via OAuth (Google/Facebook)
    required: function() {
      return this.oauthProvider === 'local';
    }
  },
  oauthProvider: {
    type: String,
    default: 'local' // local, google, facebook
  },
  otpCode: {
    type: String,
    default: null
  },
  otpExpires: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

const User = mongoose.model('User', UserSchema);
export default User;
