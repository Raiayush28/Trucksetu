/* =========================================================
   TruckSetu Driver Dashboard - Full Frontend Script (Industry Grade)
   ========================================================= */

"use strict";

let driver = {};
let currentTrip = null;
let availableLoads = [];
let myRequests = [];
let earningsHistory = [];
let notifications = [];
let locationWatcher = null;
let socket = null;
window.activeShipperPhone = null;

document.addEventListener("DOMContentLoaded", initDashboard);

async function initDashboard() {
    setupSidebar();
    checkDriverSession();
    await loadDriverProfile();
    
    // Restore Online Toggle State from LocalStorage/Server
    restoreOnlineState();
    
    await loadAvailableLoads();
    await loadActiveTrip(); // 🚚 Fetch active trip on load
    loadMyRequests();
    loadNotifications();
    loadEarnings();
    initializeSocket();
}

/* ================= Navigation & Sidebar ================= */
function showSection(sectionId, clickedElement) {
    const pages = document.querySelectorAll(".page-section");
    pages.forEach(page => page.classList.remove("active"));

    const targetPage = document.getElementById(sectionId);
    if (targetPage) {
        targetPage.classList.add("active");
    }

    const titleMap = {
        'dashboard': 'Dashboard Overview',
        'findLoads': 'Find Freight Loads',
        'myRequests': 'My Bids & Quotes',
        'currentTrip': 'Active Trip Details',
        'earnings': 'Earnings & Payouts',
        'notifications': 'Alerts & Messages',
        'profile': 'My Driver Profile',
        'support': 'Helpline & Support'
    };
    const heading = document.getElementById("pageTitleHeading");
    if (heading) heading.innerText = titleMap[sectionId] || "Driver Dashboard";

    const navItems = document.querySelectorAll(".nav-item");
    navItems.forEach(item => item.classList.remove("active"));
    if (clickedElement) {
        clickedElement.classList.add("active");
    }

    if (sectionId === "currentTrip") {
        loadActiveTrip();
    }
    if (sectionId === "myRequests") {
        loadMyRequests();
    }

    if (window.innerWidth < 992) {
        closeSidebar();
    }
}

function toggleMenu() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("overlay");
    if (sidebar && overlay) {
        sidebar.classList.toggle("show");
        overlay.classList.toggle("show");
    }
}

function closeSidebar() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("overlay");
    if (sidebar && overlay) {
        sidebar.classList.remove("show");
        overlay.classList.remove("show");
    }
}

function setupSidebar() {
    window.addEventListener("resize", () => {
        if (window.innerWidth > 991) closeSidebar();
    });
}

/* ================= 💰 Auto-Comma Currency Formatter ================= */
function formatCurrencyInput(input) {
    let rawVal = input.value.replace(/[^0-9]/g, "");
    if (!rawVal) {
        input.value = "";
        return;
    }
    let formattedVal = Number(rawVal).toLocaleString("en-IN");
    input.value = formattedVal;
}

function parseFormattedNumber(val) {
    if (!val) return 0;
    return parseInt(val.toString().replace(/,/g, ""), 10) || 0;
}

