const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");

router.get("/dashboard-data", auth, (req, res) => {
  res.json({
    message: "Protected data",
    user: req.user,
  });
});

module.exports = router;