/* =========================================================
   TruckSetu Home Page Automation & Search Logic
   File: public/js/main.js
   ========================================================= */

let currentSearchType = 'truck';

document.addEventListener("DOMContentLoaded", () => {
    initScrollCounterObserver();
});

/**
 * Switch Search Tab Widget State Dynamically (Find Truck vs Find Load)
 * @param {string} type - 'truck' or 'load'
 */
function switchSearchTab(type) {
    currentSearchType = type;
    
    const tabTruck = document.getElementById("tabFindTruck");
    const tabLoad = document.getElementById("tabFindLoad");
    const lblType = document.getElementById("lblType");
    const selectBox = document.getElementById("truckMaterialType");
    const submitBtnText = document.getElementById("submitBtnText");
    const lblPickup = document.getElementById("lblPickup");
    
    const searchTypeHidden = document.getElementById("searchType");
    if (searchTypeHidden) {
        searchTypeHidden.value = type;
    }

    if (type === 'truck') {
        if (tabTruck) tabTruck.classList.add("active");
        if (tabLoad) tabLoad.classList.remove("active");
        
        if (lblType) lblType.innerHTML = '<i class="fa-solid fa-truck-ramp-box"></i> Truck / Vehicle Type';
        if (selectBox && selectBox.options.length > 0) selectBox.options[0].text = "Select Vehicle Type";
        if (submitBtnText) submitBtnText.innerText = "Search Trucks";
        if (lblPickup) lblPickup.innerHTML = '<i class="fa-solid fa-location-dot"></i> Pickup City / Location';
        
    } else {
        if (tabLoad) tabLoad.classList.add("active");
        if (tabTruck) tabTruck.classList.remove("active");
        
        if (lblType) lblType.innerHTML = '<i class="fa-solid fa-boxes-stacked"></i> Material / Freight Type';
        if (selectBox && selectBox.options.length > 0) selectBox.options[0].text = "Select Material Type";
        if (submitBtnText) submitBtnText.innerText = "Search Loads";
        if (lblPickup) lblPickup.innerHTML = '<i class="fa-solid fa-location-dot"></i> Pickup City / Location';

        // "Find Load" select hone par nearby loads automatically fetch karein
        fetchNearbyLoadsOnPage();
    }
}

/**
 * Fetch and Display Nearby Available Loads Automatically On Page
 */
async function fetchNearbyLoadsOnPage() {
    const resultsSection = document.getElementById("resultsSection");
    const resultsContainer = document.getElementById("resultsContainer");
    const resultsTitle = document.getElementById("resultsTitle");

    if (!resultsSection || !resultsContainer) return;

    resultsSection.style.display = "block";
    if (resultsTitle) resultsTitle.innerHTML = `<i class="fa-solid fa-bolt" style="color:#f59e0b; margin-right:8px;"></i> Live Available Freight & Loads`;
    resultsContainer.innerHTML = `
        <div class="results-loading-state">
            <i class="fa-solid fa-circle-notch fa-spin"></i>
            <p>Fetching active verified loads nearby...</p>
        </div>
    `;

    try {
        const response = await fetch("/api/loads/nearby");
        if (!response.ok) throw new Error("API response error");

        const loads = await response.json();

        if (!loads || loads.length === 0) {
            resultsContainer.innerHTML = `
                <div class="results-empty-state">
                    <i class="fa-solid fa-box-open"></i>
                    <p>Filhal koi active load available nahi mila.</p>
                </div>
            `;
            return;
        }

        renderLoadsGrid(loads);

    } catch (err) {
        console.error("Error fetching nearby loads:", err);
        resultsContainer.innerHTML = `
            <div class="results-empty-state">
                <i class="fa-solid fa-triangle-exclamation" style="color:#ef4444;"></i>
                <p>Nearby loads fetch karne me issue aaya. Kripya dobara refresh karein.</p>
            </div>
        `;
    }
}

/**
 * Handle Hero Search Submission (In-Page AJAX Search or Redirect Fallback)
 * @param {Event} event
 */
