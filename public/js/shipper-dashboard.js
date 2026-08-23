/* =========================================================
   TruckSetu Shipper Dashboard - Full Frontend Logic Script
   ========================================================= */

"use strict";

let shipperLoads = [];
let socket = null;
let trackingMap = null;
let truckMarker = null;
let activeTrackingDriverId = null;

document.addEventListener("DOMContentLoaded", initShipperDashboard);

async function initShipperDashboard() {
  await loadShipperLoads();
  initializeSocket();
}

/* ================= 📦 Loads Fetching & Metrics Update ================= */
async function loadShipperLoads() {
  const tbody = document.getElementById("loadsTableBody");

  try {
    const res = await fetch("/api/shipper/loads");
    const data = await res.json();

    if (data.success && Array.isArray(data.loads)) {
      shipperLoads = data.loads;
      renderLoadsTable(shipperLoads);
      updateMetrics(shipperLoads);
    } else {
      renderEmptyTable();
    }
  } catch (err) {
    console.error("Error loading shipper loads:", err);
    renderEmptyTable();
  }
}

function updateMetrics(loads) {
  const totalEl = document.getElementById("totalLoadsCount");
  const activeEl = document.getElementById("activeLoadsCount");
  const inTransitEl = document.getElementById("inTransitCount");
  const completedEl = document.getElementById("completedCount");

  const total = loads.length;
  const active = loads.filter(l => !l.status || l.status.toLowerCase() === 'available').length;
  const inTransit = loads.filter(l => l.status === 'booked' || l.status === 'in-transit').length;
  const completed = loads.filter(l => l.status === 'completed').length;

  if (totalEl) totalEl.innerText = total;
  if (activeEl) activeEl.innerText = active;
  if (inTransitEl) inTransitEl.innerText = inTransit;
  if (completedEl) completedEl.innerText = completed;
}

function renderLoadsTable(loads) {
  const tbody = document.getElementById("loadsTableBody");
  if (!tbody) return;

  if (loads.length === 0) {
    renderEmptyTable();
    return;
  }

  tbody.innerHTML = loads.map(load => {
    const status = (load.status || "available").toLowerCase();
    const pendingBidsCount = Number(load.bids_count || load.pending_bids || 0);
    
    let statusBadge = `<span class="status-tag available">AVAILABLE</span>`;
    if (status === 'booked') statusBadge = `<span class="status-tag booked">BOOKED</span>`;
    if (status === 'in-transit') statusBadge = `<span class="status-tag in-transit">IN-TRANSIT</span>`;
    if (status === 'completed') statusBadge = `<span class="status-tag completed">COMPLETED</span>`;

    // 🔴 REALTIME BIDS NOTIFICATION BADGE FOR SHIPPER
    let bidsBtnBadge = pendingBidsCount > 0 
      ? `<span class="bid-notification-badge pulse" style="background:#ef4444; color:#fff; font-size:11px; font-weight:800; padding:2px 8px; border-radius:12px; margin-left:6px; box-shadow:0 0 8px rgba(239, 68, 68, 0.6); display:inline-block;">🔴 ${pendingBidsCount} New</span>` 
      : ``;

    let actionButtons = `
      <button onclick="viewBidsForLoad(${load.id})" class="btn-sm btn-action-bid" style="position:relative; display:inline-flex; align-items:center;" title="View Driver Bids">
        <i class="fa-solid fa-gavel" style="margin-right:4px;"></i> View Bids ${bidsBtnBadge}
      </button>
      <button onclick="deleteLoad(${load.id})" class="btn-sm btn-action-delete" title="Delete Load">
        <i class="fa-solid fa-trash"></i>
      </button>
    `;

    // Active trip status: Show Track Live button
    if (load.driver_id && (status === 'booked' || status === 'in-transit')) {
      actionButtons += `
        <button onclick="trackDriverLive(${load.driver_id}, '${load.driver_name || 'Assigned Driver'}', ${load.pickup_lat || 25.2820}, ${load.pickup_lng || 82.9995})" class="btn-sm btn-action-track" title="Track Live GPS">
          📍 Track Live
        </button>
      `;
    }

    if (load.pickup_otp && (status === 'booked' || status === 'available')) {
      actionButtons += `
        <button onclick="showOtpModal('${load.pickup_otp}')" class="btn-sm btn-action-view" style="background:#2563eb; color:#fff;" title="Show OTP">
          🔑 OTP
        </button>
      `;
    }

    if (load.pod_url && status === 'completed') {
      actionButtons += `
        <button onclick="showPodModal('${load.pod_url}')" class="btn-sm btn-action-view" style="background:#059669; color:#fff;" title="View POD">
          📄 POD
        </button>
      `;
    }

    return `
      <tr>
        <td><strong>${load.pickup_location}</strong> ➔ ${load.drop_location}</td>
        <td>${load.material_type} (${load.weight})</td>
        <td>${load.truck_type}</td>
        <td><strong style="color:#059669;">₹${Number(load.freight_price).toLocaleString('en-IN')}</strong></td>
        <td>${statusBadge}</td>
        <td style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">${actionButtons}</td>
      </tr>
    `;
  }).join('');
}

