const socket = io();

/* =========================
   SHOW SECTION
========================= */

function showSection(sectionId, element) {

  // Hide all sections
  document.querySelectorAll(".page-section").forEach(section => {
    section.style.display = "none";
  });

  // Show selected section
  const selected = document.getElementById(sectionId);

  if (selected) {
    selected.style.display = "block";
  }

  // Remove active class
  document.querySelectorAll(".sidebar ul li").forEach(li => {
    li.classList.remove("active");
  });

  // Add active class
  if (element) {
    element.classList.add("active");
  }
}

/* =========================
   LOGOUT
========================= */

function logout() {
  window.location.href = "/api/broker/logout";
}

/* =========================
   POST LOAD
========================= */

async function postLoad() {

  const pickupVal = document.getElementById("pickup").value.trim();

  const dropVal = document.getElementById("drop").value.trim();

  const materialVal = document.getElementById("material").value.trim();

  const truckTypeVal = document.getElementById("truckType").value.trim();

  const priceVal = document.getElementById("price").value.trim();

  // Validation
  if (
    !pickupVal ||
    !dropVal ||
    !materialVal ||
    !truckTypeVal ||
    !priceVal
  ) {
    alert("Please fill all fields ❌");
    return;
  }

  try {

    const res = await fetch("/api/load/create", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      credentials: "same-origin",

      body: JSON.stringify({
        pickup: pickupVal,
        drop: dropVal,
        material: materialVal,
        truckType: truckTypeVal,
        price: priceVal
      })
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      alert(data.message || "Failed to post load ❌");
      return;
    }

    alert("Load posted successfully 🚛");

    // Clear inputs
    document.getElementById("pickup").value = "";
    document.getElementById("drop").value = "";
    document.getElementById("material").value = "";
    document.getElementById("truckType").value = "";
    document.getElementById("price").value = "";

    // Refresh loads
    getLoads();

    // Auto open My Loads section
    const myLoadsMenu = document.querySelectorAll(".sidebar ul li")[2];

    showSection("myLoads", myLoadsMenu);

  } catch (err) {

    console.error("❌ POST LOAD ERROR:", err);

    alert("Server error ❌");
  }
}

/* =========================
   GET LOADS
========================= */

async function getLoads() {

  try {

    const res = await fetch("/api/load/my", {
      credentials: "same-origin"
    });

    const data = await res.json();

    if (!data.success) {

      alert("Failed to load data ❌");

      return;
    }

    const list = document.getElementById("loadList");

    list.innerHTML = "";

    let total = 0;
    let pending = 0;
    let accepted = 0;

    // Empty State
    if (data.loads.length === 0) {

      list.innerHTML = `
        <div class="load-item">
          <h3>No Loads Found 🚛</h3>
          <p>You haven't posted any load yet.</p>
        </div>
      `;

      document.getElementById("totalLoads").innerText = 0;
      document.getElementById("pendingLoads").innerText = 0;
      document.getElementById("acceptedLoads").innerText = 0;

      return;
    }

    data.loads.forEach(load => {

      total++;

      if (load.status === "pending") {
        pending++;
      }

      if (load.status === "accepted") {
        accepted++;
      }

      const div = document.createElement("div");

      div.className = "load-item";

      div.innerHTML = `
        <div style="
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:20px;
          flex-wrap:wrap;
        ">

          <div>

            <h3 style="margin:0 0 10px 0;">
              ${load.pickup} → ${load.drop_location}
            </h3>

            <p>
              💰 ₹${load.price}
            </p>

            <p>
              📦 ${load.material}
            </p>

            <p>
              🚚 ${load.truck_type}
            </p>

          </div>

          <div>

            <span style="
              padding:8px 14px;
              border-radius:8px;
              background:${getStatusColor(load.status)};
              color:white;
              font-size:14px;
              font-weight:600;
              text-transform:capitalize;
            ">
              ${load.status}
            </span>

          </div>

        </div>
      `;

      list.appendChild(div);
    });

    // Update cards
    document.getElementById("totalLoads").innerText = total;

    document.getElementById("pendingLoads").innerText = pending;

    document.getElementById("acceptedLoads").innerText = accepted;

  } catch (err) {

    console.error("❌ GET LOAD ERROR:", err);
  }
}

/* =========================
   STATUS COLORS
========================= */

function getStatusColor(status) {

  switch (status) {

    case "pending":
      return "#f39c12";

    case "accepted":
      return "#27ae60";

    case "running":
      return "#3498db";

    case "completed":
      return "#7f8c8d";

    default:
      return "#111";
  }
}

/* =========================
   SOCKET EVENTS
========================= */

// Driver accepted
socket.on("loadAccepted", (data) => {

  alert("Driver accepted your load 🚛");

  getLoads();
});

// Load updated
socket.on("loadUpdated", (data) => {

  console.log("Load updated:", data);

  getLoads();
});

/* =========================
   INIT
========================= */

document.addEventListener("DOMContentLoaded", () => {

  // Default dashboard section
  const dashboardMenu = document.querySelectorAll(".sidebar ul li")[0];

  showSection("dashboardSection", dashboardMenu);

  // Load data
  getLoads();
});