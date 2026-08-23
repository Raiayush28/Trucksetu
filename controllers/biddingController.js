const db = require("../config/db");
const Bid = require("../models/Bid");

// 🏷️ Driver: Submit custom freight bid quote
exports.submitBid = async (req, res) => {
  try {
    const driverId = req.session?.user?.id || req.user?.id;
    const { load_id, bid_amount, remarks } = req.body;

    if (!driverId) {
      return res.status(401).json({ success: false, message: "Unauthorized driver login." });
    }

    if (!load_id || !bid_amount) {
      return res.status(400).json({ success: false, message: "Load ID and Bid Amount are required." });
    }

    // Model method call
    const load = await Bid.checkLoadAvailable(load_id);
    if (!load) {
      return res.status(400).json({ success: false, message: "This freight load is no longer open for bidding." });
    }

    // Insert or Update Bid
    await Bid.upsert(load_id, driverId, bid_amount, remarks);

    // Realtime Socket Notification to Shipper
    const io = req.app.get("io");
    if (io) {
      io.emit(`shipper_bids_${load.shipper_id}`, {
        load_id,
        driver_id: driverId,
        bid_amount,
        remarks
      });
      // Trigger new bid alert badge for Shipper
      io.to(`shipper_${load.shipper_id}`).emit("newBidReceived", { load_id, driver_id: driverId });
      io.emit("newBidReceived", { load_id, driver_id: driverId });
    }

    return res.status(200).json({
      success: true,
      message: "Aapka custom rate proposal shipper ko bhej diya gaya hai!"
    });
  } catch (err) {
    console.error("Submit Bid Error:", err);
    return res.status(500).json({ success: false, message: "Server error while submitting bid." });
  }
};

// 📦 Shipper: Fetch all bids received for a specific load
exports.getLoadBids = async (req, res) => {
  try {
    const { load_id } = req.params;
    const bids = await Bid.getByLoadId(load_id);

    return res.status(200).json({ success: true, bids });
  } catch (err) {
    console.error("Fetch Bids Error:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch bids." });
  }
};

// 🤝 Shipper: Accept Driver Bid Quote & Generate Pickup OTP
exports.acceptBid = async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const shipperId = req.session?.user?.id || req.user?.id;
    const { bid_id } = req.body;

    if (!shipperId) {
      await connection.rollback();
      return res.status(401).json({ success: false, message: "Unauthorized shipper login." });
    }

    const bid = await Bid.getBidWithLoadLock(connection, bid_id);

    if (!bid) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Bid not found." });
    }

    if (bid.shipper_id !== shipperId) {
      await connection.rollback();
      return res.status(403).json({ success: false, message: "Unauthorized operation." });
    }

    if (bid.load_status !== "available" && bid.load_status !== null) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: "Load is already assigned to another driver." });
    }

    // Generate 4-Digit Pickup OTP
    const pickupOtp = Math.floor(1000 + Math.random() * 9000).toString();

    // Perform DB Updates in transaction
    await Bid.acceptBidTransaction(connection, bid_id, bid.load_id, bid.driver_id, bid.bid_amount, pickupOtp);

    await connection.commit();

    // WebSockets Broadcast
    const io = req.app.get("io");
    if (io) {
      io.emit("loadBooked", { loadId: bid.load_id, driverId: bid.driver_id });
      io.emit(`driver_bid_accepted_${bid.driver_id}`, { load_id: bid.load_id, pickupOtp });
    }

    return res.status(200).json({
      success: true,
      message: "Bid accept ho gaya hai! Pickup OTP generate ho chuka hai.",
      pickup_otp: pickupOtp
    });
  } catch (err) {
    await connection.rollback();
    console.error("Accept Bid Error:", err);
    return res.status(500).json({ success: false, message: "Server error accepting bid." });
  } finally {
    connection.release();
  }
};

// 🔒 Driver: Verify Shipper's Pickup OTP to Start Trip
exports.verifyPickupOtp = async (req, res) => {
  try {
    const driverId = req.session?.user?.id || req.user?.id;
    const { load_id, otp } = req.body;

    const result = await Bid.verifyPickupOtp(load_id, driverId, otp);

    if (!result.success) {
      if (result.reason === "NOT_FOUND") {
        return res.status(404).json({ success: false, message: "Active trip load not found." });
      }
      if (result.reason === "INVALID_OTP") {
        return res.status(400).json({ success: false, message: "⚠️ Incorrect Pickup OTP! Verification failed." });
      }
    }

    const io = req.app.get("io");
    if (io) {
      io.emit(`trip_status_${load_id}`, { load_id, status: "in-transit" });
    }

    return res.status(200).json({
      success: true,
      message: "✅ Pickup OTP verified! Trip status changed to IN-TRANSIT."
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Server error verifying OTP." });
  }
};

// 📸 Driver: Upload Proof of Delivery (POD) & Complete Trip
exports.uploadPODAndComplete = async (req, res) => {
  try {
    const driverId = req.session?.user?.id || req.user?.id;
    const { load_id } = req.body;
    const podFile = req.file;

    if (!podFile) {
      return res.status(400).json({ success: false, message: "Digital POD photo attachment is required." });
    }

    const podUrl = `/uploads/${podFile.filename}`;

    const isUpdated = await Bid.completeTripWithPOD(load_id, driverId, podUrl);

    if (!isUpdated) {
      return res.status(404).json({ success: false, message: "Failed to update trip completion." });
    }

    const io = req.app.get("io");
    if (io) {
      io.emit(`trip_status_${load_id}`, { load_id, status: "completed", podUrl });
    }

    return res.status(200).json({
      success: true,
      message: "🎉 Digital POD uploaded! Trip marked as COMPLETED successfully.",
      podUrl
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to upload POD photo." });
  }
};