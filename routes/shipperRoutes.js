const express = require("express");
const router = express.Router();

const shipperController = require("../controllers/shipperController");
const uploadMiddleware = require("../middlewares/upload");
const { isShipper, verifyAuth } = require("../middlewares/authMiddleware");

const uploadShipperDocs = uploadMiddleware.uploadShipperDocs || uploadMiddleware;

// Shipper Auth Guard
const shipperAuthGuard = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === "shipper") {
    req.user = req.session.user;
    return next();
  }
  if (typeof verifyAuth === "function") {
    return verifyAuth(req, res, next);
  }
  return res.status(401).json({ success: false, message: "Unauthorized. Shipper login required." });
};

// Shipper Registration
router.post("/register-shipper", uploadShipperDocs, shipperController.shipperRegister);
router.post("/auth/register-shipper", uploadShipperDocs, shipperController.shipperRegister);

// Shipper Dashboard View
router.get("/shipper-dashboard", shipperAuthGuard, shipperController.getDashboardPage);

module.exports = router;