async function handleHeroSearch(event) {
    event.preventDefault();

    const pickupInput = document.getElementById("pickupCity");
    const dropInput = document.getElementById("dropCity");
    const selectBox = document.getElementById("truckMaterialType");

    const pickup = pickupInput ? pickupInput.value.trim() : "";
    const drop = dropInput ? dropInput.value.trim() : "";
    const type = selectBox ? selectBox.value : "";

    const resultsSection = document.getElementById("resultsSection");
    const resultsContainer = document.getElementById("resultsContainer");
    const resultsTitle = document.getElementById("resultsTitle");

    if (resultsSection && resultsContainer) {
        resultsSection.style.display = "block";
        if (resultsTitle) {
            resultsTitle.innerHTML = currentSearchType === "truck" 
                ? `<i class="fa-solid fa-truck-fast" style="color:#2563eb; margin-right:8px;"></i> Available Trucks ${pickup ? 'in ' + pickup : ''}` 
                : `<i class="fa-solid fa-boxes-stacked" style="color:#16a34a; margin-right:8px;"></i> Available Loads ${pickup ? 'from ' + pickup : ''}`;
        }
        
        resultsContainer.innerHTML = `
            <div class="results-loading-state">
                <i class="fa-solid fa-circle-notch fa-spin"></i>
                <p>Searching verified ${currentSearchType}s...</p>
            </div>
        `;

        try {
            const queryParams = new URLSearchParams({
                type: currentSearchType,
                pickup: pickup,
                drop: drop,
                materialType: type
            });

            const response = await fetch(`/api/search?${queryParams.toString()}`);
            const data = await response.json();

            if (!data || data.length === 0) {
                resultsContainer.innerHTML = `
                    <div class="results-empty-state">
                        <i class="fa-solid fa-magnifying-glass"></i>
                        <p>Iss location par koi ${currentSearchType} nahi mila.</p>
                    </div>
                `;
                return;
            }

            if (currentSearchType === "truck") {
                renderTrucksGrid(data);
            } else {
                renderLoadsGrid(data);
            }

            resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

        } catch (err) {
            console.error("In-page search error:", err);
            resultsContainer.innerHTML = `
                <div class="results-empty-state">
                    <i class="fa-solid fa-triangle-exclamation" style="color:#ef4444;"></i>
                    <p>Search query execute nahi ho saki.</p>
                </div>
            `;
        }

    } else {
        const queryParams = new URLSearchParams({ pickup, drop, type });
        if (currentSearchType === 'truck') {
            window.location.href = `/find-truck?${queryParams.toString()}`;
        } else {
            window.location.href = `/find-loads?${queryParams.toString()}`;
        }
    }
}

/**
 * Render Trucks Cards Dynamically (Full-Width Slider)
 */
