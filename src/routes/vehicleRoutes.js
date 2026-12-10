const express = require('express');
const router = express.Router();
const { getVehicles, getVehicleById, createVehicle, getMyVehicles, updateVehicleCalendar } = require('../controllers/vehicleController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', getVehicles);
router.get('/my/list', protect, authorizeRoles('owner', 'admin'), getMyVehicles);
router.get('/:id', getVehicleById);
router.post('/', protect, authorizeRoles('owner', 'admin'), createVehicle);
router.put('/:id/calendar', protect, authorizeRoles('owner', 'admin'), updateVehicleCalendar);

module.exports = router;
