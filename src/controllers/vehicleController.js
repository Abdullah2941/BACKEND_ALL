const Vehicle = require('../models/Vehicle');
const BlockedPlate = require('../models/BlockedPlate');
const AuditLog = require('../models/AuditLog');

exports.getVehicles = async (req, res) => {
  try {
    const { category, city, date, ac, showAll } = req.query;
    const filter = {};
    if (showAll !== 'true') filter.verificationStatus = 'verified';
    if (category && category !== 'All') filter.category = category;
    if (city && city !== 'All') filter.city = new RegExp(city, 'i');
    if (ac === 'true') filter.hasAC = true;
    if (date) filter.bookedDates = { $ne: date };

    const vehicles = await Vehicle.find(filter)
      .populate('owner', 'name phone isVerifiedOwner city')
      .sort({ createdAt: -1 });
    res.json(vehicles);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getVehicleById = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id).populate('owner', 'name phone isVerifiedOwner city');
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    res.json(vehicle);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createVehicle = async (req, res) => {
  try {
    const {
      title, category, plateNumber, seats, hasAC, hasSoundSystem,
      pricePerDay, city, routeCoverage, imageUrl, description,
    } = req.body;

    const normalizedPlate = plateNumber.toUpperCase().trim();
    const isBlocked = await BlockedPlate.findOne({ plateNumber: normalizedPlate, isActive: true });
    if (isBlocked) {
      return res.status(403).json({
        message: `Plate ${normalizedPlate} is permanently blocked (${isBlocked.reason}). Admin approval required.`,
      });
    }

    const vehicle = await Vehicle.create({
      owner: req.user._id,
      title,
      category,
      plateNumber: normalizedPlate,
      seats,
      hasAC,
      hasSoundSystem,
      pricePerDay,
      city: city || 'Karachi',
      routeCoverage,
      imageUrl: imageUrl || undefined,
      description,
      verificationStatus: req.user.role === 'admin' ? 'verified' : 'pending',
      exciseChecked: req.user.role === 'admin',
      ownerCnicVerified: req.user.role === 'admin',
      licenseVerified: req.user.role === 'admin',
    });

    await AuditLog.create({
      actor: req.user._id,
      actorName: req.user.name,
      action: 'VEHICLE_LISTED',
      targetType: 'Vehicle',
      targetId: vehicle._id.toString(),
      details: `Listed ${vehicle.title} (${vehicle.plateNumber})`,
    });

    res.status(201).json(vehicle);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMyVehicles = async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json(vehicles);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateVehicleCalendar = async (req, res) => {
  try {
    const { bookedDates } = req.body;
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });

    if (vehicle.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this vehicle calendar' });
    }

    vehicle.bookedDates = bookedDates;
    await vehicle.save();
    res.json(vehicle);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
