// models/Search.js
const db = require('../config/db');

class SearchModel {
    // 1. Nearby Loads Query (Limit badha di gayi hai taaki saare loads dikhein)
    static async getNearbyLoads(limit = 50) {
        const [loads] = await db.query(
            "SELECT * FROM loads WHERE status = 'available' ORDER BY id DESC LIMIT ?",
            [limit]
        );
        return loads;
    }

    // 2. Search Trucks Query
    static async searchTrucks(pickupLocation, materialType) {
        let sql = "SELECT * FROM drivers WHERE 1=1";
        let params = [];

        if (pickupLocation && pickupLocation.trim() !== '') {
            sql += " AND current_location LIKE ?";
            params.push(`%${pickupLocation.trim()}%`);
        }

        if (materialType && materialType.trim() !== '') {
            sql += " AND truck_type LIKE ?";
            params.push(`%${materialType.trim()}%`);
        }

        sql += " ORDER BY id DESC LIMIT 50";

        const [trucks] = await db.query(sql, params);
        return trucks;
    }

    // 3. Search Loads Query (Saare matching loads fetch karne ke liye)
    static async searchLoads(pickupLocation, dropLocation, materialType) {
        let sql = "SELECT * FROM loads WHERE status = 'available'";
        let params = [];

        if (pickupLocation && pickupLocation.trim() !== '') {
            sql += " AND pickup_location LIKE ?";
            params.push(`%${pickupLocation.trim()}%`);
        }

        if (dropLocation && dropLocation.trim() !== '') {
            sql += " AND drop_location LIKE ?";
            params.push(`%${dropLocation.trim()}%`);
        }

        if (materialType && materialType.trim() !== '') {
            sql += " AND material_type LIKE ?";
            params.push(`%${materialType.trim()}%`);
        }

        sql += " ORDER BY id DESC LIMIT 50";

        const [loads] = await db.query(sql, params);
        return loads;
    }
}

module.exports = SearchModel;