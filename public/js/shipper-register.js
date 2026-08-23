"use strict";

let currentStep = 1;

// Update File Input Custom Text
function updateFileLabel(input, targetId) {
    const fileNameSpan = document.getElementById(targetId);
    if (input.files && input.files.length > 0) {
        fileNameSpan.textContent = input.files[0].name;
        fileNameSpan.style.color = "#0d6efd";
        fileNameSpan.style.fontWeight = "600";
    }
}

// Password Visibility Toggle
function togglePasswordVisibility(fieldId, icon) {
    const input = document.getElementById(fieldId);
    if (input.type === "password") {
        input.type = "text";
        icon.className = "fa-solid fa-eye-slash toggle-pwd";
    } else {
        input.type = "password";
        icon.className = "fa-solid fa-eye toggle-pwd";
    }
}

// Show Banner Alerts
function showAlert(message, type = "danger") {
    const alertBox = document.getElementById("alertBox");
    if (!alertBox) return;

    alertBox.className = `alert-box ${type}`;
    alertBox.textContent = message;
    alertBox.style.display = "block";
    
    alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Step Switch Handler
function goToStep(step) {
    const alertBox = document.getElementById("alertBox");
    if (alertBox) alertBox.style.display = "none";

    // Validate Step 1 Before Proceeding
    if (step === 2) {
        const companyName = document.getElementById("company_name")?.value.trim();
        const name = document.getElementById("name")?.value.trim();
        const phone = document.getElementById("phone")?.value.trim();
        const city = document.getElementById("city")?.value.trim();
        const state = document.getElementById("state")?.value.trim();

        if (!companyName || !name || !city || !state) {
            showAlert("Please fill out all required business fields in Step 1.", "danger");
            return;
        }

        if (!phone || phone.length !== 10) {
            showAlert("Please enter a valid 10-digit mobile number.", "danger");
            return;
        }
    }

    currentStep = step;

    // Toggle Content Views
    document.getElementById("step1Content").classList.toggle("active", step === 1);
    document.getElementById("step2Content").classList.toggle("active", step === 2);

    // Update Wizard Header
    const step1Indicator = document.getElementById("step1Indicator");
    const step2Indicator = document.getElementById("step2Indicator");
    const stepLine = document.getElementById("stepLine");

    if (step === 2) {
        step1Indicator.className = "step-item completed";
        step2Indicator.className = "step-item active";
        stepLine.className = "step-line active";
    } else {
        step1Indicator.className = "step-item active";
        step2Indicator.className = "step-item";
        stepLine.className = "step-line";
    }
}

// Final Submission Handler
async function handleShipperRegister(e) {
    e.preventDefault();

    const alertBox = document.getElementById("alertBox");
    const submitBtn = document.getElementById("submitBtn");
    const form = document.getElementById("shipperForm");

    if (alertBox) alertBox.style.display = "none";

    // Final KYC Validations
    const password = document.getElementById("password")?.value;
    if (!password || password.length < 6) {
        showAlert("Password must be at least 6 characters long.", "danger");
        return;
    }

    const idProof = document.getElementById("id_proof");
    if (!idProof.files || idProof.files.length === 0) {
        showAlert("Please select an ID Proof document (Aadhaar / PAN Card).", "danger");
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Processing Registration...`;
    }

    const formData = new FormData(form);

    try {
        const response = await fetch("/api/auth/register-shipper", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (data.success) {
            showAlert(`${data.message} Redirecting to login...`, "success");
            
            setTimeout(() => {
                window.location.href = "/login";
            }, 1500);
        } else {
            showAlert(data.message || "Registration failed. Please check your form data.", "danger");
        }
    } catch (err) {
        console.error("Shipper Registration Error:", err);
        showAlert("Server connection failed. Please try again later.", "danger");
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<span>Submit Registration</span> <i class="fa-solid fa-check-double"></i>`;
        }
    }
}