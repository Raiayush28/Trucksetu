const db = require("../config/db");
const bcrypt = require("bcryptjs");

// ================= REGISTER PAGE
exports.getRegister = (req, res) => {
  res.render("pages/broker-register");
};

// ================= LOGIN PAGE
exports.getLogin = (req, res) => {
  res.render("pages/broker-login");
};

// ================= REGISTER
exports.register = async (req, res) => {
  try {
    const { name, phone, company, city, password } = req.body;

    if (!name || !phone || !company || !city || !password) {
      return res.json({
        success: false,
        message: "All fields required"
      });
    }

    const [existing] = await db.query(
      "SELECT * FROM brokers WHERE phone = ?",
      [phone]
    );

    if (existing.length > 0) {
      return res.json({
        success: false,
        message: "Broker already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      "INSERT INTO brokers (name, phone, company, city, password) VALUES (?, ?, ?, ?, ?)",
      [name, phone, company, city, hashedPassword]
    );

    return res.json({
      success: true,
      message: "Registered successfully"
    });

  } catch (err) {
    console.error("❌ REGISTER ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

// ================= LOGIN (🔥 FIXED)
exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    const [result] = await db.query(
      "SELECT * FROM brokers WHERE phone = ?",
      [phone]
    );

    if (result.length === 0) {
      return res.json({
        success: false,
        message: "User not found"
      });
    }

    const broker = result[0];

    const isMatch = await bcrypt.compare(password, broker.password);

    if (!isMatch) {
      return res.json({
        success: false,
        message: "Wrong password"
      });
    }

    // ✅ SESSION SAVE
    req.session.broker = {
      id: broker.id,
      name: broker.name
    };

    return res.json({
      success: true,
      message: "Login successful"
    });

  } catch (err) {
    console.error("❌ LOGIN ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

// ================= DASHBOARD
exports.dashboard = (req, res) => {
  if (!req.session.broker) {
    return res.redirect("/broker-login"); // 🔥 FIXED URL
  }

  res.render("pages/broker-dashboard", {
    broker: req.session.broker
  });
};

// ================= LOGOUT
exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect("/broker-login"); // 🔥 FIXED
  });
};