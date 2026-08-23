/* =========================================================
   TruckSetu Super Admin Master Control Engine
   File: public/js/admin-dashboard.js
   ========================================================= */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeModal("driverKYCModal");
            closeModal("postLoadModal");
            closePhotoZoom();
        }
    });
});

/**
 * 1. Multi-Tab Switcher
 */
function switchAdminTab(targetSectionId, buttonElem) {
    const allPanes = document.querySelectorAll(".admin-tab-content");
    allPanes.forEach(pane => {
        pane.style.display = "none";
    });

    const allBtns = document.querySelectorAll(".sidebar nav .nav-item");
    allBtns.forEach(btn => {
        btn.classList.remove("active");
    });

    const activePane = document.getElementById(targetSectionId);
    if (activePane) {
        activePane.style.display = "block";
    }

    if (buttonElem) {
        buttonElem.classList.add("active");
    }
}

/**
 * 2. Instant Search Filter Engine
 */
function filterTable(tableId, query) {
    const table = document.getElementById(tableId);
    if (!table) return;

    const cleanQuery = query.toLowerCase().trim();
    const rows = table.querySelectorAll("tbody tr");

    rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        row.style.display = text.includes(cleanQuery) ? "" : "none";
    });
}

/**
 * 3. Modal Helpers
 */
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = "none";
}

function openPostLoadModal() {
    const modal = document.getElementById("postLoadModal");
    if (modal) modal.style.display = "flex";
}

function resolveDocUrl(rawUrl, fallbackPlaceholder) {
    if (!rawUrl || rawUrl.trim() === "" || rawUrl === "null" || rawUrl === "undefined") {
        return fallbackPlaceholder;
    }
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://") || rawUrl.startsWith("data:")) {
        return rawUrl;
    }
    if (rawUrl.startsWith("/uploads/") || rawUrl.startsWith("uploads/")) {
        return rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`;
    }
    return `/uploads/${rawUrl}`;
}

/**
 * 4. Driver KYC Details Modal Loader
 */
async function openDriverKYCModal(driverId) {
    const modal = document.getElementById("driverKYCModal");
    if (!modal) return;

    try {
        const res = await fetch(`/admin/drivers/${driverId}`);
        const data = await res.json();

        if (!data.success || !data.driver) {
            alert("Driver details fetch nahi ho payi.");
            return;
        }

        const d = data.driver;

        // Vehicle number fallback resolution
        const vehicleReg = d.vehical_number || d.vehicle_number || d.vehicle_no || "N/A";

        // Details mapping
        document.getElementById("activeModalDriverId").value = d.id;
        document.getElementById("mDriverName").innerText = d.name || "Driver Name";
        document.getElementById("mDriverPhone").innerText = d.phone || "N/A";
        document.getElementById("mVehicleNo").innerText = vehicleReg;
        document.getElementById("mTruckDetails").innerText = `${d.truck_type || 'Commercial Truck'} (${d.capacity || 0} MT)`;
        document.getElementById("mDLNo").innerText = d.license_no || d.dl_number || "Not Mentioned";
        document.getElementById("mStatus").innerText = (d.status || "pending").toUpperCase();

        // Exact DB Columns Image Binding:
        const avatarUrl = resolveDocUrl(d.profile_photo, `https://ui-avatars.com/api/?name=${encodeURIComponent(d.name || 'D')}&background=0D8ABC&color=fff&size=150`);
        const rcUrl = resolveDocUrl(d.rc_image, "https://placehold.co/600x350/0f172a/ffffff?text=RC+Photo+Not+Uploaded");
        const licenseUrl = resolveDocUrl(d.license_image, "https://placehold.co/600x350/0f172a/ffffff?text=License+Photo+Not+Uploaded");
        const insuranceUrl = resolveDocUrl(d.insurance_image, "https://placehold.co/600x350/0f172a/ffffff?text=Insurance+Photo+Not+Uploaded");

        document.getElementById("mDriverPhoto").src = avatarUrl;
        document.getElementById("mDriverCardPhoto").src = avatarUrl;
        document.getElementById("mRCImage").src = rcUrl;
        document.getElementById("mLicenseImage").src = licenseUrl;
        document.getElementById("mInsuranceImage").src = insuranceUrl;

        modal.style.display = "flex";
    } catch (err) {
        console.error("KYC photo modal error:", err);
        alert("Failed to load driver document photos.");
    }
}

