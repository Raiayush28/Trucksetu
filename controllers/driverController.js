const bcrypt = require("bcryptjs");
const Driver = require("../models/Driver");

// Global Active Drivers Store for Geofencing
global.activeDrivers = global.activeDrivers || {};

// 🚛 Driver Registration
exports.driverRegister = async (req, res) => {
  try {
    const { name, phone, email, city, state, vehicle_type, vehicle_number, password } = req.body;

    if (!name || !phone || !city || !state || !vehicle_type || !vehicle_number || !password) {
      return res.status(400).json({ success: false, message: "All required text fields must be filled." });
    }

    if (!req.files || !req.files.profile_photo || !req.files.license_image || !req.files.rc_image) {
      return res.status(400).json({ 
        success: false, 
        message: "Profile Photo, License Image, and RC Image are required." 
      });
    }

    const existing = await Driver.findByPhone(phone);
    if (existing) {
      return res.status(400).json({ success: false, message: "Driver already registered with this mobile number." });
    }

    const profile_photo = `/uploads/drivers/${req.files.profile_photo[0].filename}`;
    const license_image = `/uploads/drivers/${req.files.license_image[0].filename}`;
    const rc_image = `/uploads/drivers/${req.files.rc_image[0].filename}`;
    const insurance_image = (req.files.insurance_image && req.files.insurance_image[0])
      ? `/uploads/drivers/${req.files.insurance_image[0].filename}` 
      : null;

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const driverId = await Driver.create({
      name, phone, email, city, state, vehicle_type, vehicle_number,
      profile_photo, license_image, rc_image, insurance_image,
      password: hashedPassword
    });

    return res.status(201).json({
      success: true,
      message: "Driver registered successfully! Pending approval.",
      driverId
    });

  } catch (error) {
    console.error("Driver Registration Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error during registration." });
  }
};

exports.registerDriver = exports.driverRegister;

// 📍 Driver Live GPS Location Sync
exports.updateLocation = async (req, res) => {
  try {
    const driverId = req.session?.user?.id || req.user?.id || req.body.driverId;
    const { lat, lng, socketId } = req.body;

    if (!driverId) {
      return res.status(401).json({ success: false, message: "Driver not authenticated." });
    }

    if (lat && lng) {
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lng);

      // In-Memory Store update
      global.activeDrivers[driverId] = {
        driverId,
        lat: parsedLat,
        lng: parsedLng,
        socketId: socketId || null,
        updatedAt: new Date()
      };

      await Driver.updateLocation(driverId, parsedLat, parsedLng);
    }

    return res.status(200).json({ success: true, message: "Location updated successfully." });
  } catch (error) {
    console.error("Error updating driver location:", error);
    return res.status(500).json({ success: false, message: "Server error while updating location." });
  }
};

// 👤 Fetch Logged-in Driver Profile & Earnings Data
exports.getDriverProfile = async (req, res) => {
  try {
    const driverId = req.session?.user?.id || req.user?.id;

    if (!driverId) {
      return res.status(401).json({ success: false, message: "Unauthorized. Please login again." });
    }

    const driverData = await Driver.getProfileWithStats(driverId);

    if (!driverData) {
      return res.status(404).json({ success: false, message: "Driver profile not found." });
    }

    return res.status(200).json({
      success: true,
      driver: driverData
    });
  } catch (error) {
    console.error("Error fetching driver profile:", error);
    return res.status(500).json({ success: false, message: "Server error while fetching profile." });
  }
};

// 🟢 Driver Online/Offline Status Toggle
exports.toggleOnlineStatus = async (req, res) => {
  try {
    const driverId = req.session?.user?.id || req.user?.id;
    const { is_online } = req.body;

    if (!driverId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const status = is_online ? 1 : 0;
    await Driver.setOnlineStatus(driverId, status);

    if (!status && global.activeDrivers[driverId]) {
      delete global.activeDrivers[driverId];
    }

    return res.status(200).json({ success: true, is_online: status });
  } catch (error) {
    console.error("Toggle online status error:", error);
    return res.status(500).json({ success: false, message: "Server error toggling online status." });
  }
};

// 🚛 Update Active Trip Status
exports.updateTripStatus = async (req, res) => {
  try {
    const driverId = req.session?.user?.id || req.user?.id;
    const { loadId, status } = req.body;

    if (!driverId) {
      return res.status(401).json({ success: false, message: "Unauthorized driver." });
    }

    if (!loadId || !status) {
      return res.status(400).json({ success: false, message: "Load ID and status are required." });
    }

    await Driver.updateTripStatus(loadId, driverId, status);

    const io = req.app.get("io");
    if (io) {
      io.emit("tripStatusUpdated", { loadId, status, driverId });
    }

    return res.status(200).json({ 
      success: true, 
      message: `Trip status updated to ${status}` 
    });
  } catch (error) {
    console.error("Trip status update error:", error);
    return res.status(500).json({ success: false, message: "Server error updating trip status." });
  }
};

// 🚚 Fetch Driver's Active Trip Details
exports.getActiveTrip = async (req, res) => {
  try {
    const driverId = req.session?.user?.id || req.user?.id;
    if (!driverId) {
      return res.status(401).json({ success: false, message: "Unauthorized driver access." });
    }

    const trip = await Driver.getActiveTrip(driverId);

    return res.status(200).json({ success: true, trip });
  } catch (error) {
    console.error("getActiveTrip Error:", error);
    return res.status(500).json({ success: false, message: "Server Error fetching active trip." });
  }
};