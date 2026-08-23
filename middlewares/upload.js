const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Ensure upload directories exist
const createDir = (dirPath) => {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        let dest = path.join(__dirname, "../public/uploads/users");

        if (req.originalUrl.includes("driver")) {
            dest = path.join(__dirname, "../public/uploads/drivers");
        } else if (req.originalUrl.includes("fleet")) {
            dest = path.join(__dirname, "../public/uploads/fleets");
        } else if (req.originalUrl.includes("shipper")) {
            dest = path.join(__dirname, "../public/uploads/shippers");
        }

        createDir(dest);
        cb(null, dest);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname);
        cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype === "application/pdf";

    if (extname && mimetype) {
        return cb(null, true);
    }
    cb(new Error("Only images (JPG, PNG, WEBP) and PDF files are allowed!"));
};

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: fileFilter
});

// Document Upload Fields Export
const uploadDriverDocs = upload.fields([
    { name: "profile_photo", maxCount: 1 },
    { name: "license_image", maxCount: 1 },
    { name: "rc_image", maxCount: 1 },
    { name: "insurance_image", maxCount: 1 }
]);

const uploadShipperDocs = upload.fields([
    { name: "gst_certificate", maxCount: 1 },
    { name: "id_proof", maxCount: 1 }
]);

const uploadFleetDocs = upload.fields([
    { name: "gst_certificate", maxCount: 1 },
    { name: "company_pan", maxCount: 1 },
    { name: "owner_id_proof", maxCount: 1 }
]);

module.exports = { 
    uploadDriverDocs, 
    uploadShipperDocs, 
    uploadFleetDocs 
};