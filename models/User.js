const db = require("../config/db");

class User {
  // Mobile number ke basis par user search karein (Shipper, Driver, Broker)
  static async findByPhone(phone) {
    // 1. Check in SHIPPERS Table
    const [shippers] = await db.query("SELECT * FROM shippers WHERE phone = ?", [phone]);
    if (shippers && shippers.length > 0) {
      return {
        user: shippers[0],
        role: "shipper",
        dashboardUrl: "/shipper-dashboard"
      };
    }

    // 2. Check in DRIVERS Table
    const [drivers] = await db.query("SELECT * FROM drivers WHERE phone = ?", [phone]);
    if (drivers && drivers.length > 0) {
      return {
        user: drivers[0],
        role: "driver",
        dashboardUrl: "/driver-dashboard"
      };
    }

    // 3. Check in BROKERS Table
    const [brokers] = await db.query("SELECT * FROM brokers WHERE phone = ?", [phone]);
    if (brokers && brokers.length > 0) {
      return {
        user: brokers[0],
        role: "broker",
        dashboardUrl: "/broker-dashboard"
      };
    }

    return null;
  }
}

module.exports = User;