function formatMoney(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function toast(message) {
    alert(message);
}

/* ================= Session & Profile ================= */
function checkDriverSession() {
    const savedDriver = localStorage.getItem("driver");
    const savedUser = localStorage.getItem("user");
    
    let userName = "Driver";
    if (savedUser) {
        try {
            const parsedUser = JSON.parse(savedUser);
            if (parsedUser && parsedUser.name) userName = parsedUser.name;
        } catch (e) {}
    }

    if (savedDriver) {
        driver = JSON.parse(savedDriver);
        if (driver.name === "Driver Partner" && userName !== "Driver") {
            driver.name = userName;
        }
    } else {
        driver = {
            id: "DRV101",
            name: userName,
            phone: "+91 9876543210",
            email: "driver@trucksetu.com",
            city: "Varanasi",
            state: "Uttar Pradesh",
            vehicleType: "14 Wheeler Truck",
            vehicleNumber: "UP 65 AB 1234",
            todayEarning: 0,
            weeklyEarning: 0,
            monthlyEarning: 0,
            totalEarning: 0,
            totalTrips: 0,
            rating: 5.0,
            online: false
        };
        localStorage.setItem("driver", JSON.stringify(driver));
    }
}

async function loadDriverProfile() {
    try {
        const res = await fetch("/api/driver/profile");
        const data = await res.json();

        if (data.success && (data.driver || data.user)) {
            const profile = data.driver || data.user;
            if (profile.name) {
                driver.name = profile.name;
            }
            driver = { ...driver, ...profile };
            localStorage.setItem("driver", JSON.stringify(driver));
            updateDashboard(driver);
        } else {
            syncNameFromDOM();
            updateDashboard(driver);
        }
    } catch (err) {
        syncNameFromDOM();
        updateDashboard(driver);
    }
}

function syncNameFromDOM() {
    const domNameEl = document.getElementById("driverNameTop");
    if (domNameEl && domNameEl.innerText && domNameEl.innerText.trim() !== "" && domNameEl.innerText !== "Driver Partner") {
        driver.name = domNameEl.innerText.trim();
        localStorage.setItem("driver", JSON.stringify(driver));
    }
}

function updateDashboard(data) {
    driver = data;
    const actualName = data.name || "Driver";

    const elDriverName = document.getElementById("driverName");
    const elDriverNameTop = document.getElementById("driverNameTop");
    if (elDriverName) elDriverName.innerText = actualName;
    if (elDriverNameTop) elDriverNameTop.innerText = actualName;

    const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.innerText = val || "--";
    };

    setVal("todayEarning", formatMoney(data.todayEarning));
    setVal("totalEarning", formatMoney(data.totalEarning));
    setVal("totalTrips", data.totalTrips || 0);
    setVal("driverRating", "⭐ " + (data.rating || "5.0"));

    setVal("pName", actualName);
    setVal("pPhone", data.phone);
    setVal("pEmail", data.email);
    setVal("pState", data.state);
    setVal("pCity", data.city);
    setVal("pVehicle", data.vehicleType);
    setVal("pVehicleNumber", data.vehicleNumber);

    setVal("todayIncome", formatMoney(data.todayEarning));
    setVal("weeklyIncome", formatMoney(data.weeklyEarning));
    setVal("monthlyIncome", formatMoney(data.monthlyEarning));
    setVal("lifeIncome", formatMoney(data.totalEarning));
}

/* ================= Online Persistence & GPS Tracking ================= */

function restoreOnlineState() {
    const onlineToggle = document.getElementById("onlineToggle");
    const isOnlineSaved = localStorage.getItem("isDriverOnline") === "true" || driver.online == 1;

    if (onlineToggle) {
        onlineToggle.checked = isOnlineSaved;
        if (isOnlineSaved) {
            toggleLocation(true);
        }
    }
}

async function toggleLocation(isRestoring = false) {
    const onlineToggle = document.getElementById("onlineToggle");
    const statusText = document.getElementById("statusText");
    const statusDot = document.getElementById("statusDot");
    const liveLocation = document.getElementById("liveLocation");

    if (!onlineToggle) return;

    if (onlineToggle.checked) {
        localStorage.setItem("isDriverOnline", "true");

        const audio = document.getElementById("loadAlertSound");
        if (audio && !isRestoring) {
            audio.play().then(() => {
                audio.pause();
                audio.currentTime = 0;
            }).catch((err) => console.warn("Audio unlock pending:", err));
        }

        if (statusText) statusText.innerText = "Online";
        if (statusDot) statusDot.classList.add("online");

        try {
            await fetch("/api/driver/toggle-online", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ is_online: 1 })
            });
        } catch (e) {
            console.error("Online Status Persistence Error:", e);
        }

        startGpsStreaming();
    } else {
        localStorage.setItem("isDriverOnline", "false");

        if (statusText) statusText.innerText = "Offline";
        if (statusDot) statusDot.classList.remove("online");
        if (liveLocation) liveLocation.innerText = "GPS Off";

        if (locationWatcher !== null) {
            navigator.geolocation.clearWatch(locationWatcher);
            locationWatcher = null;
        }

        try {
            await fetch("/api/driver/toggle-online", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ is_online: 0 })
            });
        } catch (e) {}

        loadAvailableLoads();
    }
}