function renderTrucksGrid(trucks) {
    const resultsContainer = document.getElementById("resultsContainer");
    if (!resultsContainer) return;

    let html = `<div class="pro-horizontal-track">`;
    
    trucks.forEach(truck => {
        html += `
            <div class="pro-slider-card">
                <div class="pro-card-header">
                    <div class="pro-icon-box truck-icon">
                        <i class="fa-solid fa-truck-moving"></i>
                    </div>
                    <div>
                        <h4>${truck.truck_type || 'Commercial Carrier'}</h4>
                        <span class="pro-badge verified"><i class="fa-solid fa-circle-check"></i> Verified</span>
                    </div>
                </div>

                <div class="pro-card-body">
                    <div class="pro-route-row">
                        <span class="location-pill"><i class="fa-solid fa-location-dot"></i> ${truck.current_location || truck.city || 'Pan-India'}</span>
                    </div>
                    <div class="pro-meta-grid">
                        <div class="meta-item">
                            <span class="meta-label">Driver</span>
                            <span class="meta-value">${truck.driver_name || truck.name || 'Assigned Driver'}</span>
                        </div>
                        <div class="meta-item">
                            <span class="meta-label">Capacity</span>
                            <span class="meta-value">${truck.capacity ? truck.capacity + ' MT' : 'Standard'}</span>
                        </div>
                    </div>
                </div>

                <div class="pro-card-footer">
                    <a href="/login" class="btn-pro-action btn-blue">
                        <span>Book Truck Now</span>
                        <i class="fa-solid fa-arrow-right"></i>
                    </a>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    resultsContainer.innerHTML = html;
}

/**
 * Render Loads Cards Dynamically (Full-Width Slider)
 */
function renderLoadsGrid(loads) {
    const resultsContainer = document.getElementById("resultsContainer");
    if (!resultsContainer) return;

    let html = `<div class="pro-horizontal-track">`;
    
    loads.forEach(load => {
        html += `
            <div class="pro-slider-card">
                <div class="pro-card-header">
                    <div class="pro-icon-box load-icon">
                        <i class="fa-solid fa-boxes-packing"></i>
                    </div>
                    <div>
                        <h4>${load.material_type || load.goods_type || 'Commercial Freight'}</h4>
                        <span class="pro-badge live"><i class="fa-solid fa-circle-dot"></i> Ready to Move</span>
                    </div>
                </div>

                <div class="pro-card-body">
                    <div class="pro-route-display">
                        <div class="route-node">
                            <span class="node-bullet from"></span>
                            <span class="city-name">${load.pickup_location || 'Pickup City'}</span>
                        </div>
                        <div class="route-line-connector">
                            <i class="fa-solid fa-arrow-right-long"></i>
                        </div>
                        <div class="route-node">
                            <span class="node-bullet to"></span>
                            <span class="city-name">${load.drop_location || 'Drop City'}</span>
                        </div>
                    </div>

                    <div class="pro-meta-grid">
                        <div class="meta-item">
                            <span class="meta-label">Weight</span>
                            <span class="meta-value">${load.weight ? load.weight + ' MT' : 'Full Load'}</span>
                        </div>
                        <div class="meta-item">
                            <span class="meta-label">Offer Rate</span>
                            <span class="meta-value highlight">₹${load.price ? Number(load.price).toLocaleString("en-IN") : 'Negotiable'}</span>
                        </div>
                    </div>
                </div>

                <div class="pro-card-footer">
                    <a href="/login" class="btn-pro-action btn-green">
                        <span>Place Direct Bid</span>
                        <i class="fa-solid fa-gavel"></i>
                    </a>
                </div>
            </div>
        `;
    });

    html += '</div>';
    resultsContainer.innerHTML = html;
}

/**
 * Trigger Animated Numerical Counters On Scroll
 */
function initScrollCounterObserver() {
    const statsSection = document.querySelector('.stats-counter-section');
    if (!statsSection) return;

    let animated = false;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !animated) {
                runCounterAnimation();
                animated = true;
            }
        });
    }, { threshold: 0.3 });

    observer.observe(statsSection);
}

function runCounterAnimation() {
    const counters = document.querySelectorAll('.counter');
    
    counters.forEach(counter => {
        const target = +counter.getAttribute('data-target');
        if (target === 0) {
            counter.innerText = "0";
            return;
        }

        const duration = 2000;
        const stepTime = 20;
        const totalSteps = duration / stepTime;
        const step = Math.ceil(target / totalSteps);

        let current = 0;
        const timer = setInterval(() => {
            current += step;
            if (current >= target) {
                counter.innerText = target.toLocaleString("en-IN");
                clearInterval(timer);
            } else {
                counter.innerText = current.toLocaleString("en-IN");
            }
        }, stepTime);
    });
}

/**
 * Toggle FAQ Accordion State
 * @param {HTMLElement} buttonElement
 */
function toggleFaq(buttonElement) {
    const faqItem = buttonElement.parentElement;
    const answer = faqItem.querySelector('.faq-answer');
    const isActive = faqItem.classList.contains("active");

    document.querySelectorAll('.faq-item').forEach(item => {
        item.classList.remove('active');
        const ans = item.querySelector('.faq-answer');
        if (ans) ans.style.display = 'none';
    });

    if (!isActive) {
        faqItem.classList.add('active');
        if (answer) answer.style.display = 'block';
    }
}