const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const uploadMiddleware = require("../middlewares/upload");
const { verifyAuth } = require("../middlewares/authMiddleware");

const uploadBrokerDocs = uploadMiddleware.uploadBrokerDocs || uploadMiddleware;

// Broker Auth Guard
const brokerAuthGuard = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === "broker") {
    req.user = req.session.user;
    return next();
  }
  if (typeof verifyAuth === "function") {
    return verifyAuth(req, res, next);
  }
  return res.status(401).json({ success: false, message: "Unauthorized. Broker login required." });
};

// ==================================================================
// 🤝 BROKER ROUTES
// ==================================================================

// Registration
if (typeof authController.registerBroker === "function") {
  router.post("/register-broker", uploadBrokerDocs, authController.registerBroker);
  router.post("/auth/register-broker", uploadBrokerDocs, authController.registerBroker);
}

// Dashboard Render
router.get("/broker-dashboard", brokerAuthGuard, (req, res) => {
  return res.render("pages/broker-dashboard", { user: req.session?.user || req.user });
});

module.exports = router;