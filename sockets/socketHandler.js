/* =========================================================
   TruckSetu Real-Time Socket.io Communication Handler
   ========================================================= */

module.exports = (io) => {
  // Global Active Drivers Memory Registry
  global.activeDrivers = global.activeDrivers || {};

  io.on("connection", (socket) => {
    console.log("🚚 Realtime Client Connected:", socket.id);

    // 1. Room Subscriptions
    socket.on("joinDriver", (driverId) => {
      if (driverId) {
        socket.join(`driver_${driverId}`);
        console.log(`📌 Socket ${socket.id} joined room driver_${driverId}`);
      }
    });

    socket.on("joinShipper", (shipperId) => {
      if (shipperId) {
        socket.join(`shipper_${shipperId}`);
        console.log(`📌 Socket ${socket.id} joined room shipper_${shipperId}`);
      }
    });

    socket.on("joinBroker", (brokerId) => {
      if (brokerId) {
        socket.join(`broker_${brokerId}`);
        console.log(`📌 Socket ${socket.id} joined room broker_${brokerId}`);
      }
    });

    // 2. Load Management Realtime Events
    socket.on("newLoad", (loadData) => {
      io.emit("loadAvailable", loadData);
    });

    socket.on("acceptLoad", (data) => {
      if (data.brokerId) io.to(`broker_${data.brokerId}`).emit("loadAccepted", data);
      if (data.shipperId) io.to(`shipper_${data.shipperId}`).emit("loadAccepted", data);
      io.emit("loadBooked", data);
    });

    // 3. Trip Lifecycle Events
    socket.on("startTrip", (data) => {
      io.emit("tripStarted", data);
      if (data.loadId) io.emit(`trip_status_${data.loadId}`, { status: "in-transit", ...data });
    });

    socket.on("completeTrip", (data) => {
      io.emit("tripCompleted", data);
      if (data.loadId) io.emit(`trip_status_${data.loadId}`, { status: "completed", ...data });
    });

    // 4. 📍 Live GPS Location Relay (Swiggy / Zomato Style Tracking)
    socket.on("driver_live_gps", (data) => {
      const { driverId, lat, lng, heading } = data;

      if (driverId) {
        // Active Drivers Registry Sync
        global.activeDrivers[driverId] = {
          socketId: socket.id,
          lat,
          lng,
          heading: heading || 0,
          updatedAt: new Date()
        };

        // Broadcast to Shipper/Broker Tracking Windows
        io.emit(`live_location_driver_${driverId}`, {
          driverId,
          lat,
          lng,
          heading,
          timestamp: new Date()
        });
      }
    });

    // Legacy Fallback Location Listener
    socket.on("locationUpdate", (data) => {
      if (data.brokerId) io.to(`broker_${data.brokerId}`).emit("driverLocation", data);
      if (data.shipperId) io.to(`shipper_${data.shipperId}`).emit("driverLocation", data);
    });

    // 5. 🏷️ Realtime Driver Bidding Notifications (Instant Sound & Badge Trigger)
    socket.on("submitBid", (bidData) => {
      console.log("⚡ Realtime Bid Event Triggered:", bidData);
      
      // Targeted Broadcast to Specific Shipper Room
      if (bidData && bidData.shipperId) {
        io.to(`shipper_${bidData.shipperId}`).emit("newBidReceived", bidData);
      }
      
      // Global Broadcast fallback so Shipper Dashboard updates count badge instantly
      io.emit("newBidReceived", bidData);
    });

    // 6. Disconnect Cleanup
    socket.on("disconnect", () => {
      Object.keys(global.activeDrivers).forEach((driverId) => {
        if (global.activeDrivers[driverId].socketId === socket.id) {
          delete global.activeDrivers[driverId];
        }
      });
      console.log("❌ Realtime Client Disconnected:", socket.id);
    });
  });
};