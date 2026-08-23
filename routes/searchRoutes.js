// routes/searchRoutes.js
const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');

// =========================================================
// 🌐 1. HTML VIEW PAGES (Direct & API Prefix Fallback)
// =========================================================

// Find Truck View Pages
router.get('/find-truck', searchController.renderFindTruckPage);
router.get('/find-trucks', searchController.renderFindTruckPage);

// Find Load View Pages (Singular & Plural support)
router.get('/find-loads', searchController.renderFindLoadPage);
router.get('/find-load', searchController.renderFindLoadPage);

// =========================================================
// 📡 2. API ENDPOINTS (AJAX / Fetch Calls)
// =========================================================

// Nearby Loads API (Support both /loads/nearby and /api/loads/nearby)
router.get('/loads/nearby', searchController.getNearbyLoads);
router.get('/api/loads/nearby', searchController.getNearbyLoads);

// Search API (Support both /search and /api/search)
router.get('/search', searchController.searchTrucksAndLoads);
router.get('/api/search', searchController.searchTrucksAndLoads);

module.exports = router;