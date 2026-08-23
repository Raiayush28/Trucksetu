const jwt = require("jsonwebtoken");

/**
 * 1. Base Authentication Middleware
 * Checks JWT Token (Header/Cookie) OR Express Session
 */
const verifyAuth = (req, res, next) => {
    let token = null;

    // A. Check Authorization Header (Bearer token pattern)
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.split(" ")[1];
    } else if (authHeader) {
        token = authHeader;
    }

    // B. Check Cookie
    if (!token && req.cookies && req.cookies.token) {
        token = req.cookies.token;
    }

    // C. Verify JWT if found
    if (token) {
        try {
            const secret = process.env.JWT_SECRET || "secret123";
            const decoded = jwt.verify(token, secret);
            req.user = decoded; // Attach user payload
            return next();
        } catch (err) {
            console.error("JWT Verification Error:", err.message);
        }
    }

    // D. Fallback: Check Express Session
    if (req.session && req.session.user) {
        req.user = req.session.user;
        return next();
    }

    // E. Unauthorized Response (STRICT JSON for API calls)
    if (req.originalUrl.startsWith("/api") || req.xhr || req.headers.accept?.includes("json")) {
        return res.status(401).json({ success: false, message: "Unauthorized. Please login first." });
    }
    
    return res.redirect("/login");
};

/**
 * 2. Role-based Guard for Shippers
 */
const checkShipperRole = (req, res, next) => {
    const user = req.user;

    if (user && user.role && user.role !== "shipper") {
        if (req.originalUrl.startsWith("/api") || req.xhr || req.headers.accept?.includes("json")) {
            return res.status(403).json({ success: false, message: "Access denied. Shipper account required." });
        }
        return res.redirect("/login");
    }

    next();
};

/**
 * 3. Role-based Guard for Drivers
 */
const checkDriverRole = (req, res, next) => {
    const user = req.user;

    if (user && user.role && user.role !== "driver") {
        if (req.originalUrl.startsWith("/api") || req.xhr || req.headers.accept?.includes("json")) {
            return res.status(403).json({ success: false, message: "Access denied. Driver account required." });
        }
        return res.redirect("/login");
    }

    next();
};

// Express Chained Middlewares (Run verifyAuth FIRST, then check Role)
const isShipper = [verifyAuth, checkShipperRole];
const isDriver = [verifyAuth, checkDriverRole];

module.exports = {
    verifyAuth,
    isShipper,
    isDriver
};