/**
 * 5. Fullscreen Lightbox Zoom
 */
function triggerZoom(imgElementId, title) {
    const img = document.getElementById(imgElementId);
    if (img && img.src) {
        openPhotoZoom(img.src, title);
    }
}

function openPhotoZoom(src, title) {
    const zoomModal = document.getElementById("photoZoomModal");
    const zoomImg = document.getElementById("zoomImage");
    const zoomTitle = document.getElementById("zoomTitle");

    if (zoomModal && zoomImg) {
        zoomImg.src = src;
        if (zoomTitle) zoomTitle.innerText = title || "Document Preview";
        zoomModal.style.display = "flex";
    }
}

function closePhotoZoom() {
    const zoomModal = document.getElementById("photoZoomModal");
    if (zoomModal) zoomModal.style.display = "none";
}

/**
 * 6. Driver KYC Status Action
 */
async function updateDriverStatus(driverId, newStatus) {
    const actionLabel = newStatus === 'active' ? 'Approve' : 'Suspend';
    if (!confirm(`Do you want to ${actionLabel} Driver #${driverId}?`)) return;

    try {
        const res = await fetch(`/admin/drivers/${driverId}/status`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: newStatus })
        });
        const data = await res.json();
        if (data.success) {
            const badge = document.getElementById(`driver-badge-${driverId}`);
            if (badge) {
                badge.className = `badge ${newStatus}`;
                badge.innerText = newStatus.toUpperCase();
            }
        } else {
            alert(data.message || "Status update failed");
        }
    } catch (err) {
        console.error("Status update error:", err);
        alert("Server error updating status");
    }
}

async function modalKYCAction(status) {
    const driverId = document.getElementById("activeModalDriverId").value;
    if (!driverId) return;

    await updateDriverStatus(driverId, status);
    closeModal("driverKYCModal");
}

/**
 * 7. Edit & Delete Load Actions
 */
async function deleteLoad(loadId) {
    if (!confirm(`Are you sure you want to permanently delete Load #${loadId}?`)) return;

    try {
        const res = await fetch(`/admin/loads/${loadId}`, { method: "DELETE" });
        const data = await res.json();
        if (data.success) {
            const row = document.getElementById(`load-row-${loadId}`);
            if (row) row.remove();
        } else {
            alert(data.message || "Failed to delete");
        }
    } catch (err) {
        console.error("Delete load error:", err);
        alert("Server error while deleting load");
    }
}

async function editLoadPrice(loadId, currentPrice) {
    const cleanPrice = String(currentPrice).replace(/[^0-9.]/g, "");
    const newPrice = prompt(`Enter new rate for Load #${loadId}:`, cleanPrice || "0");
    if (!newPrice || isNaN(Number(newPrice))) return;

    try {
        const res = await fetch(`/admin/loads/${loadId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ price: Number(newPrice) })
        });
        const data = await res.json();
        if (data.success) {
            const priceCell = document.getElementById(`price-val-${loadId}`);
            if (priceCell) priceCell.innerText = `₹${Number(newPrice).toLocaleString("en-IN")}`;
        } else {
            alert(data.message || "Failed to update price");
        }
    } catch (err) {
        console.error("Edit price error:", err);
        alert("Server error updating price");
    }
}

/**
 * 8. Admin Post Load Action
 */
async function handleAdminPostLoad(e) {
    e.preventDefault();

    const payload = {
        pickup_location: document.getElementById("pPickup").value,
        drop_location: document.getElementById("pDrop").value,
        material_type: document.getElementById("pMaterial").value,
        weight: document.getElementById("pWeight").value,
        price: document.getElementById("pPrice").value,
        truck_type: document.getElementById("pTruckType").value,
        contact_no: document.getElementById("pContact").value
    };

    try {
        const res = await fetch("/admin/loads/create", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (data.success) {
            alert("Load published successfully!");
            location.reload();
        } else {
            alert(data.message || "Failed to publish load");
        }
    } catch (err) {
        console.error("Post load error:", err);
        alert("Server error posting load");
    }
}