function renderEmptyTable() {
  const tbody = document.getElementById("loadsTableBody");
  if (tbody) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center; padding:30px; color:#64748b;">
          <i class="fa-solid fa-box-open" style="font-size:32px; margin-bottom:8px; display:block;"></i>
          No freight loads posted yet. Click <strong>Post New Load</strong> to create one.
        </td>
      </tr>
    `;
  }
}

/* ================= ➕ Post New Load Modal Logic ================= */
function openPostModal() {
  document.getElementById("postLoadModal")?.classList.add("active");
}

function closePostModal() {
  document.getElementById("postLoadModal")?.classList.remove("active");
}

async function handlePostLoad(e) {
  e.preventDefault();
  const submitBtn = document.getElementById("submitBtn");
  if (submitBtn) submitBtn.disabled = true;

  const payload = {
    pickup_location: document.getElementById("pickup_location").value,
    drop_location: document.getElementById("drop_location").value,
    exact_pickup_address: document.getElementById("exact_pickup_address").value,
    pickup_lat: document.getElementById("pickup_lat").value,
    pickup_lng: document.getElementById("pickup_lng").value,
    material_type: document.getElementById("material_type").value,
    weight: document.getElementById("weight").value,
    truck_type: document.getElementById("truck_type").value,
    freight_price: document.getElementById("freight_price").value
  };

  try {
    const res = await fetch("/api/shipper/loads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (data.success) {
      alert("🎉 Freight Load posted successfully!");
      document.getElementById("postLoadForm").reset();
      closePostModal();
      await loadShipperLoads();
    } else {
      alert("⚠️ " + (data.message || "Failed to post load."));
    }
  } catch (err) {
    alert("Server error while posting load.");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

function detectCurrentLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        document.getElementById("pickup_lat").value = pos.coords.latitude.toFixed(6);
        document.getElementById("pickup_lng").value = pos.coords.longitude.toFixed(6);
        alert("📍 GPS Coordinates auto-detected successfully!");
      },
      () => alert("GPS permission denied or unavailable.")
    );
  }
}

/* ================= 🏷️ Bids Management Modal ================= */
async function viewBidsForLoad(loadId) {
  const modal = document.getElementById("viewBidsModal");
  const container = document.getElementById("bidsListContainer");
  if (modal) modal.classList.add("active");

  try {
    const res = await fetch(`/api/bids/load/${loadId}`);
    const data = await res.json();

    if (data.success && Array.isArray(data.bids) && data.bids.length > 0) {
      container.innerHTML = data.bids.map(bid => `
        <div class="bid-item-card">
          <div>
            <h4 style="font-size:15px; margin-bottom:4px;">${bid.driver_name || 'Driver'} (${bid.driver_phone || '--'})</h4>
            <p style="font-size:12px; color:#64748b;">Vehicle: ${bid.vehicle_number || 'N/A'}</p>
            ${bid.remarks ? `<p style="font-size:12px; color:#334155; margin-top:4px;"><em>"${bid.remarks}"</em></p>` : ''}
          </div>
          <div style="text-align:right;">
            <div style="font-size:18px; font-weight:800; color:#059669; margin-bottom:6px;">₹${Number(bid.bid_amount).toLocaleString('en-IN')}</div>
            ${bid.status === 'pending' ? `<button onclick="acceptDriverBid(${bid.id})" class="btn-sm" style="background:#2563eb; color:#fff; cursor:pointer;">Accept Bid</button>` : `<span class="status-tag ${bid.status}">${bid.status.toUpperCase()}</span>`}
          </div>
        </div>
      `).join('');
    } else {
      container.innerHTML = `<p style="text-align:center; padding:30px; color:#64748b;">No bids received for this load yet.</p>`;
    }
  } catch (err) {
    container.innerHTML = `<p style="text-align:center; color:#dc2626; padding:20px;">Failed to load bids.</p>`;
  }
}

function closeBidsModal() {
  document.getElementById("viewBidsModal")?.classList.remove("active");
}

async function acceptDriverBid(bidId) {
  if (!confirm("Confirm to accept this driver's bid and generate Pickup OTP?")) return;

  try {
    const res = await fetch("/api/bids/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bid_id: bidId })
    });

    const data = await res.json();
    if (data.success) {
      alert("🎉 Bid accepted successfully!");
      closeBidsModal();
      showOtpModal(data.pickup_otp);
      await loadShipperLoads();
    } else {
      alert("⚠️ " + data.message);
    }
  } catch (err) {
    alert("Error accepting bid.");
  }
}

/* ================= 🔑 OTP & 📄 POD Modals ================= */
function showOtpModal(otp) {
  const el = document.getElementById("displayOtpValue");
  if (el) el.innerText = otp || "----";
  document.getElementById("otpDisplayModal")?.classList.add("active");
}

function closeOtpModal() {
  document.getElementById("otpDisplayModal")?.classList.remove("active");
}

function showPodModal(podUrl) {
  const img = document.getElementById("podImagePreview");
  const link = document.getElementById("podDownloadBtn");
  if (img) img.src = podUrl;
  if (link) link.href = podUrl;
  document.getElementById("podViewerModal")?.classList.add("active");
}

function closePodModal() {
  document.getElementById("podViewerModal")?.classList.remove("active");
}

/* ================= 🗺️ Swiggy / Zomato Style Live Map Tracking ================= */

function trackDriverLive(driverId, driverName, pickupLat, pickupLng) {
  activeTrackingDriverId = driverId;
  const nameEl = document.getElementById("trackDriverName");
  if (nameEl) nameEl.innerText = driverName || "Truck Driver";

  document.getElementById("liveTrackingModal")?.classList.add("active");

  setTimeout(() => {
    initLeafletMap(pickupLat || 25.2820, pickupLng || 82.9995);
  }, 200);

  if (socket) {
    socket.off(`live_location_driver_${driverId}`);
    socket.on(`live_location_driver_${driverId}`, (gpsData) => {
      updateTruckMarkerOnMap(gpsData.lat, gpsData.lng);
    });
  }
}

function initLeafletMap(startLat, startLng) {
  if (trackingMap) {
    trackingMap.remove();
  }

  trackingMap = L.map('liveMap').setView([startLat, startLng], 14);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
  }).addTo(trackingMap);

  const truckIcon = L.divIcon({
    className: 'custom-truck-marker',
    html: `<div style="background: #2563eb; color: white; width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.3); border: 2px solid white;">
            <i class="fa-solid fa-truck-fast" style="font-size: 16px;"></i>
           </div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19]
  });

  truckMarker = L.marker([startLat, startLng], { icon: truckIcon }).addTo(trackingMap);
}