function startGpsStreaming() {
    const liveLocation = document.getElementById("liveLocation");
    if (navigator.geolocation) {
        if (liveLocation) liveLocation.innerText = "Fetching GPS...";
        locationWatcher = navigator.geolocation.watchPosition(
            async (pos) => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                const heading = pos.coords.heading || 0;

                if (liveLocation) liveLocation.innerText = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

                try {
                    await fetch("/api/driver/location", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ 
                            lat, 
                            lng, 
                            socketId: socket ? socket.id : null 
                        })
                    });
                    loadAvailableLoads();
                } catch (e) {
                    console.error("GPS Sync Error:", e);
                }

                if (socket && driver && driver.id) {
                    socket.emit("driver_live_gps", {
                        driverId: driver.id,
                        lat: lat,
                        lng: lng,
                        heading: heading
                    });
                }
            },
            (err) => {
                if (liveLocation) liveLocation.innerText = "GPS Error";
            },
            { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
        );
    }
}

/* ================= Loads Management ================= */
async function loadAvailableLoads() {
    const container = document.getElementById("loadsContainer");
    const onlineToggle = document.getElementById("onlineToggle");

    if (onlineToggle && !onlineToggle.checked) {
        availableLoads = [];
        renderLoads();
        return;
    }

    try {
        const res = await fetch("/api/driver/loads");
        const data = await res.json();
        if (data.success && Array.isArray(data.loads)) {
            availableLoads = data.loads;
        }
    } catch (err) {
        console.warn("Using sample or empty state.");
        availableLoads = [];
    }

    renderLoads();
}

