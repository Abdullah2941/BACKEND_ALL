const mongoose = require('mongoose');

const blockedPlateSchema = new mongoose.Schema(
  {
    plateNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    reason: { type: String, required: true },
    blockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.BlockedPlate || mongoose.model('BlockedPlate', blockedPlateSchema);
