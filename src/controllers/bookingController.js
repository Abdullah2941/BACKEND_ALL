const crypto = require('crypto');
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const AuditLog = require('../models/AuditLog');

exports.createBooking = async (req, res) => {
  try {
    const { vehicleId, tripPurpose, pickupLocation, dropoffLocation, tripDate, days, paymentMethod } = req.body;

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    if (vehicle.verificationStatus !== 'verified') {
      return res.status(400).json({ message: 'Only Admin-verified vehicles can be booked.' });
    }
    if (vehicle.bookedDates.includes(tripDate)) {
      return res.status(400).json({ message: `Date ${tripDate} is already locked (Red on Calendar).` });
    }

    const totalDays = Number(days) || 1;
    const totalAmount = vehicle.pricePerDay * totalDays;
    const tripStartCode = Math.floor(1000 + Math.random() * 9000).toString();
    const shareToken = crypto.randomBytes(10).toString('hex');

    const booking = await Booking.create({
      client: req.user._id,
      owner: vehicle.owner,
      vehicle: vehicle._id,
      tripPurpose,
      pickupLocation,
      dropoffLocation,
      tripDate,
      days: totalDays,
      totalAmount,
      paymentMethod: paymentMethod || 'Cash',
      tripStartCode,
      liveLocation: {
        lat: 24.8607,
        lng: 67.0011,
        heading: pickupLocation,
        updatedAt: new Date(),
        shareToken,
      },
    });

    vehicle.bookedDates.push(tripDate);
    await vehicle.save();

    await AuditLog.create({
      actor: req.user._id,
      actorName: req.user.name,
      action: 'BOOKING_CREATED',
      targetType: 'Booking',
      targetId: booking._id.toString(),
      details: `Booked ${vehicle.plateNumber} for ${tripDate} (PKR ${totalAmount})`,
    });

    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getBookings = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'client') query.client = req.user._id;
    if (req.user.role === 'owner') query.owner = req.user._id;

    const bookings = await Booking.find(query)
      .populate('vehicle', 'title category plateNumber seats imageUrl pricePerDay')
      .populate('client', 'name phone email')
      .populate('owner', 'name phone email')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    const { status, paymentStatus } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (status) booking.status = status;
    if (paymentStatus) booking.paymentStatus = paymentStatus;
    await booking.save();

    const vehicle = await Vehicle.findById(booking.vehicle);
    if (vehicle) {
      if (status === 'completed') {
        vehicle.completedTrips += 1;
        await vehicle.save();
      } else if (status === 'cancelled') {
        vehicle.bookedDates = vehicle.bookedDates.filter((d) => d !== booking.tripDate);
        await vehicle.save();
      }
    }

    await AuditLog.create({
      actor: req.user._id,
      actorName: req.user.name,
      action: 'BOOKING_UPDATED',
      targetType: 'Booking',
      targetId: booking._id.toString(),
      details: `Status: ${booking.status}, Payment: ${booking.paymentStatus}`,
    });

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateLiveLocation = async (req, res) => {
  try {
    const { lat, lng, heading } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    booking.liveLocation.lat = lat;
    booking.liveLocation.lng = lng;
    if (heading) booking.liveLocation.heading = heading;
    booking.liveLocation.updatedAt = new Date();
    await booking.save();

    res.json(booking.liveLocation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.rateTrip = async (req, res) => {
  try {
    const { rating, review } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    booking.rating = Number(rating);
    booking.review = review;
    await booking.save();

    const vehicle = await Vehicle.findById(booking.vehicle);
    if (vehicle) {
      const ratedBookings = await Booking.find({ vehicle: vehicle._id, rating: { $exists: true } });
      const avg = ratedBookings.reduce((acc, item) => acc + item.rating, 0) / (ratedBookings.length || 1);
      vehicle.rating = Number(avg.toFixed(1));
      await vehicle.save();
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
