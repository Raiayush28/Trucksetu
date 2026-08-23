const db = require("../config/db");

class Driver {
  // Check if driver exists by phone
  static async findByPhone(phone) {
    const [rows] = await db.query("SELECT id FROM drivers WHERE phone = ?", [phone]);
    return rows && rows.length > 0 ? rows[0] : null;
  }

  // Create new driver record
  static async create(data) {
    const query = `
      INSERT INTO drivers 
      (name, phone, email, city, state, vehicle_type, vehicle_number, profile_photo, license_image, rc_image, insurance_image, password, status, is_online) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0)
    `;
    const values = [
      data.name, data.phone, data.email || null, data.city, data.state, 
      data.vehicle_type, data.vehicle_number, data.profile_photo, 
      data.license_image, data.rc_image, data.insurance_image, data.password
    ];
    const [result] = await db.query(query, values);
    return result.insertId;
  }

  // Update Live GPS Location
  static async updateLocation(driverId, lat, lng) {
    try {
      await db.query(
        "UPDATE drivers SET current_lat = ?, current_lng = ?, is_online = 1 WHERE id = ?",
        [lat, lng, driverId]
      );
    } catch (dbErr) {
      await db.query("UPDATE drivers SET is_online = 1 WHERE id = ?", [driverId]);
    }
  }

  // Get Driver Profile with Earnings & Trip Analytics
  static async getProfileWithStats(driverId) {
    const [rows] = await db.query(
      "SELECT id, name, phone, email, city, state, vehicle_type AS vehicleType, vehicle_number AS vehicleNumber, profile_photo AS profilePhoto, is_online AS online FROM drivers WHERE id = ?",
      [driverId]
    );

    if (!rows || rows.length === 0) return null;

    const [tripStats] = await db.query(`
      SELECT 
        COUNT(*) AS totalTrips,
        COALESCE(SUM(freight_price), 0) AS totalEarning,
        COALESCE(SUM(CASE WHEN DATE(created_at) = CURDATE() THEN freight_price ELSE 0 END), 0) AS todayEarning,
        COALESCE(SUM(CASE WHEN YEARWEEK(created_at, 1) = YEARWEEK(CURDATE(), 1) THEN freight_price ELSE 0 END), 0) AS weeklyEarning,
        COALESCE(SUM(CASE WHEN MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE()) THEN freight_price ELSE 0 END), 0) AS monthlyEarning
      FROM loads 
      WHERE driver_id = ? AND status = 'completed'
    `, [driverId]);

    return {
      ...rows[0],
      rating: rows[0].rating || "5.0",
      todayEarning: tripStats[0]?.todayEarning || 0,
      weeklyEarning: tripStats[0]?.weeklyEarning || 0,
      monthlyEarning: tripStats[0]?.monthlyEarning || 0,
      totalEarning: tripStats[0]?.totalEarning || 0,
      totalTrips: tripStats[0]?.totalTrips || 0
    };
  }

  // Toggle Online / Offline Status
  static async setOnlineStatus(driverId, status) {
    await db.query("UPDATE drivers SET is_online = ? WHERE id = ?", [status, driverId]);
  }

  // Update Trip Status for Load
  static async updateTripStatus(loadId, driverId, status) {
    const [result] = await db.query(
      "UPDATE loads SET status = ? WHERE id = ? AND driver_id = ?",
      [status, loadId, driverId]
    );
    return result.affectedRows > 0;
  }

  // Get Active Trip Details with Shipper Phone
  static async getActiveTrip(driverId) {
    const [trips] = await db.query(
      `SELECT l.*, 
              s.name AS shipper_name, 
              s.phone AS shipper_phone 
       FROM loads l 
       LEFT JOIN shippers s ON l.shipper_id = s.id 
       WHERE l.driver_id = ? AND LOWER(l.status) IN ('booked', 'reached_pickup', 'in-transit') 
       ORDER BY l.updated_at DESC LIMIT 1`,
      [driverId]
    );
    return trips && trips.length > 0 ? trips[0] : null;
  }
}

module.exports = Driver;