function updateTruckMarkerOnMap(lat, lng) {
  if (trackingMap && truckMarker) {
    const newLatLng = new L.LatLng(lat, lng);
    truckMarker.setLatLng(newLatLng);
    trackingMap.panTo(newLatLng);

    const updateText = document.getElementById("lastGpsUpdate");
    if (updateText) updateText.innerText = `Live GPS Updated (${new Date().toLocaleTimeString()})`;
  }
}

function closeTrackingModal() {
  document.getElementById("liveTrackingModal")?.classList.remove("active");
  if (socket && activeTrackingDriverId) {
    socket.off(`live_location_driver_${activeTrackingDriverId}`);
  }
}

/* ================= 🗑️ Delete Load Handler ================= */
async function deleteLoad(loadId) {
  if (!confirm("Are you sure you want to delete this freight load order?")) return;

  try {
    const res = await fetch(`/api/shipper/loads/${loadId}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      alert("Load deleted successfully!");
      await loadShipperLoads();
    } else {
      alert("⚠️ " + data.message);
    }
  } catch (err) {
    alert("Error deleting load.");
  }
}

/* ================= 🔊 Notification Sound & ⚡ Socket.io Realtime Sync ================= */
function playNotificationSound() {
  const audio = document.getElementById("bidNotificationSound");
  if (audio) {
    audio.currentTime = 0;
    audio.play().catch(e => console.warn("Audio play blocked by browser interaction policy"));
  }
}

function initializeSocket() {
  if (typeof io === "undefined") return;

  try {
    socket = io();

    socket.on("connect", () => {
      console.log("⚡ Shipper Socket Connected. ID:", socket.id);
      
      // Join Shipper's Private Room if user data exists
      const savedUser = localStorage.getItem("user");
      if (savedUser) {
        try {
          const user = JSON.parse(savedUser);
          if (user && user.id) {
            socket.emit("joinShipper", user.id);
          }
        } catch (e) {}
      }
    });

    // 🔔 REALTIME BID RECEIVED NOTIFICATION LISTENERS
    socket.on("newBidReceived", (data) => {
      console.log("🔔 Realtime New Driver Bid Received:", data);
      playNotificationSound();
      loadShipperLoads(); // Refresh table immediately to render "🔴 1 New" badge
    });

    socket.on("loadBooked", () => loadShipperLoads());
    socket.on("loadDeleted", () => loadShipperLoads());
  } catch (e) {
    console.error("Socket error:", e);
  }
}

/* ================= 🚪 Logout Handler ================= */
async function handleLogout() {
  if (!confirm("Logout from Shipper Portal?")) return;

  try {
    const res = await fetch("/logout", { method: "POST" });
    const data = await res.json();
    if (data.success) {
      localStorage.clear();
      window.location.href = data.redirectUrl || "/login";
    }
  } catch (err) {
    window.location.href = "/login";
  }
}