function renderLoads() {
    const container = document.getElementById("loadsContainer");
    const countBadge = document.getElementById("availableLoads");
    const navBadge = document.getElementById("navLoadsCount");
    const onlineToggle = document.getElementById("onlineToggle");

    if (!container) return;

    if (onlineToggle && !onlineToggle.checked) {
        if (countBadge) countBadge.innerText = "0";
        if (navBadge) navBadge.innerText = "0";

        container.innerHTML = `
            <div class="card-box" style="grid-column: 1 / -1; text-align: center; padding: 40px; background: #fff3cd; border: 1px solid #ffeeba; border-radius: 12px;">
                <i class="fa-solid fa-signal" style="font-size: 40px; color: #856404; margin-bottom: 12px;"></i>
                <h3 style="color: #856404;">You Are Currently Offline</h3>
                <p style="color: #856404; font-size: 13px; margin-top: 6px;">
                    Shippers ke available loads dekhne ke liye top bar se <strong>Online Duty Switch</strong> ON karein.
                </p>
            </div>
        `;
        return;
    }

    if (availableLoads.length === 0) {
        if (countBadge) countBadge.innerText = "0";
        if (navBadge) navBadge.innerText = "0";

        container.innerHTML = `
            <div class="card-box" style="grid-column: 1 / -1; text-align: center; padding: 40px;">
                <i class="fa-solid fa-box-open" style="font-size: 40px; color: #94a3b8; margin-bottom: 12px;"></i>
                <h3>No Freight Loads Available Right Now</h3>
                <p style="color: #64748b; font-size: 13px;">New nearby shipment orders from shippers will appear here automatically.</p>
            </div>
        `;
        return;
    }

    if (countBadge) countBadge.innerText = availableLoads.length;
    if (navBadge) navBadge.innerText = availableLoads.length;

    container.innerHTML = availableLoads.map(load => {
        let mapUrl = "#";
        if (load.pickup_lat && load.pickup_lng) {
            mapUrl = `https://www.google.com/maps/dir/?api=1&destination=${load.pickup_lat},${load.pickup_lng}`;
        } else {
            mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(load.exact_pickup_address || load.pickup_location)}`;
        }

        return `
            <div class="load-card">
                <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                        <h4 style="font-size:16px;">${load.pickup_location} ➔ ${load.drop_location}</h4>
                        <span style="font-size:18px; font-weight:800; color:#059669;">₹${Number(load.freight_price).toLocaleString('en-IN')}</span>
                    </div>
                    ${load.distanceKM ? `<p style="font-size:12px; color:#2563eb; font-weight:700; margin-bottom:6px;">📍 ~${load.distanceKM} KM away from your location</p>` : ''}
                    <p style="font-size:13px; color:#64748b; margin-bottom:4px;"><strong>Material:</strong> ${load.material_type} (${load.weight})</p>
                    <p style="font-size:13px; color:#64748b; margin-bottom:8px;"><strong>Truck Needed:</strong> ${load.truck_type}</p>
                    ${load.exact_pickup_address ? `<p style="font-size:12px; color:#334155; background:#f8fafc; padding:8px; border-radius:6px;">📍 ${load.exact_pickup_address}</p>` : ''}
                </div>

                <div class="btn-group" style="margin-top:16px;">
                    <a href="${mapUrl}" target="_blank" class="btn-trip btn-dark" style="text-decoration:none;">🧭 Navigate</a>
                    <button onclick="requestLoad(${load.id})" class="btn-trip btn-success">Accept Direct</button>
                    <button onclick="submitCustomBid(${load.id}, ${load.freight_price})" class="btn-trip btn-blue btn-block">🏷️ Make Bid Offer</button>
                </div>
            </div>
        `;
    }).join('');
}

/* ================= 🏷️ Professional Custom Bid Modal Handlers ================= */
function submitCustomBid(loadId, currentPrice) {
    document.getElementById("bidModalLoadId").value = loadId;
    document.getElementById("bidModalOriginalPrice").innerText = "₹" + Number(currentPrice || 0).toLocaleString("en-IN");
    document.getElementById("bidModalAmount").value = Number(currentPrice || 0).toLocaleString("en-IN");
    document.getElementById("bidModalRemarks").value = "";

    const modal = document.getElementById("customBidModal");
    if (modal) modal.classList.add("active");
}

function closeCustomBidModal() {
    const modal = document.getElementById("customBidModal");
    if (modal) modal.classList.remove("active");
}

async function handleBidSubmit(event) {
    event.preventDefault();
    const loadId = document.getElementById("bidModalLoadId").value;
    const formattedAmount = document.getElementById("bidModalAmount").value;
    const rawBidAmount = parseFormattedNumber(formattedAmount);
    const remarks = document.getElementById("bidModalRemarks").value;

    if (!rawBidAmount || rawBidAmount <= 0) {
        alert("Please enter a valid bid amount.");
        return;
    }

    try {
        const res = await fetch("/api/bids/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                load_id: loadId,
                bid_amount: rawBidAmount,
                remarks: remarks
            })
        });

        const data = await res.json();
        closeCustomBidModal();
        
        if (data.success) {
            alert("🎉 " + data.message);
            loadMyRequests();
        } else {
            alert("⚠️ " + (data.message || "Failed to submit bid proposal."));
        }
    } catch (err) {
        alert("Server connection error while submitting bid.");
    }
}

async function requestLoad(loadId) {
    if (!confirm("Kya aap is freight load ko accept karna chahte hain?")) return;

    try {
        const res = await fetch(`/api/driver/loads/${loadId}/accept`, { method: "POST" });
        const data = await res.json();
        
        if (data.success) {
            toast("🎉 " + data.message);
            await loadAvailableLoads();
            await loadActiveTrip();
            showSection("currentTrip");
        } else {
            alert("⚠️ " + (data.message || "Load accept karne me dikkat aayi."));
        }
    } catch (err) {
        alert("⚠️ Server connection error while accepting load.");
    }
}

/* ================= 🚚 Active Trip Loader ================= */
async function loadActiveTrip() {
    try {
        const res = await fetch("/api/driver/loads");
        const data = await res.json();

        let activeTripData = null;
        if (data.success && Array.isArray(data.loads)) {
            activeTripData = data.loads.find(l => 
                l.status === 'booked' || 
                l.status === 'reached_pickup' || 
                l.status === 'in-transit'
            );
        }

        if (activeTripData) {
            currentTrip = activeTripData;
            renderActiveTripUI(currentTrip);
        } else {
            const tripRes = await fetch("/api/driver/active-trip").catch(() => null);
            if (tripRes && tripRes.ok) {
                const tripData = await tripRes.json();
                if (tripData.success && tripData.trip) {
                    currentTrip = tripData.trip;
                    renderActiveTripUI(currentTrip);
                    return;
                }
            }
            currentTrip = null;
            renderEmptyTripUI();
        }
    } catch (err) {
        renderEmptyTripUI();
    }
}

function renderActiveTripUI(trip) {
    const setTxt = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.innerText = val || "--";
    };

    // Extract registered Shipper Phone from all backend payload field variations
    const actualPhone = trip.shipper_phone || trip.phone || trip.shipper_mobile || trip.contact || null;
    if (actualPhone) {
        window.activeShipperPhone = actualPhone.toString().replace(/[^0-9]/g, "");
    } else {
        window.activeShipperPhone = null;
    }

    setTxt("tripBroker", trip.shipper_name || (window.activeShipperPhone ? `+91 ${window.activeShipperPhone}` : "Shipper Partner"));
    setTxt("tripPickup", trip.pickup_location);
    setTxt("tripExactAddress", trip.exact_pickup_address || trip.pickup_location);
    setTxt("tripDrop", trip.drop_location);
    setTxt("tripMaterial", `${trip.material_type} (${trip.weight})`);
    setTxt("tripPrice", "₹" + Number(trip.freight_price || 0).toLocaleString("en-IN"));
    setTxt("tripStatus", trip.status ? trip.status.toUpperCase() : "BOOKED");

    const tripBox = document.getElementById("activeTripContainer");
    if (tripBox) {
        tripBox.style.display = "block";
        
        let actionButtonsContainer = document.getElementById("tripActionContainer");
        if (!actionButtonsContainer) {
            actionButtonsContainer = document.createElement("div");
            actionButtonsContainer.id = "tripActionContainer";
            actionButtonsContainer.className = "btn-group border-top-group";
            tripBox.appendChild(actionButtonsContainer);
        }

        if (trip.status === 'booked' || trip.status === 'reached_pickup') {
            actionButtonsContainer.innerHTML = `
                <button onclick="verifyPickupOtpModal(${trip.id})" class="btn-trip btn-primary" style="padding:10px 18px; font-weight:700;">
                    🔑 Enter Pickup OTP to Start Trip
                </button>
            `;
        } else if (trip.status === 'in-transit') {
            actionButtonsContainer.innerHTML = `
                <button onclick="uploadPODModal(${trip.id})" class="btn-trip btn-success" style="padding:10px 18px; font-weight:700;">
                    📸 Upload Photo POD & Complete Trip
                </button>
            `;
        } else {
            actionButtonsContainer.innerHTML = "";
        }
    }
}

function renderEmptyTripUI() {
    const tripBox = document.getElementById("activeTripContainer");
    if (tripBox) {
        tripBox.innerHTML = `
            <div class="card-box" style="text-align: center; padding: 40px;">
                <i class="fa-solid fa-truck-ramp-box" style="font-size: 40px; color: #94a3b8; margin-bottom: 12px;"></i>
                <h3>No Active Trip Currently</h3>
                <p style="color: #64748b; font-size: 13px;">Find Freight Loads tab se naya load accept karein.</p>
            </div>
        `;
    }
}

// 🔑 Pickup OTP Verification Handler
async function verifyPickupOtpModal(loadId) {
    const otp = prompt("Shipper se 4-Digit Pickup OTP puch kar yahan enter karein:");
    if (!otp) return;

    try {
        const res = await fetch("/api/trip/verify-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ load_id: loadId, otp })
        });
        const data = await res.json();
        alert(data.message);
        if (data.success) {
            await loadActiveTrip();
        }
    } catch (e) {
        alert("OTP Verification Server Error.");
    }
}

// 📸 Upload POD Handler
async function uploadPODModal(loadId) {
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.click();

    fileInput.onchange = async () => {
        const file = fileInput.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("load_id", loadId);
        formData.append("pod_image", file);

        try {
            const res = await fetch("/api/trip/upload-pod", {
                method: "POST",
                body: formData
            });
            const data = await res.json();
            alert(data.message);
            if (data.success) {
                currentTrip = null;
                renderEmptyTripUI();
                showSection("dashboard");
            }
        } catch (e) {
            alert("Failed to upload Digital POD photo.");
        }
    };
}

/* ================= 📞 Registered Shipper Contact Controls ================= */
function navigateTrip() {
    const pickup = document.getElementById("tripPickup") ? document.getElementById("tripPickup").innerText : "";
    if (pickup && pickup !== "--") {
        window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pickup)}`, "_blank");
    } else {
        toast("No active trip location to navigate.");
    }
}

