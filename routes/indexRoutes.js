const express = require("express");
const router = express.Router();
const searchController = require("../controllers/searchController");

// Home Page
router.get("/", (req, res) => {
  res.render("pages/home");
});

// Driver Login Page
router.get("/driver-login", (req, res) => {
  res.render("pages/driver-login");
});

// Driver Register Page
router.get("/driver-register", (req, res) => {
  res.render("pages/driver-register");
});

// Dashboard Page (after login)
router.get("/dashboard", (req, res) => {
  res.render("pages/driver-dashboard");
});

// 🧑‍💼 Broker Login Page
router.get("/broker-login", (req, res) => {
  res.render("pages/broker-login");
});

// 🧑‍💼 Broker Register Page
router.get("/broker-register", (req, res) => {
  res.render("pages/broker-register");
});

// 🚛 Find Truck Pages (Navbar Links & Direct Access)
router.get("/find-truck", searchController.renderFindTruckPage);
router.get("/find-trucks", searchController.renderFindTruckPage);

// 📦 Find Load Pages (Navbar Links & Singular/Plural Aliases)
router.get("/find-load", searchController.renderFindLoadPage);
router.get("/find-loads", searchController.renderFindLoadPage);

// routes/indexRoutes.js ke end me add karein
router.get('/admin-login', (req, res) => {
    res.redirect('/admin/login');
});

module.exports = router;