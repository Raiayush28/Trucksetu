const express = require("express");
const path = require("path");
const dotenv = require("dotenv");
const flash = require("connect-flash");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

dotenv.config();

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

// 🔌 Socket.io Setup
const io = new Server(server, { 
  cors: { 
    origin: true, 
    credentials: true 
  } 
});

// 📦 Database & Socket Handlers
require("./config/db");
require("./sockets/socketHandler")(io);
app.set("io", io);

// 🧠 Middlewares & Static Config
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Public and Uploaded Document Static Files
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(require("./config/session"));
app.use(flash());

// 🎨 View Engine Configuration
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// 🌐 Global Request Variables
app.use((req, res, next) => {
  res.locals.user = req.session ? req.session.user : null;
  res.locals.admin = req.session ? req.session.admin : null;
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  next();
});

// 🛡️ 1. ADMIN PANEL ROUTE MOUNTING (Dedicated /admin prefix)
app.use("/admin", require("./routes/adminRoutes"));

// 📡 2. ALL USER & CORE EXPRESS ROUTE MOUNTINGS
app.use("/", require("./routes/authRoutes"));
app.use("/", require("./routes/driverRoutes"));
app.use("/", require("./routes/shipperRoutes"));
app.use("/", require("./routes/brokerRoutes"));
app.use("/", require("./routes/loadRoutes"));
app.use("/", require("./routes/biddingRoutes"));
app.use("/", require("./routes/indexRoutes"));

// 🔌 3. API ROUTES
app.use("/api", require("./routes/searchRoutes"));

// ⚡ Dynamic EJS Page View Renderer (Safe Bypass for APIs and Admin)
app.get("/:page", (req, res, next) => {
  const page = req.params.page;

  // Strict check: Ignore API routes, Admin routes, files with extensions, and favicons
  if (
    req.originalUrl.startsWith("/api") || 
    req.originalUrl.startsWith("/admin") || 
    page.includes(".") || 
    page === "favicon.ico"
  ) {
    return next();
  }

  res.render(`pages/${page}`, (err, html) => {
    if (err) return next();
    res.send(html);
  });
});

// 🛠️ API Fallback Handler (Fixed wildcard syntax for Node.js / Express)
app.all("/api/*splat", (req, res) => {
  console.warn(`❌ Unmatched API Call: [${req.method}] ${req.originalUrl}`);
  return res.status(404).json({
    success: false,
    message: `API Endpoint Not Found: ${req.method} ${req.originalUrl}`
  });
});

// 404 Page Fallback for Non-API HTML Page Requests
app.use((req, res) => {
  res.status(404).render("pages/404", (err, html) => {
    if (err) res.status(404).send("404 - Page Not Found");
    else res.send(html);
  });
});

// 🚀 Server Start
server.listen(PORT, () => {
  console.log(`🚛 TruckSetu Server running on http://localhost:${PORT}`);
});