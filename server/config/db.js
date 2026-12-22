const mongoose = require("mongoose");

let cachedPromise = null;

const getMongoUri = () => process.env.MONGO_URI || process.env.MONGODB_URI;

const connectDB = async () => {
    const uri = getMongoUri();
    if (!uri) {
        console.warn("⚠️ MONGO_URI / MONGODB_URI is not configured — database features are unavailable.");
        return null;
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (!cachedPromise) {
        cachedPromise = mongoose
            .connect(uri, {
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
