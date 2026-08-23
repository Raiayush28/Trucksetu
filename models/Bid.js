const db = require("../config/db");

class Bid {
  // Check if load is open for bidding
  static async checkLoadAvailable(loadId) {
    const [loads] = await db.query(
      "SELECT * FROM loads WHERE id = ? AND (LOWER(status) = 'available' OR status IS NULL)", 
      [loadId]
    );
    return loads && loads.length > 0 ? loads[0] : null;
  }

  // Driver: Submit or Upsert Bid
  static async upsert(loadId, driverId, bidAmount, remarks) {
    const [result] = await db.query(
      `INSERT INTO load_bids (load_id, driver_id, bid_amount, remarks, status) 
       VALUES (?, ?, ?, ?, 'pending') 
       ON DUPLICATE KEY UPDATE bid_amount = VALUES(bid_amount), remarks = VALUES(remarks), status = 'pending'`,
      [loadId, driverId, bidAmount, remarks || ""]
    );
    return result;
  }

  // Shipper: Fetch all bids for a specific load
  static async getByLoadId(loadId) {
    const [bids] = await db.query(
      `SELECT b.*, d.name as driver_name, d.phone as driver_phone, d.vehicle_number 
       FROM load_bids b 
       LEFT JOIN drivers d ON b.driver_id = d.id 
       WHERE b.load_id = ? 
       ORDER BY b.created_at DESC`,
      [loadId]
    );
    return bids || [];
  }

  // Shipper: Get Bid details for accept locking
  static async getBidWithLoadLock(connection, bidId) {
    const [bids] = await connection.query(
      `SELECT b.*, l.shipper_id, l.status as load_status 
       FROM load_bids b 
       JOIN loads l ON b.load_id = l.id 
       WHERE b.id = ? FOR UPDATE`,
      [bidId]
    );
    return bids && bids.length > 0 ? bids[0] : null;
  }

  // Shipper: Accept Bid Transaction Updates
  static async acceptBidTransaction(connection, bidId, loadId, driverId, bidAmount, pickupOtp) {
    // 1. Assign load to driver, set price, status & pickup OTP
    await connection.query(
      "UPDATE loads SET driver_id = ?, freight_price = ?, status = 'booked', pickup_otp = ? WHERE id = ?",
      [driverId, bidAmount, pickupOtp, loadId]
    );

    // 2. Mark this bid accepted and others rejected
    await connection.query("UPDATE load_bids SET status = 'accepted' WHERE id = ?", [bidId]);
    await connection.query("UPDATE load_bids SET status = 'rejected' WHERE load_id = ? AND id != ?", [loadId, bidId]);
  }

  // Driver: Verify Pickup OTP
  static async verifyPickupOtp(loadId, driverId, otp) {
    const [loads] = await db.query(
      "SELECT * FROM loads WHERE id = ? AND driver_id = ?", 
      [loadId, driverId]
    );

    if (!loads || loads.length === 0) {
      return { success: false, reason: "NOT_FOUND" };
    }

    const load = loads[0];
    if (load.pickup_otp !== otp) {
      return { success: false, reason: "INVALID_OTP" };
    }

    await db.query("UPDATE loads SET status = 'in-transit' WHERE id = ?", [loadId]);
    return { success: true, load };
  }

  // Driver: Upload POD & Complete Trip
  static async completeTripWithPOD(loadId, driverId, podUrl) {
    const [result] = await db.query(
      "UPDATE loads SET status = 'completed', pod_url = ? WHERE id = ? AND driver_id = ?",
      [podUrl, loadId, driverId]
    );
    return result.affectedRows > 0;
  }
}

module.exports = Bid;