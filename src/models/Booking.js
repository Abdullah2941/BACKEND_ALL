const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    tripPurpose: {
      type: String,
      enum: ['Wedding', 'University Tour', 'Corporate Outing', 'Umrah/Ziyarat Transfer', 'Family Trip', 'Other'],
      default: 'Family Trip',
    },
    pickupLocation: { type: String, required: true },
    dropoffLocation: { type: String, required: true },
    tripDate: { type: String, required: true },
    days: { type: Number, default: 1 },
    totalAmount: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Bank Transfer', 'Easypaisa', 'JazzCash', 'Raast'],
      default: 'Cash',
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'partial', 'paid'],
      default: 'unpaid',
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'active_trip', 'completed', 'cancelled'],
      default: 'pending',
    },
    tripStartCode: { type: String },
    liveLocation: {
      lat: { type: Number, default: 24.8607 },
      lng: { type: Number, default: 67.0011 },
      heading: { type: String, default: 'Shahrah-e-Faisal, Karachi' },
      updatedAt: { type: Date },
      shareToken: { type: String },
    },
    rating: { type: Number, min: 1, max: 5 },
    review: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