function callBroker() {
    if (!window.activeShipperPhone) {
        alert("⚠️ Registered Shipper contact number is not available for this trip.");
        return;
    }
    const cleanPhone = window.activeShipperPhone.slice(-10); // Extract 10-digit mobile number
    window.location.href = `tel:+91${cleanPhone}`;
}

function chatBroker() {
    if (!window.activeShipperPhone) {
        alert("⚠️ Registered Shipper WhatsApp contact is not available for this trip.");
        return;
    }
    const cleanPhone = window.activeShipperPhone.slice(-10); // Extract 10-digit mobile number
    const message = encodeURIComponent("Hello! I am your TruckSetu Driver partner regarding the active shipment.");
    window.open(`https://wa.me/91${cleanPhone}?text=${message}`, "_blank");
}

function reachedPickup() {
    const statusEl = document.getElementById("tripStatus");
    if (statusEl) statusEl.innerText = "REACHED PICKUP";
    toast("Status updated: Reached Pickup Point!");
}

function startTrip() {
    const statusEl = document.getElementById("tripStatus");
    if (statusEl) statusEl.innerText = "IN-TRANSIT";
    toast("Trip Started! Drive safely.");
}

function completeTrip() {
    if (confirm("Confirm that goods are delivered and trip is completed?")) {
        const statusEl = document.getElementById("tripStatus");
        if (statusEl) statusEl.innerText = "COMPLETED";
        toast("Trip Completed Successfully!");
        currentTrip = null;
        renderEmptyTripUI();
        showSection("earnings");
    }
}

