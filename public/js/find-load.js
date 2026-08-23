/* =========================================================
   Find Load Client Side Logic
   File: public/js/find-load.js
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    // 1. Navbar me active tab indicator Fix karna (Blue Bottom Border)
    setActiveNavbarLink();

    // 2. Search form submission handle karna
    const loadSearchForm = document.getElementById("loadSearchForm");
    if (loadSearchForm) {
        loadSearchForm.addEventListener("submit", handleLoadSearch);
    }

    // 3. Agar EJS ne SSR Data nahi render kiya hai ya URL me search param hai, toh AJAX se fetch karein
    checkAndFetchLoads();
});

/**
 * Sync active class on Navbar links based on URL path
 */
function setActiveNavbarLink() {
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll(".nav-link, .navbar nav a, .nav-menu a, nav a");

    navLinks.forEach(link => {
        const href = link.getAttribute("href");
        if (href) {
            link.classList.remove("active");

            // Match exact or partial URL for find-load or find-loads
            if (href === currentPath || 
               (currentPath.includes("find-load") && href.includes("find-load")) ||
               (currentPath.includes("find-loads") && href.includes("find-loads"))) {
                link.classList.add("active");
            }
        }
    });
}

/**
 * Check URL Query Params and Fetch Loads via API if needed
 */
async function checkAndFetchLoads() {
    const loadsGrid = document.getElementById("loadsGrid");
    if (!loadsGrid) return;

    // URL parameters read karein
    const urlParams = new URLSearchParams(window.location.search);
    const pickupParam = urlParams.get("pickup") || "";

    // Input box me query parameter set karein
    const pickupInput = document.getElementById("pickupInput");
    if (pickupInput && pickupParam) {
        pickupInput.value = pickupParam;
    }

    // Agar grid me SSR loads cards pehle se hain, toh fetch na karein
    const existingCards = loadsGrid.querySelectorAll(".load-card");
    if (existingCards.length > 0) {
        return;
    }

    // Dynamic Loading Message
    loadsGrid.innerHTML = `<div class="no-results-box" style="grid-column: 1/-1; text-align:center; padding:30px;">
        <i class="fa-solid fa-spinner fa-spin" style="font-size:2rem; color:#16a34a;"></i>
        <p style="margin-top:10px; color:#64748b;">Loads fetch kiye jaa rahe hain...</p>
    </div>`;

    try {
        // Backend API call (Fallback fetch)
        const endpoint = pickupParam 
            ? `/api/search?type=load&pickup=${encodeURIComponent(pickupParam)}`
            : `/api/loads/nearby`;

        const response = await fetch(endpoint);
        const loads = await response.json();

        renderLoadsGrid(loads);

    } catch (error) {
        console.error("Error fetching loads via Client JS:", error);
        loadsGrid.innerHTML = `<div class="no-results-box" style="grid-column: 1/-1; text-align:center; padding:30px; color:#ef4444;">
            <i class="fa-solid fa-triangle-exclamation" style="font-size:2rem;"></i>
            <p style="margin-top:10px;">Loads load karne me error aaya. Kripya page refresh karein.</p>
        </div>`;
    }
}

/**
 * Render Loads Cards Dynamically in DOM
 */
function renderLoadsGrid(loads) {
    const loadsGrid = document.getElementById("loadsGrid");
    if (!loadsGrid) return;

    if (!loads || !Array.isArray(loads) || loads.length === 0) {
        loadsGrid.innerHTML = `<div class="no-results-box" style="grid-column: 1/-1; text-align:center; padding:40px; color:#64748b;">
            <i class="fa-solid fa-box-open" style="font-size:3rem; color:#cbd5e1; margin-bottom:10px;"></i>
            <p>Abhi koi available load nahi mil raha hai.</p>
        </div>`;
        return;
    }

    let html = "";
    loads.forEach(load => {
        html += `
            <div class="load-card" style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#ffffff; box-shadow:0 4px 6px -1px rgba(0,0,0,0.05); display:flex; flex-direction:column; justify-style:space-between;">
                <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <h3 style="font-size:1.1rem; color:#1e293b; margin:0;"><i class="fa-solid fa-box" style="color:#16a34a; margin-right:6px;"></i> ${load.material_type || load.goods_type || 'General Cargo'}</h3>
                    <span class="status-badge" style="background:#dcfce7; color:#15803d; font-size:0.75rem; font-weight:600; padding:3px 8px; border-radius:20px;">Available</span>
                </div>
                <div class="card-body">
                    <p style="color:#334155; font-size:0.95rem; margin-bottom:8px;"><strong>Route:</strong> ${load.pickup_location || 'N/A'} ➔ ${load.drop_location || 'N/A'}</p>
                    <div style="display:flex; justify-content:space-between; font-size:0.9rem; color:#475569; border-top:1px solid #f1f5f9; padding-top:8px;">
                        <p style="margin:0;"><strong>Weight:</strong> ${load.weight || 'N/A'} Tons</p>
                        <p style="margin:0;"><strong>Price:</strong> ₹${load.price || load.rate || 'Negotiable'}</p>
                    </div>
                </div>
                <div class="card-footer" style="margin-top:15px;">
                    <a href="/login" class="btn-bid" style="display:block; width:100%; text-align:center; padding:9px 0; background-color:#16a34a; color:#ffffff; border-radius:6px; text-decoration:none; font-size:0.9rem; font-weight:600;">Bid On Load</a>
                </div>
            </div>
        `;
    });

    loadsGrid.innerHTML = html;
}

/**
 * Handle Search Form Submit Event
 */
function handleLoadSearch(event) {
    event.preventDefault();
    
    const pickupInput = document.getElementById("pickupInput");
    const pickup = pickupInput ? pickupInput.value.trim() : "";

    // Search query ke saath URL update aur dynamic fetch
    if (pickup) {
        window.location.href = `/find-loads?pickup=${encodeURIComponent(pickup)}`;
    } else {
        window.location.href = `/find-loads`;
    }
}