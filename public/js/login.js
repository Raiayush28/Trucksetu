"use strict";

/**
 * Toggle Password Input Visibility
 */
function togglePassword() {
    const pwdInput = document.getElementById("password");
    const toggleIcon = document.getElementById("togglePwd");

    if (pwdInput.type === "password") {
        pwdInput.type = "text";
        toggleIcon.className = "fa-solid fa-eye-slash toggle-pwd";
    } else {
        pwdInput.type = "password";
        toggleIcon.className = "fa-solid fa-eye toggle-pwd";
    }
}

/**
 * Show Alert Message
 */
function showAlert(message, type = "danger") {
    const alertBox = document.getElementById("alertBox");
    if (!alertBox) return;
    alertBox.className = `alert-box ${type}`;
    alertBox.textContent = message;
    alertBox.style.display = "block";
}

function hideAlert() {
    const alertBox = document.getElementById("alertBox");
    if (alertBox) alertBox.style.display = "none";
}

/**
 * Handle Login Form Submit
 */
async function handleLogin(e) {
    e.preventDefault();
    hideAlert();

    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    const loginBtn = document.getElementById("loginBtn");

    if (phone.length !== 10) {
        showAlert("Please enter a valid 10-digit mobile number.");
        return;
    }

    loginBtn.disabled = true;
    loginBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Logging in...`;

    try {
        // 🔥 FIX: Direct "/login" hit karein
        const response = await fetch("/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone, password })
        });

        const data = await response.json();

        if (data.success) {
            showAlert("Login successful! Redirecting...", "success");

            // Save session tokens
            if (data.token) localStorage.setItem("token", data.token);
            if (data.user) localStorage.setItem("user", JSON.stringify(data.user));

            setTimeout(() => {
                window.location.href = data.redirectUrl || "/dashboard";
            }, 800);
        } else {
            showAlert(data.message || "Invalid phone number or password.");
        }
    } catch (error) {
        console.error("Login Error:", error);
        showAlert("Server connection error. Please try again.");
    } finally {
        loginBtn.disabled = false;
        loginBtn.innerHTML = `<span>Login</span> <i class="fa-solid fa-arrow-right"></i>`;
    }
}