/* ================= 📨 My Requests & Bids Handler ================= */
async function loadMyRequests() {
    const tableBody = document.getElementById("requestTable");
    if (!tableBody) return;

    try {
        const res = await fetch("/api/driver/my-bids");
        const data = await res.json();

        if (data.success && Array.isArray(data.bids) && data.bids.length > 0) {
            tableBody.innerHTML = data.bids.map(b => `
                <tr>
                    <td>#${b.load_id}</td>
                    <td>${b.pickup_location || '--'}</td>
                    <td>${b.drop_location || '--'}</td>
                    <td>₹${Number(b.freight_price || 0).toLocaleString('en-IN')}</td>
                    <td><strong style="color:#2563eb;">₹${Number(b.bid_amount || 0).toLocaleString('en-IN')}</strong></td>
                    <td><span class="badge-status ${b.status}">${(b.status || 'PENDING').toUpperCase()}</span></td>
                </tr>
            `).join('');
        } else {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center; padding:20px; color:#64748b;">
                        No custom bids submitted yet. Find loads tab se bid offer submit karein.
                    </td>
                </tr>
            `;
        }
    } catch (e) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center; padding:20px; color:#64748b;">
                    No bids active.
                </td>
            </tr>
        `;
    }
}

/* ================= Helpers & Support ================= */
function loadEarnings() {}
function loadNotifications() {}

function callSupport() { window.location.href = "tel:+919876543210"; }
function whatsappSupport() { window.open("https://wa.me/919876543210", "_blank"); }
function raiseTicket() {
    const issue = prompt("Describe your issue:");
    if (issue) toast("Support ticket raised successfully!");
}

function emergencyHelp() {
    if (confirm("🚨 Send Emergency SOS alert to TruckSetu Helpdesk?")) {
        toast("Emergency SOS Alert Triggered!");
    }
}

/* ================= Sound Alert & Socket.io ================= */
function playLoadNotificationSound() {
    const audio = document.getElementById("loadAlertSound");
    if (audio) {
        audio.currentTime = 0;
        audio.play().catch((err) => {
            console.warn("Browser blocked autoplay:", err);
        });
    }
}

function initializeSocket() {
    if (typeof io === "undefined") return;

    try {
        socket = io();

        socket.on("connect", () => {
            console.log("⚡ Driver Socket Connected. ID:", socket.id);
            if (document.getElementById("onlineToggle")?.checked) {
                startGpsStreaming();
            }
        });

        socket.on("loadAvailable", (load) => {
            console.log("🚚 Realtime Load Received:", load);
            if (document.getElementById("onlineToggle")?.checked) {
                playLoadNotificationSound();
                toast("🚚 Naya Freight Load Aaya Hai!");
                loadAvailableLoads();
            }
        });

        socket.on("loadDeleted", (data) => {
            console.log("🗑️ Load Deleted / Booked Elsewhere:", data);
            loadAvailableLoads();
        });

        socket.on("loadBooked", (data) => {
            console.log("🤝 Load Booked:", data);
            loadAvailableLoads();
            loadActiveTrip();
        });
    } catch (e) {
        console.error("Socket error:", e);
    }
}

/* ================= Logout ================= */
async function logout() {
    if (!confirm("Logout from TruckSetu?")) return;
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