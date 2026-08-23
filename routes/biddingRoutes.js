const express = require("express");
const router = express.Router();
const biddingController = require("../controllers/biddingController");
const uploadMiddleware = require("../middlewares/upload");

const uploadPOD = uploadMiddleware?.uploadPOD || uploadMiddleware?.uploadDriverDocs || uploadMiddleware || ((req, res, next) => next());

// 🏷️ Freight Bidding Endpoints
router.post("/api/bids/submit", biddingController.submitBid);
router.get("/api/bids/load/:load_id", biddingController.getLoadBids);
router.post("/api/bids/accept", biddingController.acceptBid);

// 🚛 Trip Lifecycle (OTP & POD Verification)
router.post("/api/trip/verify-otp", biddingController.verifyPickupOtp);
router.post("/api/trip/upload-pod", uploadPOD, biddingController.uploadPODAndComplete);

module.exports = router;