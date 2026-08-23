const Load = require("../models/Load");

// 📡 Fetch All Loads Posted By Logged-in Shipper
exports.getMyLoads = async (req, res) => {
  try {
    const shipperId = req.session?.user?.id || req.user?.id;

    if (!shipperId) {
      return res.status(401).json({ success: false, message: "Unauthorized. Please login again." });
    }

    const loads = await Load.getByShipperId(shipperId);

    return res.status(200).json({
      success: true,
      loads
    });
  } catch (error) {
    console.error("Error fetching shipper loads:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch loads from database."
    });
  }
};

exports.getShipperLoads = exports.getMyLoads;

// ➕ Create / Post New Freight Load (Targeted to Nearby 50 KM Drivers)
exports.createLoad = async (req, res) => {
  try {
    const shipperId = req.session?.user?.id || req.user?.id;

    if (!shipperId) {
      return res.status(401).json({ success: false, message: "Unauthorized. Please login again." });
    }

    const { 
      pickup_location, 
      exact_pickup_address, 
      pickup_lat, 
      pickup_lng, 
      drop_location, 
      material_type, 
      weight, 
      truck_type, 
      freight_price 
    } = req.body;

    if (!pickup_location || !drop_location || !material_type || !weight || !truck_type || !freight_price) {
      return res.status(400).json({
        success: false,
        message: "All mandatory load details are required."
      });
    }

    const finalExactAddress = (exact_pickup_address && exact_pickup_address.trim() !== "") 
      ? exact_pickup_address.trim() 
      : pickup_location.trim();

    const finalLat = (pickup_lat && pickup_lat !== "") ? parseFloat(pickup_lat) : null;
    const finalLng = (pickup_lng && pickup_lng !== "") ? parseFloat(pickup_lng) : null;

    const loadId = await Load.create({
      shipperId,
      pickup_location: pickup_location.trim(),
      exact_pickup_address: finalExactAddress,
      pickup_lat: finalLat,
      pickup_lng: finalLng,
      drop_location: drop_location.trim(),
      material_type: material_type.trim(),
      weight: weight.trim(),
      truck_type: truck_type.trim(),
      freight_price
    });

    const newLoad = {
      id: loadId,
      shipper_id: shipperId,
      pickup_location: pickup_location.trim(),
      exact_pickup_address: finalExactAddress,
      pickup_lat: finalLat,
      pickup_lng: finalLng,
      drop_location: drop_location.trim(),
      material_type: material_type.trim(),
      weight: weight.trim(),
      truck_type: truck_type.trim(),
      freight_price,
      status: "available",
      bids_count: 0
    };

    // 🟢 REALTIME SOCKET BROADCAST TO NEARBY ONLINE DRIVERS (50 KM RADIUS)
    const io = req.app.get("io");
    const MAX_RADIUS_KM = 50;

    if (io) {
      if (finalLat && finalLng && global.activeDrivers && Object.keys(global.activeDrivers).length > 0) {
        let notifiedCount = 0;

        Object.values(global.activeDrivers).forEach(driver => {
          if (driver.lat && driver.lng) {
            const distance = Load.calculateDistanceKM(finalLat, finalLng, driver.lat, driver.lng);

            if (distance <= MAX_RADIUS_KM) {
              const payload = { ...newLoad, distanceKM: distance.toFixed(1) };

              if (driver.socketId) {
                io.to(driver.socketId).emit("loadAvailable", payload);
              } else {
                io.emit("loadAvailable", payload);
              }
              notifiedCount++;
            }
          }
        });

        if (notifiedCount === 0) {
          io.emit("loadAvailable", newLoad);
        }
      } else {
        io.emit("loadAvailable", newLoad);
      }
    }

    return res.status(201).json({
      success: true,
      message: "Freight load posted successfully!",
      load: newLoad
    });
  } catch (error) {
    console.error("Error creating load:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while posting load."
    });
  }
};

// 🗑️ Delete Freight Load
exports.deleteLoad = async (req, res) => {
  try {
    const shipperId = req.session?.user?.id || req.user?.id;
    const loadId = req.params.id;

    if (!shipperId) {
      return res.status(401).json({ success: false, message: "Unauthorized. Please login again." });
    }

    const isDeleted = await Load.delete(loadId, shipperId);

    if (!isDeleted) {
      return res.status(404).json({
        success: false,
        message: "Load not found or you don't have permission to delete it."
      });
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("loadDeleted", { id: loadId });
    }

    return res.status(200).json({
      success: true,
      message: "Freight load deleted successfully!"
    });
  } catch (error) {
    console.error("Error deleting load:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while deleting load."
    });
  }
};

// 🤝 Driver: Accept Freight Load
exports.acceptLoad = async (req, res) => {
  try {
    const driverId = req.session?.user?.id || req.user?.id;
    const loadId = req.params.id;

    if (!driverId) {
      return res.status(401).json({ success: false, message: "Unauthorized. Please login." });
    }

    // 1. Guard 1: Active Trip Check
    const hasActiveTrip = await Load.checkDriverActiveTrip(driverId);
    if (hasActiveTrip) {
      return res.status(400).json({
        success: false,
        message: "Aapki ek trip pehle se active hai! Naya load lene ke liye pehle current trip complete karein."
      });
    }

    // 2. Guard 2: Load Availability Check
    const availableLoad = await Load.checkAvailableById(loadId);
    if (!availableLoad) {
      return res.status(400).json({ 
        success: false, 
        message: "Yeh load kisi aur driver ne pehle hi book kar liya hai ya unavailable hai." 
      });
    }

    // 3. Accept Load in DB
    await Load.acceptByDriver(loadId, driverId);

    // 4. Socket Broadcast
    const io = req.app.get("io");
    if (io) {
      io.emit("loadBooked", { loadId, driverId });
      io.emit("loadDeleted", { id: loadId });
    }

    return res.status(200).json({
      success: true,
      message: "Congratulations! Load accept ho gaya hai."
    });
  } catch (error) {
    console.error("Error accepting load:", error);
    return res.status(500).json({ success: false, message: "Server error while accepting load." });
  }
};

// 📦 Fetch Available Loads for Drivers
exports.getAvailableLoads = async (req, res) => {
  try {
    const { lat, lng } = req.query;

    const loads = await Load.getAvailableForDrivers(lat, lng);

    return res.status(200).json({
      success: true,
      loads
    });
  } catch (error) {
    console.error("Error fetching driver available loads:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch loads from database."
    });
  }
};