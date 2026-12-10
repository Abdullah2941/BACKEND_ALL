const express = require('express');
const router = express.Router();
const {
  getAdminOverview, verifyVehicle, addBlockedPlate, unblockPlate,
  updateUserByAdmin, deleteVehicle, seedDemoData,
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.post('/seed', seedDemoData);
router.get('/overview', protect, authorizeRoles('admin'), getAdminOverview);
router.put('/vehicles/:id/verify', protect, authorizeRoles('admin'), verifyVehicle);
router.delete('/vehicles/:id', protect, authorizeRoles('admin'), deleteVehicle);
router.post('/blocked-plates', protect, authorizeRoles('admin'), addBlockedPlate);
router.delete('/blocked-plates/:id', protect, authorizeRoles('admin'), unblockPlate);
router.put('/users/:id', protect, authorizeRoles('admin'), updateUserByAdmin);

module.exports = router;
