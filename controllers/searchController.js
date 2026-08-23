// controllers/searchController.js
const SearchModel = require('../models/Search');

// =========================================================
// 1. PAGE RENDER CONTROLLERS (EJS Views Render Karne Ke Liye)
// =========================================================

/**
 * Render Find Truck Page (`views/pages/find-truck.ejs` ya `views/pages/find-trucks.ejs`)
 */
exports.renderFindTruckPage = async (req, res) => {
    try {
        const pickup = (req.query.pickup || req.query.pickupCity || '').trim();
        const materialType = (req.query.type || req.query.materialType || '').trim();

        let trucks = [];
        try {
            // Model se Trucks Fetch Karein
            trucks = await SearchModel.searchTrucks(pickup, materialType);
        } catch (dbErr) {
            console.error("Database error in searchTrucks (falling back to empty list):", dbErr);
            trucks = [];
        }

        const renderData = {
            trucks: Array.isArray(trucks) ? trucks : [],
            queryPickup: pickup,
            queryType: materialType,
            queryDrop: ''
        };

        // File name safe rendering (find-truck.ejs aur find-trucks.ejs dono support karega)
        res.render('pages/find-truck', renderData, (err, html) => {
            if (!err) {
                return res.send(html);
            }
            res.render('pages/find-trucks', renderData, (err2, html2) => {
                if (!err2) {
                    return res.send(html2);
                }
                console.error("EJS Render Error in find-truck:", err || err2);
                return res.status(500).send("<h3>Views Folder Error:</h3> <p><code>views/pages/find-truck.ejs</code> template nahi mila.</p>");
            });
        });

    } catch (error) {
        console.error("Fatal error in renderFindTruckPage:", error);
        res.status(500).send("Internal Server Error: " + error.message);
    }
};

/**
 * Render Find Load Page (`views/pages/find-load.ejs` ya `views/pages/find-loads.ejs`)
 */
exports.renderFindLoadPage = async (req, res) => {
    try {
        const pickup = (req.query.pickup || req.query.pickupCity || '').trim();
        const drop = (req.query.drop || req.query.dropCity || '').trim();
        const materialType = (req.query.type || req.query.materialType || '').trim();

        let loads = [];
        try {
            // Model se Loads Fetch Karein
            loads = await SearchModel.searchLoads(pickup, drop, materialType);
        } catch (dbErr) {
            console.error("Database error in searchLoads (falling back to empty list):", dbErr);
            loads = [];
        }

        const renderData = {
            loads: Array.isArray(loads) ? loads : [],
            queryPickup: pickup,
            queryDrop: drop,
            queryType: materialType
        };

        // File name safe rendering (find-loads.ejs aur find-load.ejs dono support karega)
        res.render('pages/find-loads', renderData, (err, html) => {
            if (!err) {
                return res.send(html);
            }
            res.render('pages/find-load', renderData, (err2, html2) => {
                if (!err2) {
                    return res.send(html2);
                }
                console.error("EJS Render Error in find-loads:", err || err2);
                return res.status(500).send("<h3>Views Folder Error:</h3> <p><code>views/pages/find-loads.ejs</code> ya <code>find-load.ejs</code> template nahi mila.</p>");
            });
        });

    } catch (error) {
        console.error("Fatal error in renderFindLoadPage:", error);
        res.status(500).send("Internal Server Error: " + error.message);
    }
};

// =========================================================
// 2. API CONTROLLERS (AJAX Data Requests Ke Liye)
// =========================================================

/**
 * Nearby Loads API Response
 */
exports.getNearbyLoads = async (req, res) => {
    try {
        const loads = await SearchModel.getNearbyLoads();
        const result = Array.isArray(loads) ? loads : [];
        return res.json(result);
    } catch (error) {
        console.error("Error in getNearbyLoads API:", error);
        return res.json([]);
    }
};

/**
 * Search Trucks & Loads API Response
 */
exports.searchTrucksAndLoads = async (req, res) => {
    try {
        const type = (req.query.type || 'load').toLowerCase();
        const pickup = (req.query.pickup || req.query.pickupCity || '').trim();
        const drop = (req.query.drop || req.query.dropCity || '').trim();
        const materialType = (req.query.materialType || req.query.truckType || '').trim();

        if (type === 'truck') {
            const trucks = await SearchModel.searchTrucks(pickup, materialType);
            return res.json(Array.isArray(trucks) ? trucks : []);
        } else {
            const loads = await SearchModel.searchLoads(pickup, drop, materialType);
            return res.json(Array.isArray(loads) ? loads : []);
        }

    } catch (error) {
        console.error("Error in searchTrucksAndLoads API:", error);
        return res.json([]);
    }
};