const express = require('express');
const router = express.Router();
const { createBooking, getBookings, updateBookingStatus, updateLiveLocation, rateTrip } = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, createBooking);
router.get('/', protect, getBookings);
router.put('/:id/status', protect, updateBookingStatus);
router.put('/:id/location', protect, updateLiveLocation);
router.put('/:id/rate', protect, rateTrip);

module.exports = router;
