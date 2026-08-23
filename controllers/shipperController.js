const bcrypt = require("bcryptjs");
const Shipper = require("../models/Shipper");

// 📦 Shipper Registration
exports.shipperRegister = async (req, res) => {
  try {
    const { company_name, name, phone, email, city, state, gst_number, password } = req.body;

    if (!company_name || !name || !phone || !city || !state || !password) {
      return res.status(400).json({ 
        success: false, 
        message: "Company Name, Contact Person, Phone, City, State and Password are required." 
      });
    }

    if (!req.files || !req.files.id_proof) {
      return res.status(400).json({ 
        success: false, 
        message: "ID Proof image is required." 
      });
    }

    // Model method to check duplicate phone number
    const existing = await Shipper.findByPhone(phone);
    if (existing) {
      return res.status(400).json({ 
        success: false, 
        message: "Shipper account already exists with this mobile number." 
      });
    }

    const id_proof = `/uploads/shippers/${req.files.id_proof[0].filename}`;
    const gst_certificate = (req.files.gst_certificate && req.files.gst_certificate[0])
      ? `/uploads/shippers/${req.files.gst_certificate[0].filename}`
      : null;

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save via Model
    const shipperId = await Shipper.create({
      company_name,
      name,
      phone,
      email,
      city,
      state,
      gst_number,
      gst_certificate,
      id_proof,
      password: hashedPassword
    });

    return res.status(201).json({
      success: true,
      message: "Shipper account registered successfully! Pending approval.",
      shipperId
    });

  } catch (error) {
    console.error("Shipper Registration Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error during registration." });
  }
};

exports.registerShipper = exports.shipperRegister;

// 🖼️ Render Shipper Dashboard Page
exports.getDashboardPage = async (req, res) => {
  try {
    const user = req.session?.user || req.user || null;
    return res.render("pages/shipper-dashboard", { user });
  } catch (error) {
    console.error("Error rendering shipper dashboard:", error);
    return res.status(500).send("Server Error");
  }
};