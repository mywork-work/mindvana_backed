import express from "express";
import httpStatus from "http-status";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import xss from "xss-clean";
import mongoSanitize from "express-mongo-sanitize";
import hpp from "hpp";

import GlobalErrorHandler from "./app/middleware/globalErrorHandler.js";
import router from "./app/routes/index.js";

const app = express();

app.set("trust proxy", 1);

/* ================================
   CORS CONFIG - FIXED (MUST COME FIRST)
================================ */
// Define CORS options
const corsOptions = {
  origin: ["https://hotel.warriach.online", "http://localhost:3000", "http://localhost:5173"],
  credentials: true, // Enable if you need cookies/auth headers
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin"],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  preflightContinue: false,
  optionsSuccessStatus: 204,
  maxAge: 86400, // 24 hours
};

// Apply CORS middleware globally
app.use(cors(corsOptions));

// Handle preflight requests explicitly
app.options("*", cors(corsOptions));

/* ================================
   SECURITY MIDDLEWARES
================================ */
app.use(
  helmet({
    // IMPORTANT: Disable or configure cross-origin headers for static files
    crossOriginResourcePolicy: { policy: "cross-origin" }, // Fixed
    crossOriginEmbedderPolicy: false, // Needed for image loading
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:", "http:", "blob:"],
        connectSrc: ["'self'", "https://builder.warriach.online", "https://hotel.warriach.online"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
      },
    },
  })
);

app.use(xss());
app.use(mongoSanitize());
app.use(hpp());

/* ================================
   LOGGING
================================ */
app.use(morgan("dev"));

/* ================================
   RATE LIMITING - EXCLUDE OPTIONS REQUESTS
================================ *
/* ================================
   BODY & COOKIE PARSERS
================================ */
app.use(cookieParser());
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(express.json());


/* ================================
   STATIC FILES - FIXED
================================ */
// Remove the custom middleware for static files and let CORS handle it
app.use("/uploads", express.static("public/uploads"));

/* ================================
   TEST ROUTE for images
================================ */
app.get("/api/test-image", (req, res) => {
  // Test if images can be served
  res.status(httpStatus.OK).json({
    success: true,
    message: "Image server is running",
    imageUrl: "/uploads/profileImage-1767613575029-193775980.jpg",
    note: "Ensure the file exists in public/uploads/"
  });
});

/* ================================
   ROOT TEST ROUTE
================================ */
app.get("/api/test", (req, res) => {
  res.status(httpStatus.OK).json({
    success: true,
    message: "The server is running securely 🚀",
  });
});

/* ================================
   API ROUTES
================================ */
app.use("/api/v1", router);

/* ================================
   GLOBAL ERROR HANDLER
================================ */
app.use(GlobalErrorHandler);

/* ================================
   404 HANDLER
================================ */
app.use((req, res) => {
  res.status(httpStatus.NOT_FOUND).json({
    success: false,
    message: "API NOT FOUND!",
    error: {
      path: req.originalUrl,
      message: "Your requested path is not found!",
    },
  });
});

export default app;