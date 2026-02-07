const mongoose = require('mongoose')
const Schema = mongoose.Schema

const emailVerificationSchema = new Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true },
    otp: { type: String, required: true },
    createdAt: { type: Date, default: Date.now, expires: '15m' }
});

// Model
const EmailVerificationModel = mongoose.model("EmailVerification", emailVerificationSchema);

module.exports = EmailVerificationModel