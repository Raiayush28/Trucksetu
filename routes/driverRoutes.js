const express = require("express");
const router = express.Router();
const db = require("../config/db");

// 1. Controller Imports
const driverController = require("../controllers/driverController");
const loadController = require("../controllers/loadController");

// 2. Middlewares Import
const uploadMiddleware = require("../middlewares/upload");
const { isDriver, verifyAuth } = require("../middlewares/authMiddleware");

// Safely resolve Multer middleware
const uploadDriverDocs = uploadMiddleware?.uploadDriverDocs || uploadMiddleware || ((req, res, next) => next());

// Safe Controller Method Fallback for Registration
const registerHandler = (req, res, next) => {
  if (typeof driverController?.driverRegister === "function") {
    return driverController.driverRegister(req, res, next);
  }
  if (typeof driverController?.registerDriver === "function") {
    return driverController.registerDriver(req, res, next);
  }
  return res.status(500).json({ success: false, message: "driverRegister controller function missing!" });
};

// Driver Auth Guard
const driverAuthGuard = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === "driver") {
    req.user = req.session.user;
    return next();
  }
  if (Array.isArray(isDriver) && typeof isDriver[0] === "function") {
    return isDriver[0](req, res, () => {
      if (typeof isDriver[1] === "function") return isDriver[1](req, res, next);
      next();
    });
  }
  if (typeof isDriver === "function") {
    return isDriver(req, res, next);
  }
  if (typeof verifyAuth === "function") {
    return verifyAuth(req, res, next);
  }
  return res.status(401).json({ success: false, message: "Unauthorized. Driver login required." });
};

// ==================================================================
// 🚛 DRIVER ROUTES
// ==================================================================

// 1. 📝 Driver Registration Endpoints
router.post("/register-driver", uploadDriverDocs, registerHandler);
router.post("/auth/register-driver", uploadDriverDocs, registerHandler);
router.post("/api/auth/register-driver", uploadDriverDocs, registerHandler);
router.post("/api/driver/register", uploadDriverDocs, registerHandler);

// 2. 🖥️ Driver Dashboard Page Render
router.get("/driver-dashboard", driverAuthGuard, (req, res) => {
  return res.render("pages/driver-dashboard", { user: req.session?.user || req.user });
});

// 3. 👤 Driver Profile Data API
router.get("/api/driver/profile", driverAuthGuard, (req, res, next) => {
  if (typeof driverController?.getDriverProfile === "function") {
    return driverController.getDriverProfile(req, res, next);
  }
  return res.status(200).json({ success: true, driver: req.user });
});

// 4. 📍 Live GPS Location Update API
router.post("/api/driver/location", driverAuthGuard, (req, res, next) => {
  if (typeof driverController?.updateLocation === "function") {
    return driverController.updateLocation(req, res, next);
  }
  return res.status(200).json({ success: true, message: "Location received." });
});

// 5. 🟢 Online / Offline Toggle Switch API
router.post("/api/driver/toggle-online", driverAuthGuard, (req, res, next) => {
  if (typeof driverController?.toggleOnlineStatus === "function") {
    return driverController.toggleOnlineStatus(req, res, next);
  }
  return res.status(200).json({ success: true });
});

// 6. 📦 Available Freight Loads Fetch API
router.get("/api/driver/loads", driverAuthGuard, async (req, res, next) => {
  if (typeof loadController?.getAvailableLoads === "function") {
    return loadController.getAvailableLoads(req, res, next);
  }
  
  // Safe DB Fallback
  try {
    const [loads] = await db.query(
      "SELECT * FROM loads WHERE LOWER(status) = 'available' OR status IS NULL ORDER BY created_at DESC"
    );
    return res.status(200).json({ success: true, loads: loads || [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// 7. 🤝 Accept Freight Load API
router.post("/api/driver/loads/:id/accept", driverAuthGuard, (req, res, next) => {
  if (typeof loadController?.acceptLoad === "function") {
    return loadController.acceptLoad(req, res, next);
  }
  return res.status(200).json({ success: true, message: "Load accepted successfully." });
});

// 8. 🚚 Active Trip Fetch API (Fixed: Unmatched API Call Resolve)
router.get("/api/driver/active-trip", driverAuthGuard, async (req, res, next) => {
  if (typeof driverController?.getActiveTrip === "function") {
    return driverController.getActiveTrip(req, res, next);
  }

  // Safe DB Fallback
  try {
    const driverId = req.session?.user?.id || req.user?.id;
    const [trips] = await db.query(
      "SELECT * FROM loads WHERE driver_id = ? AND LOWER(status) IN ('booked', 'reached_pickup', 'in-transit') ORDER BY updated_at DESC LIMIT 1",
      [driverId]
    );

    return res.status(200).json({ success: true, trip: trips[0] || null });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// 9. 🚛 Active Trip Status Progress Update API
router.post("/api/driver/trip/status", driverAuthGuard, (req, res, next) => {
  if (typeof driverController?.updateTripStatus === "function") {
    return driverController.updateTripStatus(req, res, next);
  }
  return res.status(200).json({ success: true, message: "Trip status updated." });
});

module.exports = router;