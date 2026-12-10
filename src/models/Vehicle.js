const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Coaster', 'Hiace', 'Bus', 'Sedan', 'SUV'],
      required: true,
    },
    plateNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    seats: { type: Number, required: true },
    hasAC: { type: Boolean, default: true },
    hasSoundSystem: { type: Boolean, default: true },
    pricePerDay: { type: Number, required: true },
    city: { type: String, default: 'Karachi' },
    routeCoverage: { type: String, default: 'Karachi, Hyderabad, Sukkur, Interior Sindh' },
    imageUrl: {
      type: String,
      default: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=900&q=80',
    },
    description: { type: String, trim: true },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    exciseChecked: { type: Boolean, default: false },
    ownerCnicVerified: { type: Boolean, default: false },
    licenseVerified: { type: Boolean, default: false },
    rejectionReason: { type: String, default: '' },
    completedTrips: { type: Number, default: 0 },
    rating: { type: Number, default: 5.0 },
    bookedDates: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.models.Vehicle || mongoose.model('Vehicle', vehicleSchema);
