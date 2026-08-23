const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);
const db = require("./db"); // Aapka MySQL database connection pool

// 📦 Session MySQL Table Storage Config
const sessionStore = new MySQLStore({
  clearExpired: true,
  checkExpirationInterval: 900000, // Har 15 mins me expired sessions clean honge
  expiration: 365 * 24 * 60 * 60 * 1000, // 1 Saal (365 Days) tak login valid rahega
  createDatabaseTable: true // Automatic 'sessions' table bana dega DB mein
}, db);

module.exports = session({
  key: "trucksetu_sid",
  secret: process.env.SESSION_SECRET || "trucksetu_super_secret_key_987654321",
  store: sessionStore, // Memory ke bajaye MySQL DB mein store hoga
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // Localhost pe HTTP ke liye false rakhein
    httpOnly: true, // XSS Attack protection
    maxAge: 365 * 24 * 60 * 60 * 1000 // 1 Year Persistent Cookie Expiry
  }
});