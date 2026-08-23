const db = require("../config/db");

// 📐 Haversine Formula: Calculates distance in KM between two GPS coordinates
function calculateDistanceKM(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth Radius in KM
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

class Load {
  // Shipper ke saare loads with pending bids_count fetch karna
  static async getByShipperId(shipperId) {
    const [loads] = await db.query(
      `SELECT l.*, 
              COALESCE(COUNT(CASE WHEN LOWER(b.status) = 'pending' THEN 1 END), 0) AS bids_count
       FROM loads l
       LEFT JOIN bids b ON b.load_id = l.id
       WHERE l.shipper_id = ?
       GROUP BY l.id
       ORDER BY l.created_at DESC`,
      [shipperId]
    );
    return loads || [];
  }

  // Naya load create karna
  static async create(data) {
    const query = `
      INSERT INTO loads 
      (shipper_id, pickup_location, exact_pickup_address, pickup_lat, pickup_lng, drop_location, material_type, weight, truck_type, freight_price, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available')
    `;
    const [result] = await db.query(query, [
      data.shipperId,
      data.pickup_location,
      data.exact_pickup_address,
      data.pickup_lat,
      data.pickup_lng,
      data.drop_location,
      data.material_type,
      data.weight,
      data.truck_type,
      data.freight_price
    ]);
    return result.insertId;
  }

  // Load delete karna by ID and Shipper ID
  static async delete(loadId, shipperId) {
    const [existing] = await db.query(
      "SELECT id FROM loads WHERE id = ? AND shipper_id = ?",
      [loadId, shipperId]
    );

    if (!existing || existing.length === 0) {
      return false;
    }

    await db.query("DELETE FROM loads WHERE id = ? AND shipper_id = ?", [loadId, shipperId]);
    return true;
  }

  // Check if driver has an active trip
  static async checkDriverActiveTrip(driverId) {
    const [activeTrips] = await db.query(
      "SELECT id FROM loads WHERE driver_id = ? AND LOWER(status) IN ('booked', 'reached_pickup', 'in-transit')",
      [driverId]
    );
    return activeTrips && activeTrips.length > 0;
  }

  // Check if load is open for acceptance
  static async checkAvailableById(loadId) {
    const [existing] = await db.query(
      "SELECT * FROM loads WHERE id = ? AND (LOWER(status) = 'available' OR status IS NULL)", 
      [loadId]
    );
    return existing && existing.length > 0 ? existing[0] : null;
  }

  // Driver dwara load accept karna & baki pending bids auto-reject karna
  static async acceptByDriver(loadId, driverId) {
    await db.query(
      "UPDATE loads SET driver_id = ?, status = 'booked' WHERE id = ?", 
      [driverId, loadId]
    );

    try {
      await db.query(
        "UPDATE bids SET status = 'auto_rejected' WHERE driver_id = ? AND load_id != ? AND LOWER(status) = 'pending'",
        [driverId, loadId]
      );
    } catch (reqErr) {
      // Safe catch if bids table is structured differently
    }
  }

  // Drivers ke liye available loads fetch karna (Distance attachment ke sath)
  static async getAvailableForDrivers(lat, lng) {
    const [loads] = await db.query(
      "SELECT * FROM loads WHERE LOWER(status) = 'available' OR status IS NULL ORDER BY created_at DESC"
    );

    let formattedLoads = loads || [];

    if (lat && lng && formattedLoads.length > 0) {
      const dLat = parseFloat(lat);
      const dLng = parseFloat(lng);

      formattedLoads = formattedLoads.map(load => {
        if (load.pickup_lat && load.pickup_lng) {
          const dist = calculateDistanceKM(dLat, dLng, parseFloat(load.pickup_lat), parseFloat(load.pickup_lng));
          return { ...load, distanceKM: dist.toFixed(1) };
        }
        return load;
      });
    }

    return formattedLoads;
  }

  static calculateDistanceKM(lat1, lon1, lat2, lon2) {
    return calculateDistanceKM(lat1, lon1, lat2, lon2);
  }
}

module.exports = Load;