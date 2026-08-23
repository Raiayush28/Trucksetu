"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("adminLoginForm");
    const submitBtn = document.getElementById("adminLoginBtn");

    if (loginForm && submitBtn) {
        loginForm.addEventListener("submit", () => {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Authenticating...';
        });
    }
});