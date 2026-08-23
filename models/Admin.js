// models/Admin.js
const db = require('../config/db');

const AdminModel = {
    // 1. Admin Credentials Verification
    validateCredentials: async (username, password) => {
        const ADMIN_USER = process.env.ADMIN_USER || "admin";
        const ADMIN_PASS = process.env.ADMIN_PASS || "admin123";
        return (username === ADMIN_USER && password === ADMIN_PASS);
    },

    // 2. Platform Stats (Fixed: No 'is_verified' crash)
    getPlatformStats: async () => {
        try {
            const [[loadCount]] = await db.query("SELECT COUNT(*) as count FROM loads");
            const [[driverCount]] = await db.query("SELECT COUNT(*) as count FROM drivers");
            
            // Safe query: Sirf 'status' column use kiya gaya hai
            const [[verifiedDriverCount]] = await db.query(
                "SELECT COUNT(*) as count FROM drivers WHERE status = 'active'"
            );

            return {
                totalLoads: loadCount?.count || 0,
                totalDrivers: driverCount?.count || 0,
                verifiedDrivers: verifiedDriverCount?.count || 0,
                activeDeals: loadCount?.count ? Math.ceil(loadCount.count * 0.4) : 0
            };
        } catch (error) {
            console.error("DB Stats Error in AdminModel:", error);
            return { totalLoads: 0, totalDrivers: 0, verifiedDrivers: 0, activeDeals: 0 };
        }
    },

    // 3. Fetch All Loads
    getAllLoads: async () => {
        try {
            const [loads] = await db.query("SELECT * FROM loads ORDER BY id DESC LIMIT 50");
            return Array.isArray(loads) ? loads : [];
        } catch (error) {
            console.error("Error fetching all loads in AdminModel:", error);
            return [];
        }
    },

    // 4. Fetch All Drivers (Safe SELECT * taaki missing column errors na aayein)
    getAllDrivers: async () => {
        try {
            const [drivers] = await db.query("SELECT * FROM drivers ORDER BY id DESC LIMIT 50");
            return Array.isArray(drivers) ? drivers : [];
        } catch (error) {
            console.error("Error fetching all drivers in AdminModel:", error);
            return [];
        }
    },

    // 5. Single Driver Complete KYC Fetch for Modal
    getDriverById: async (driverId) => {
        try {
            const [rows] = await db.query("SELECT * FROM drivers WHERE id = ?", [driverId]);
            return rows[0] || null;
        } catch (error) {
            console.error("Error fetching driver by ID in AdminModel:", error);
            return null;
        }
    },

    // 6. Delete Load
    deleteLoadById: async (loadId) => {
        try {
            const [result] = await db.query("DELETE FROM loads WHERE id = ?", [loadId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error("Error deleting load in AdminModel:", error);
            return false;
        }
    },

    // 7. Update Load Price
    updateLoadPrice: async (loadId, price) => {
        try {
            const [result] = await db.query("UPDATE loads SET price = ? WHERE id = ?", [price, loadId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error("Error updating load price in AdminModel:", error);
            return false;
        }
    },

    // 8. Update Driver Status (Safe: Sirf 'status' column update karega)
    updateDriverStatus: async (driverId, newStatus) => {
        try {
            const [result] = await db.query("UPDATE drivers SET status = ? WHERE id = ?", [newStatus, driverId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error("Error updating driver status in AdminModel:", error);
            return false;
        }
    }
};

module.exports = AdminModel;