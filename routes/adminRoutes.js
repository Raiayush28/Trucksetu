// routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

// 🌐 Auth & Core
router.get('/login', adminController.renderLoginPage);
router.post('/login', adminController.handleLogin);
router.get('/logout', adminController.handleLogout);
router.get('/dashboard', adminController.renderDashboardPage);

// 🛠️ Load Actions
router.delete('/loads/:id', adminController.deleteLoad);
router.put('/loads/:id', adminController.updateLoad);

// 🪪 Driver KYC Actions
router.put('/drivers/:id/status', adminController.updateDriverStatus);

// routes/adminRoutes.js me add karein
router.get('/drivers/:id', adminController.getDriverDetails);

// Default Redirect
router.get('/', (req, res) => res.redirect('/admin/login'));

module.exports = router;