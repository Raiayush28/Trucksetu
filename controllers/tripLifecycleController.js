const db = require("../config/db");
const Trip = require("../models/Trip");

// 🚛 Advanced Trip State Transition Engine
exports.updateTripLifecycle = async (req, res) => {
  const connection = await db.getConnection(); // MySQL Transaction for ACID Safety
  try {
    await connection.beginTransaction();

    const { load_id, next_status, otp, pod_image_url } = req.body;
    const userId = req.session?.user?.id || req.user?.id;
    const userRole = req.session?.user?.role || req.user?.role;

    // 1. Fetch current load state via Model with lock
    const load = await Trip.getLoadWithLock(connection, load_id);
    if (!load) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Freight order not found." });
    }

    // Valid state flow map
    const allowedTransitions = {
      booked: ["at_pickup"],
      at_pickup: ["loading"],
      loading: ["in_transit"],
      in_transit: ["at_drop"],
      at_drop: ["unloading"],
      unloading: ["completed"]
    };

    const currentStatus = load.status || "booked";

    if (!allowedTransitions[currentStatus] || !allowedTransitions[currentStatus].includes(next_status)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${currentStatus}' to '${next_status}'.`
      });
    }

    // 2. Security Checks
    if (next_status === "in_transit") {
      if (load.pickup_otp && load.pickup_otp !== otp) {
        await connection.rollback();
        return res.status(400).json({ success: false, message: "Invalid Pickup OTP. Verification failed." });
      }
    }

    if (next_status === "completed") {
      if (!pod_image_url && !load.pod_url) {
        await connection.rollback();
        return res.status(400).json({ success: false, message: "Digital Proof of Delivery (POD) photo is mandatory." });
      }
    }

    // 3. Update Status via Model
    await Trip.updateStatus(connection, load_id, next_status, pod_image_url);

    // 4. Record Audit Log via Model
    await Trip.createAuditLog(connection, {
      loadId: load_id,
      userId,
      userRole,
      previousStatus: currentStatus,
      newStatus: next_status
    });

    await connection.commit();

    // 5. Broadcast Socket Event
    const io = req.app.get("io");
    if (io) {
      io.emit(`trip_status_${load_id}`, { load_id, status: next_status });
    }

    return res.status(200).json({
      success: true,
      message: `Trip status updated to ${next_status.toUpperCase()} successfully.`,
      current_status: next_status
    });

  } catch (error) {
    await connection.rollback();
    console.error("Trip Lifecycle Error:", error);
    return res.status(500).json({ success: false, message: "Database transaction failed." });
  } finally {
    connection.release();
  }
};