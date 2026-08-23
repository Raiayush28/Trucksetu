"use strict";

let currentStep = 1;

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

function showAlert(message, type = "danger") {
    const alertBox = document.getElementById("alertBox");
    alertBox.className = `alert-box ${type}`;
    alertBox.textContent = message;
    alertBox.style.display = "block";
}

function hideAlert() {
    document.getElementById("alertBox").style.display = "none";
}

function nextStep(step) {
    hideAlert();
    if (!validateStep(step)) return;

    document.getElementById(`formStep${step}`).style.display = "none";
    document.getElementById(`stepIndicator${step}`).classList.remove("active");
    document.getElementById(`stepIndicator${step}`).classList.add("completed");

    currentStep = step + 1;
    document.getElementById(`formStep${currentStep}`).style.display = "block";
    document.getElementById(`stepIndicator${currentStep}`).classList.add("active");
}

function prevStep(step) {
    hideAlert();

    document.getElementById(`formStep${step}`).style.display = "none";
    document.getElementById(`stepIndicator${step}`).classList.remove("active");

    currentStep = step - 1;
    document.getElementById(`formStep${currentStep}`).style.display = "block";
    document.getElementById(`stepIndicator${currentStep}`).classList.add("active");
    document.getElementById(`stepIndicator${currentStep}`).classList.remove("completed");
}

function validateStep(step) {
    if (step === 1) {
        const name = document.getElementById("name").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const city = document.getElementById("city").value.trim();
        const state = document.getElementById("state").value.trim();
        const pwd = document.getElementById("password").value;

        if (!name || !phone || !city || !state || !pwd) {
            showAlert("Please fill in all personal details.");
            return false;
        }
        if (phone.length !== 10) {
            showAlert("Mobile number must be exactly 10 digits.");
            return false;
        }
        if (pwd.length < 6) {
            showAlert("Password must be at least 6 characters.");
            return false;
        }
    } else if (step === 2) {
        const vehicleType = document.getElementById("vehicle_type").value;
        const vehicleNumber = document.getElementById("vehicle_number").value.trim();

        if (!vehicleType || !vehicleNumber) {
            showAlert("Please select vehicle type and enter vehicle number.");
            return false;
        }
    }
    return true;
}

async function handleDriverRegister(e) {
    e.preventDefault();
    hideAlert();

    // FormData used because images are involved
    const formElement = document.getElementById("driverForm");
    const formData = new FormData(formElement);

    const submitBtn = document.getElementById("submitBtn");
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Registering...`;

    try {
        const response = await fetch("/api/auth/register-driver", {
            method: "POST",
            body: formData // Sends binary image files + text inputs
        });

        const data = await response.json();

        if (data.success) {
            showAlert("Driver Account Created Successfully! Redirecting to login...", "success");
            setTimeout(() => {
                window.location.href = "/login";
            }, 1200);
        } else {
            showAlert(data.message || "Registration failed. Please try again.");
        }
    } catch (error) {
        console.error("Driver Register Error:", error);
        showAlert("Server connection failed.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>Register Driver</span> <i class="fa-solid fa-circle-check"></i>`;
    }
}