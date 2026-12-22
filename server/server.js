const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const cron = require("node-cron");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const monitorRoutes = require("./routes/monitorRoutes");
const serverRoutes = require("./routes/serverRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const syntheticTransactionRoutes = require("./routes/syntheticTransactions");
const logRoutes = require("./routes/logRoutes");
const maintenanceRoutes = require("./routes/maintenanceRoutes");
const teamRoutes = require("./routes/teamRoutes");
const { checkAllMonitors, checkOfflineServers } = require("./services/monitorChecker");
const { checkAllTransactions } = require("./services/transactionChecker");

const app = express();

const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:3000",
    "https://client-omega-fawn-94.vercel.app",
    process.env.CLIENT_URL,
].filter(Boolean);

const isAllowedOrigin = (origin) => {
    if (!origin) return true;
    if (allowedOrigins.includes(origin)) return true;
    // Allow Vercel preview deployments for this project
    if (/^https:\/\/client-[a-z0-9-]+-imthiyaskhan2007s-projects\.vercel\.app$/i.test(origin)) {
        return true;
    }
    return false;
};

app.use(
    cors({
        origin: (origin, callback) => {
            if (isAllowedOrigin(origin)) {
                callback(null, true);
            } else {
                callback(new Error(`Origin ${origin} not allowed by CORS`));
            }
        },
        credentials: true,
    })
);

app.use(express.json({ limit: "2mb" }));

const getMongoUri = () => process.env.MONGO_URI || process.env.MONGODB_URI;

// Root & Health routes (do not require DB to answer)
app.get("/", (req, res) => {
    res.json({
        status: "ok",
        service: "Monitor X API",
        dbConfigured: Boolean(getMongoUri()),
        dbConnected: mongoose.connection.readyState === 1,
        emailConfigured: Boolean(process.env.RESEND_API_KEY),
        timestamp: new Date().toISOString(),
    });
});

app.get("/api/health", async (req, res) => {
    if (getMongoUri() && mongoose.connection.readyState !== 1) {
        try {
            await connectDB();
        } catch {
            // report degraded state below
        }
    }

    const dbStateMap = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting",
    };
    const dbState = dbStateMap[mongoose.connection.readyState] || "unknown";

    res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
        status: mongoose.connection.readyState === 1 ? "ok" : "degraded",
        service: "Monitor X API",
        database: dbState,
        dbConfigured: Boolean(getMongoUri()),
        authConfigured: Boolean(process.env.JWT_SECRET),
        emailConfigured: Boolean(process.env.RESEND_API_KEY),
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
    });
});

// Ensure MongoDB connection is ready for all /api routes
app.use("/api", async (req, res, next) => {
    if (!getMongoUri()) {
        return res.status(503).json({
            success: false,
            message: "Database is not configured on the server. Please set MONGO_URI (or MONGODB_URI) in the backend environment variables.",
        });
    }
    try {
        await connectDB();
        next();
    } catch (error) {
        return res.status(503).json({
            success: false,
            message: "Unable to connect to the database. Please try again shortly.",
        });
    }
});

app.use("/api/auth", authRoutes);
app.use("/api/monitors", monitorRoutes);
app.use("/api/synthetic-transactions", syntheticTransactionRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/servers", serverRoutes);
app.use("/api/logs", logRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/teams", teamRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error("Unhandled server error:", err.message);
    if (res.headersSent) {
        return next(err);
    }
    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal server error",
    });
});

// Start standalone server + cron when not running on Vercel serverless
if (!process.env.VERCEL && require.main === module) {
    const PORT = process.env.PORT || 5000;

    connectDB().catch((err) => {
        console.error("Initial DB connection failed:", err.message);
    });

    app.listen(PORT, () => {
        console.log(`✅ Monitor X Server running on http://localhost:${PORT}`);
    });

    cron.schedule("* * * * *", () => {
        checkAllMonitors();
        checkAllTransactions();
        checkOfflineServers();
    });
}

module.exports = app;
