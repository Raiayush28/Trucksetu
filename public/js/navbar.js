/* =========================================================
   TruckSetu Header Navbar & Session Automation Logic
   File: public/js/navbar.js
   ========================================================= */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  // 1. Current Page Navbar Link Highlighting (Home / Find Load / Find Truck)
  highlightActiveNavLinks();

  // 2. Click event par instant active class switch karna
  initNavLinkClickSync();

  // 3. Mobile Drawer Navigation Setup
  initMobileNavigation();

  // 4. User Authentication & Profile Dropdown Setup
  initUserSessionState();
});

/**
 * Sync active class on Navbar links based on current URL path
 */
function highlightActiveNavLinks() {
  const currentPath = window.location.pathname.toLowerCase().replace(/\/$/, "");
  const currentHash = window.location.hash.toLowerCase();
  const navLinks = document.querySelectorAll(".nav-menu .nav-link");

  navLinks.forEach((link) => {
    link.classList.remove("active");
    const href = (link.getAttribute("href") || "").toLowerCase().trim();

    // 1. Exact path match (Home /)
    if ((currentPath === "" || currentPath === "/") && (href === "/" || href === "")) {
      if (!currentHash || href === currentHash) {
        link.classList.add("active");
      }
    } 
    // 2. Find Load / Find Loads match
    else if (
      (currentPath.includes("find-load") || currentPath.includes("find-loads")) &&
      (href.includes("find-load") || href.includes("find-loads"))
    ) {
      link.classList.add("active");
    } 
    // 3. Find Truck / Find Trucks match
    else if (
      (currentPath.includes("find-truck") || currentPath.includes("find-trucks")) &&
      (href.includes("find-truck") || href.includes("find-trucks"))
    ) {
      link.classList.add("active");
    }
    // 4. Hash section match (#services)
    else if (currentHash && href.includes(currentHash)) {
      link.classList.add("active");
    }
  });
}

/**
 * Click karte hi turant clicked link par active class lagana
 */
function initNavLinkClickSync() {
  const navLinks = document.querySelectorAll(".nav-menu .nav-link");

  navLinks.forEach((link) => {
    link.addEventListener("click", function () {
      navLinks.forEach((l) => l.classList.remove("active"));
      this.classList.add("active");
    });
  });
}

/**
 * Mobile Drawer Menu Handlers
 */
function initMobileNavigation() {
  const hamburgerBtn = document.getElementById("hamburgerBtn");
  const navBackdrop = document.getElementById("navBackdrop");

  if (hamburgerBtn) {
    hamburgerBtn.addEventListener("click", toggleMobileMenu);
  }

  if (navBackdrop) {
    navBackdrop.addEventListener("click", closeMobileMenu);
  }
}

function toggleMobileMenu() {
  const navMenu = document.getElementById("navMenu");
  const backdrop = document.getElementById("navBackdrop");
  const icon = document.getElementById("hamburgerIcon");

  if (!navMenu || !backdrop) return;

  const isActive = navMenu.classList.toggle("mobile-active");
  backdrop.classList.toggle("active", isActive);

  if (isActive) {
    if (icon) icon.className = "fa-solid fa-xmark";
    document.body.style.overflow = "hidden";
  } else {
    if (icon) icon.className = "fa-solid fa-bars";
    document.body.style.overflow = "auto";
  }
}

function closeMobileMenu() {
  const navMenu = document.getElementById("navMenu");
  const backdrop = document.getElementById("navBackdrop");
  const icon = document.getElementById("hamburgerIcon");

  if (navMenu) navMenu.classList.remove("mobile-active");
  if (backdrop) backdrop.classList.remove("active");
  if (icon) icon.className = "fa-solid fa-bars";
  document.body.style.overflow = "auto";
}

/**
 * Session & Profile State Management
 */
function initUserSessionState() {
  const authContainer = document.getElementById("authContainer");
  const profileContainer = document.getElementById("profileContainer");
  const avatarBtn = document.getElementById("avatarBtn");
  const profileDropdown = document.getElementById("profileDropdown");
  const userInitial = document.getElementById("userInitial");
  const profileName = document.getElementById("profileName");
  const profileRole = document.getElementById("profileRole");
  const dashboardLink = document.getElementById("dashboardLink");
  const logoutBtn = document.getElementById("logoutBtn");

  // Retrieve Unified Token & User Session Data
  const token =
    localStorage.getItem("token") || localStorage.getItem("driverToken");
  const userData = JSON.parse(
    localStorage.getItem("userData") ||
      localStorage.getItem("user") ||
      localStorage.getItem("driver") ||
      "null"
  );

  // Authenticated State
  if (token || userData) {
    if (authContainer) authContainer.style.display = "none";
    if (profileContainer) profileContainer.style.display = "block";

    const name = userData?.name || "TruckSetu User";
    const role = userData?.role || "User";

    if (userInitial) userInitial.textContent = name.charAt(0).toUpperCase();
    if (profileName) profileName.textContent = name;
    if (profileRole) profileRole.textContent = role.toUpperCase();

    // Dynamic Dashboard Redirection (Driver vs Shipper vs Broker)
    if (dashboardLink) {
      const lowerRole = role.toLowerCase();
      if (lowerRole.includes("driver")) {
        dashboardLink.href = "/driver-dashboard";
      } else if (lowerRole.includes("shipper")) {
        dashboardLink.href = "/shipper-dashboard";
      } else if (lowerRole.includes("broker")) {
        dashboardLink.href = "/broker-dashboard";
      } else {
        dashboardLink.href = "/dashboard";
      }
    }
  } else {
    // Logged-out State
    if (authContainer) authContainer.style.display = "block";
    if (profileContainer) profileContainer.style.display = "none";
  }

  // Toggle Profile Dropdown
  if (avatarBtn && profileDropdown) {
    avatarBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = profileDropdown.classList.toggle("show");
      avatarBtn.setAttribute("aria-expanded", isOpen);
    });
  }

  // Close Dropdown on Outside Click
  document.addEventListener("click", (e) => {
    if (profileContainer && !profileContainer.contains(e.target)) {
      if (profileDropdown) profileDropdown.classList.remove("show");
      if (avatarBtn) avatarBtn.setAttribute("aria-expanded", "false");
    }
  });

  // ESC Key Listener for Accessibility
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (profileDropdown) profileDropdown.classList.remove("show");
      closeMobileMenu();
    }
  });

  // Logout Handler with Backend API & Local Storage Clear
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      if (confirm("Are you sure you want to logout?")) {
        try {
          await fetch("/api/auth/logout", {
            method: "POST",
            headers: { "Content-Type": "application/json" }
          });
        } catch (err) {
          console.error("Logout API Request Error:", err);
        } finally {
          localStorage.clear();
          window.location.href = "/login";
        }
      }
    });
  }
}