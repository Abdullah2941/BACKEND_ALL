const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const BlockedPlate = require('../models/BlockedPlate');
const AuditLog = require('../models/AuditLog');

exports.getAdminOverview = async (req, res) => {
  try {
    const [users, vehicles, bookings, blockedPlates, logs] = await Promise.all([
      User.find().select('-password').sort({ createdAt: -1 }),
      Vehicle.find().populate('owner', 'name email phone cnic').sort({ createdAt: -1 }),
      Booking.find()
        .populate('vehicle', 'title plateNumber category')
        .populate('client', 'name phone')
        .populate('owner', 'name phone')
        .sort({ createdAt: -1 }),
      BlockedPlate.find().sort({ createdAt: -1 }),
      AuditLog.find().sort({ createdAt: -1 }).limit(30),
    ]);

    const totalRevenue = bookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((sum, b) => sum + b.totalAmount, 0);

    const stats = {
      totalUsers: users.length,
      totalOwners: users.filter((u) => u.role === 'owner').length,
      totalVehicles: vehicles.length,
      pendingVehicles: vehicles.filter((v) => v.verificationStatus === 'pending').length,
      verifiedVehicles: vehicles.filter((v) => v.verificationStatus === 'verified').length,
      totalBookings: bookings.length,
      activeTrips: bookings.filter((b) => b.status === 'active_trip').length,
      totalRevenue,
      blockedPlatesCount: blockedPlates.filter((p) => p.isActive).length,
    };

    res.json({ stats, users, vehicles, bookings, blockedPlates, logs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.verifyVehicle = async (req, res) => {
  try {
    const { verificationStatus, exciseChecked, ownerCnicVerified, licenseVerified, rejectionReason, blockPlate } = req.body;
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });

    vehicle.verificationStatus = verificationStatus;
    if (typeof exciseChecked === 'boolean') vehicle.exciseChecked = exciseChecked;
    if (typeof ownerCnicVerified === 'boolean') vehicle.ownerCnicVerified = ownerCnicVerified;
    if (typeof licenseVerified === 'boolean') vehicle.licenseVerified = licenseVerified;
    vehicle.rejectionReason = rejectionReason || '';
    await vehicle.save();

    if (verificationStatus === 'verified') {
      await User.findByIdAndUpdate(vehicle.owner, { isVerifiedOwner: true });
    }

    if (verificationStatus === 'rejected' && blockPlate) {
      await BlockedPlate.findOneAndUpdate(
        { plateNumber: vehicle.plateNumber },
        {
          plateNumber: vehicle.plateNumber,
          reason: rejectionReason || 'Failed Sindh Excise / Admin Verification',
          blockedBy: req.user._id,
          isActive: true,
        },
        { upsert: true, new: true }
      );
    }

    await AuditLog.create({
      actor: req.user._id,
      actorName: req.user.name,
      action: `VEHICLE_${verificationStatus.toUpperCase()}`,
      targetType: 'Vehicle',
      targetId: vehicle._id.toString(),
      details: `Plate ${vehicle.plateNumber} set to ${verificationStatus}`,
    });

    res.json(vehicle);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addBlockedPlate = async (req, res) => {
  try {
    const { plateNumber, reason } = req.body;
    const plate = await BlockedPlate.findOneAndUpdate(
      { plateNumber: plateNumber.toUpperCase().trim() },
      {
        plateNumber: plateNumber.toUpperCase().trim(),
        reason: reason || 'Blocked by Admin',
        blockedBy: req.user._id,
        isActive: true,
      },
      { upsert: true, new: true }
    );

    await AuditLog.create({
      actor: req.user._id,
      actorName: req.user.name,
      action: 'PLATE_BLOCKED',
      targetType: 'BlockedPlate',
      targetId: plate._id.toString(),
      details: `Blocked ${plate.plateNumber}: ${plate.reason}`,
    });

    res.status(201).json(plate);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.unblockPlate = async (req, res) => {
  try {
    const plate = await BlockedPlate.findById(req.params.id);
    if (!plate) return res.status(404).json({ message: 'Plate record not found' });

    await plate.deleteOne();
    await AuditLog.create({
      actor: req.user._id,
      actorName: req.user.name,
      action: 'PLATE_UNBLOCKED',
      targetType: 'BlockedPlate',
      targetId: req.params.id,
      details: `Manually unblocked ${plate.plateNumber}`,
    });

    res.json({ message: 'Plate unblocked successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateUserByAdmin = async (req, res) => {
  try {
    const { role, isSuspended, isVerifiedOwner } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (role) user.role = role;
    if (typeof isSuspended === 'boolean') user.isSuspended = isSuspended;
    if (typeof isVerifiedOwner === 'boolean') user.isVerifiedOwner = isVerifiedOwner;
    await user.save();

    await AuditLog.create({
      actor: req.user._id,
      actorName: req.user.name,
      action: 'USER_UPDATED_BY_ADMIN',
      targetType: 'User',
      targetId: user._id.toString(),
      details: `Updated ${user.email} (Role: ${user.role}, Suspended: ${user.isSuspended})`,
    });

    res.json({ message: 'User updated', user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    await vehicle.deleteOne();
    res.json({ message: 'Vehicle removed by Admin' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.seedDemoData = async (req, res) => {
  try {
    const existingAdmin = await User.findOne({
      email: { $in: ['sawari@admin.com', 'admin@sawari.pk'] },
    });
    if (existingAdmin) {
      existingAdmin.name = 'Sawari Sindh Admin';
      existingAdmin.email = 'sawari@admin.com';
      existingAdmin.phone = '0300-8200001';
      existingAdmin.password = 'sawari@2941';
      existingAdmin.role = 'admin';
      existingAdmin.city = 'Karachi';
      existingAdmin.isVerifiedOwner = true;
      await existingAdmin.save();

      return res.json({
        message: 'Demo data already exists! Admin credentials have been updated.',
        credentials: {
          admin: 'sawari@admin.com / sawari@2941',
          owner: 'owner@sawari.pk / Password123',
          client: 'client@sawari.pk / Password123',
        },
      });
    }

    const admin = await User.create({
      name: 'Sawari Sindh Admin',
      email: 'sawari@admin.com',
      phone: '0300-8200001',
      password: 'sawari@2941',
      role: 'admin',
      city: 'Karachi',
      isVerifiedOwner: true,
    });

    const owner = await User.create({
      name: 'Haji Abdul Rehman Transports',
      email: 'owner@sawari.pk',
      phone: '0321-2233445',
      password: 'Password123',
      role: 'owner',
      cnic: '42201-1234567-1',
      drivingLicense: 'KHI-HTV-99210',
      city: 'Karachi',
      isVerifiedOwner: true,
    });

    await User.create({
      name: 'Zainab Ali',
      email: 'client@sawari.pk',
      phone: '0333-9876543',
      password: 'Password123',
      role: 'client',
      city: 'Karachi',
    });

    await Vehicle.create([
      {
        owner: owner._id,
        title: 'Toyota Coaster Saloon 29-Seater (Executive)',
        category: 'Coaster',
        plateNumber: 'JB-4921',
        seats: 29,
        hasAC: true,
        hasSoundSystem: true,
        pricePerDay: 28000,
        city: 'Karachi',
        routeCoverage: 'Karachi, Hyderabad, Sehwan, Sukkur, Keenjhar Lake',
        imageUrl: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=900&q=80',
        description: 'Dual chiller AC, surround sound mic system, recliner seats.',
        verificationStatus: 'verified',
        exciseChecked: true,
        ownerCnicVerified: true,
        licenseVerified: true,
        completedTrips: 42,
        rating: 4.9,
      },
      {
        owner: owner._id,
        title: 'Toyota Hiace Grand Cabin 15-Seater',
        category: 'Hiace',
        plateNumber: 'KP-8812',
        seats: 15,
        hasAC: true,
        hasSoundSystem: true,
        pricePerDay: 16500,
        city: 'Karachi',
        routeCoverage: 'Karachi Airport, Clifton, DHA, Hyderabad, Thatta',
        imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=900&q=80',
        description: 'Clean family & Umrah group transfer Hiace with chilled AC.',
        verificationStatus: 'verified',
        exciseChecked: true,
        ownerCnicVerified: true,
        licenseVerified: true,
        completedTrips: 67,
        rating: 4.8,
      },
      {
        owner: owner._id,
        title: 'Hino Luxury Coach 45-Seater',
        category: 'Bus',
        plateNumber: 'BS-1104',
        seats: 45,
        hasAC: true,
        hasSoundSystem: true,
        pricePerDay: 45000,
        city: 'Hyderabad',
        routeCoverage: 'All Sindh & Balochistan Coastal Highway',
        imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=900&q=80',
        description: 'Pending Sindh Excise verification review.',
        verificationStatus: 'pending',
        exciseChecked: false,
        ownerCnicVerified: true,
        licenseVerified: true,
        completedTrips: 0,
        rating: 5.0,
      },
    ]);

    await BlockedPlate.create({
      plateNumber: 'AX-0099',
      reason: 'Fake Excise Token & Advance Payment Dispute',
      blockedBy: admin._id,
    });

    res.status(201).json({
      message: 'Seeded Karachi/Sindh Demo Data Successfully!',
      credentials: {
        admin: 'sawari@admin.com / sawari@2941',
        owner: 'owner@sawari.pk / Password123',
        client: 'client@sawari.pk / Password123',
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
