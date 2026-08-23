const express = require("express");
const router = express.Router();

const loadController = require("../controllers/loadController");
const { isShipper, verifyAuth } = require("../middlewares/authMiddleware");

// Auth Guard for Loads
const authGuard = (req, res, next) => {
  if (req.session && req.session.user) {
    req.user = req.session.user;
    return next();
  }
  if (typeof verifyAuth === "function") {
    return verifyAuth(req, res, next);
  }
  return res.status(401).json({ success: false, message: "Unauthorized. Please login again." });
};

// ==================================================================
// 📦 LOAD API ROUTES
// ==================================================================

// Fetch loads API
router.get("/api/shipper/loads", authGuard, loadController.getMyLoads);

// Post new load API
router.post("/api/shipper/loads", authGuard, loadController.createLoad);

// 🗑️ Delete load API
router.delete("/api/shipper/loads/:id", authGuard, loadController.deleteLoad);

module.exports = router;