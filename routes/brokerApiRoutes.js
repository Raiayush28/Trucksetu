const express = require("express");
const router = express.Router();
const brokerController = require("../controllers/brokerController");

// 🔥 API ROUTES
router.post("/broker/register", brokerController.register);
router.post("/broker/login", brokerController.login);
router.get("/broker/logout", brokerController.logout);

module.exports = router;