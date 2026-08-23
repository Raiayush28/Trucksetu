// controllers/adminController.js
const AdminModel = require('../models/Admin');

/**
 * 1. Render Login Page
 */
exports.renderLoginPage = (req, res) => {
    if (req.session && req.session.admin) {
        return res.redirect('/admin/dashboard');
    }
    res.render('admin/login', { error: null });
};

/**
 * 2. Handle Login Submission
 */
exports.handleLogin = async (req, res) => {
    try {
        const { username, password } = req.body;
        const isValid = await AdminModel.validateCredentials(username, password);

        if (isValid) {
            if (req.session) {
                req.session.admin = { 
                    username: username || 'admin', 
                    role: 'superadmin' 
                };
            }
            return res.redirect('/admin/dashboard');
        } else {
            return res.render('admin/login', { error: 'Galat Username ya Password hai!' });
        }
    } catch (error) {
        console.error("Login controller error:", error);
        return res.render('admin/login', { error: 'Server error. Dobara try karein.' });
    }
};

/**
 * 3. Render Unified Admin Dashboard
 */
exports.renderDashboardPage = async (req, res) => {
    try {
        const [stats, loads, drivers] = await Promise.all([
            AdminModel.getPlatformStats(),
            AdminModel.getAllLoads(),
            AdminModel.getAllDrivers()
        ]);

        // Fallback guarantee taaki EJS me undefined error na aaye
        const currentAdmin = (req.session && req.session.admin) 
            ? req.session.admin 
            : { username: 'SuperAdmin', role: 'superadmin' };

        res.render('admin/dashboard', {
            admin: currentAdmin,
            stats: stats || { totalLoads: 0, totalDrivers: 0, verifiedDrivers: 0, activeDeals: 0 },
            loads: Array.isArray(loads) ? loads : [],
            drivers: Array.isArray(drivers) ? drivers : []
        });
    } catch (error) {
        console.error("Dashboard render error:", error);
        res.render('admin/dashboard', {
            admin: { username: 'SuperAdmin', role: 'superadmin' },
            stats: { totalLoads: 0, totalDrivers: 0, verifiedDrivers: 0, activeDeals: 0 },
            loads: [],
            drivers: []
        });
    }
};

/**
 * 4. API / Route: Delete Load
 */
exports.deleteLoad = async (req, res) => {
    try {
        const { id } = req.params;
        await AdminModel.deleteLoadById(id);
        return res.json({ success: true, message: "Load successfully deleted" });
    } catch (error) {
        console.error("Delete load error:", error);
        return res.status(500).json({ success: false, message: "Failed to delete load" });
    }
};

/**
 * 5. API / Route: Update Load Price
 */
exports.updateLoad = async (req, res) => {
    try {
        const { id } = req.params;
        const { price } = req.body;
        await AdminModel.updateLoadPrice(id, price);
        return res.json({ success: true, message: "Price updated" });
    } catch (error) {
        console.error("Update load error:", error);
        return res.status(500).json({ success: false, message: "Failed to update load" });
    }
};

/**
 * 6. API / Route: Update Driver KYC Status (Approve / Suspend)
 */
exports.updateDriverStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body; // 'active' | 'suspended' | 'pending'
        await AdminModel.updateDriverStatus(id, status);
        return res.json({ success: true, message: `Driver status changed to ${status}` });
    } catch (error) {
        console.error("Driver status update error:", error);
        return res.status(500).json({ success: false, message: "Failed to update driver status" });
    }
};

// 🔍 Fetch Single Driver Detail JSON for Modal
exports.getDriverDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const driver = await AdminModel.getDriverById(id);

        if (!driver) {
            return res.status(404).json({ success: false, message: "Driver not found" });
        }

        return res.json({ success: true, driver });
    } catch (error) {
        console.error("Driver fetch error:", error);
        return res.status(500).json({ success: false, message: "Server error fetching driver" });
    }
};

/**
 * 7. Logout
 */
exports.handleLogout = (req, res) => {
    if (req.session) {
        req.session.destroy(() => {
            res.redirect('/admin/login');
        });
    } else {
        res.redirect('/admin/login');
    }
};