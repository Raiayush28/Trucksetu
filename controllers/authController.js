const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// 🔑 Universal Multi-Role Login Handler (Driver, Shipper, Broker)
exports.loginUnified = async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide both mobile number and password."
      });
    }

    // Model se User details fetch karein
    const account = await User.findByPhone(phone);

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "No account found registered with this mobile number."
      });
    }

    const { user: userFound, role, dashboardUrl } = account;

    // Password Verification
    let isMatch = false;
    if (userFound.password && (userFound.password.startsWith("$2b$") || userFound.password.startsWith("$2a$"))) {
      isMatch = await bcrypt.compare(password, userFound.password);
    } else {
      isMatch = (password === userFound.password);
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password. Please try again."
      });
    }

    const userName = userFound.name || userFound.company_name || userFound.owner_name;

    // Generate JWT Token
    const token = jwt.sign(
      { id: userFound.id, phone: userFound.phone, role, name: userName },
      process.env.JWT_SECRET || "secret123",
      { expiresIn: "365d" }
    );

    // Populate Session
    req.session.user = {
      id: userFound.id,
      name: userName,
      phone: userFound.phone,
      role
    };

    // 🌟 1 Year Persistent Expiry
    const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
    req.session.cookie.maxAge = ONE_YEAR_MS;

    // Force Session Save
    req.session.save((err) => {
      if (err) {
        console.error("Session Save Error:", err);
        return res.status(500).json({ success: false, message: "Failed to persist login session." });
      }

      return res.status(200).json({
        success: true,
        message: "Login successful!",
        token,
        role,
        redirectUrl: dashboardUrl,
        user: req.session.user
      });
    });

  } catch (error) {
    console.error("Unified Login Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server authentication error."
    });
  }
};

exports.login = exports.loginUnified;

// 🚪 Logout Handler (Clears Session & Cookie Completely)
exports.logout = (req, res) => {
  if (req.session) {
    req.session.destroy((err) => {
      if (err) {
        console.error("Logout Error:", err);
        return res.status(500).json({ success: false, message: "Unable to log out." });
      }

      // Clear session cookie dynamically
      res.clearCookie("trucksetu_sid");
      res.clearCookie("trucksetu.sid");
      res.clearCookie("connect.sid");

      return res.json({
        success: true,
        message: "Logged out successfully.",
        redirectUrl: "/login"
      });
    });
  } else {
    return res.json({ success: true, message: "Logged out successfully.", redirectUrl: "/login" });
  }
};