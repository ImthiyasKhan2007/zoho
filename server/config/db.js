const mongoose = require("mongoose");

let cachedPromise = null;

const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        console.warn("⚠️ MONGO_URI is not configured — database features are unavailable.");
        return null;
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (!cachedPromise) {
        cachedPromise = mongoose
            .connect(process.env.MONGO_URI, {
                serverSelectionTimeoutMS: 8000,
            })
            .then((conn) => {
                console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
                return conn.connection;
            })
            .catch((error) => {
                cachedPromise = null;
                console.error("❌ MongoDB Connection Failed:", error.message);
                throw error;
            });
    }

    return cachedPromise;
};

module.exports = connectDB;
