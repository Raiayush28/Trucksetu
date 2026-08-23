const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");

// Safe Fallback Wrapper Function
const handleLoginRequest = (req, res, next) => {
  if (typeof authController?.loginUnified === "function") {
    return authController.loginUnified(req, res, next);
  }
  if (typeof authController?.login === "function") {
    return authController.login(req, res, next);
  }
  return res.status(500).json({ success: false, message: "Login controller function is missing." });
};

const handleLogoutRequest = (req, res, next) => {
  if (typeof authController?.logout === "function") {
    return authController.logout(req, res, next);
  }
  if (req.session) {
    req.session.destroy();
  }
  return res.status(200).json({ success: true, message: "Logged out." });
};

// ==================================================================
// 🔑 AUTHENTICATION ROUTES
// ==================================================================

router.post("/login", handleLoginRequest);
router.post("/auth/login", handleLoginRequest);
router.post("/api/auth/login", handleLoginRequest);

router.post("/logout", handleLogoutRequest);

module.exports = router;