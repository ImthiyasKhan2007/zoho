const axios = require("axios");
const net = require("net");
const Monitor = require("../models/Monitor");
const Check = require("../models/Check");
const User = require("../models/User");
const Maintenance = require("../models/Maintenance");
const Server = require("../models/Server");
const { sendDownAlert, sendUpAlert } = require("./emailService");

// Module-level TCP check helper (previously nested inside checkOfflineServers)
const checkTcpPort = (host, port, timeoutMs = 5000) => {
    return new Promise((resolve, reject) => {
        const socket = new net.Socket();
        socket.setTimeout(timeoutMs);

        socket.on("connect", () => {
            socket.destroy();
            resolve();
        });

        socket.on("timeout", () => {
            socket.destroy();
            reject(new Error(`TCP connection to ${host}:${port} timed out`));
        });

        socket.on("error", (err) => {
            socket.destroy();
            reject(err);
        });

        socket.connect(Number(port), host);
    });
};

const checkAllMonitors = async () => {
    try {
        const monitors = await Monitor.find({ isActive: true });
        const now = Date.now();

        for (const monitor of monitors) {
            const intervalMs = (monitor.interval || 5) * 60 * 1000;
            const lastCheckedMs = monitor.lastChecked
                ? new Date(monitor.lastChecked).getTime()
                : 0;

            if (now - lastCheckedMs >= intervalMs) {
                await checkSingleMonitor(monitor);
            }
        }
    } catch (error) {
        console.error("Error checking monitors:", error.message);
    }
};

const checkSingleMonitor = async (monitor) => {
    const startTime = Date.now();
    let status = "down";
    let statusCode = null;
    let errorMessage = "";
    const timeoutMs = Math.min(Math.max((monitor.timeout || 10) * 1000, 2000), 60000);

    try {
        if (monitor.checkType === "tcp") {
            if (!monitor.port) {
                throw new Error("Port number is required for TCP checks");
            }
            await checkTcpPort(monitor.url, monitor.port, timeoutMs);
            status = "up";
        } else {
            const headersObj =
                monitor.headers instanceof Map
                    ? Object.fromEntries(monitor.headers)
                    : monitor.headers || {};

            const axiosConfig = {
                method: monitor.method || "GET",
                url: monitor.url,
                timeout: timeoutMs,
                headers: headersObj,
                validateStatus: () => true,
            };

            if (["POST", "PUT", "PATCH"].includes(monitor.method) && monitor.body) {
                try {
                    axiosConfig.data = JSON.parse(monitor.body);
                } catch {
                    axiosConfig.data = monitor.body;
                }
            }

            const response = await axios(axiosConfig);
            statusCode = response.status;

            const statusOk = monitor.expectedStatusCode
                ? response.status === Number(monitor.expectedStatusCode)
                : response.status >= 200 && response.status < 400;

            if (!statusOk) {
                status = "down";
                errorMessage = monitor.expectedStatusCode
                    ? `Expected HTTP ${monitor.expectedStatusCode}, received ${response.status}`
                    : `Unexpected HTTP status ${response.status}`;
            } else if (monitor.keyword && monitor.keyword.trim()) {
                const bodyText =
                    typeof response.data === "string"
                        ? response.data
                        : JSON.stringify(response.data || "");
                if (!bodyText.toLowerCase().includes(monitor.keyword.trim().toLowerCase())) {
                    status = "down";
                    errorMessage = `Keyword "${monitor.keyword.trim()}" not found in response`;
                } else {
                    status = "up";
                }
            } else {
                status = "up";
            }
        }
    } catch (error) {
        status = "down";
        errorMessage = error.message || "Request failed";
        if (error.response) {
            statusCode = error.response.status;
        }
    }

    const responseTime = Date.now() - startTime;
    const previousStatus = monitor.status;

    if (status === "down") {
        monitor.consecutiveDownCount = (monitor.consecutiveDownCount || 0) + 1;
    } else {
        monitor.consecutiveDownCount = 0;
    }

    monitor.status = status;
    monitor.lastChecked = new Date();
    monitor.lastStatusCode = statusCode;
    monitor.lastResponseTime = responseTime;
    monitor.lastError = errorMessage;
    await monitor.save();

    const checkRecord = await Check.create({
        monitor: monitor._id,
        status,
        responseTime,
        statusCode,
    });

    console.log(
        `🔍 Checked "${monitor.name}" (${monitor.url}) → ${status.toUpperCase()} (${responseTime}ms)`
    );

    const threshold = monitor.alertThreshold || 1;
    const now = new Date();
    const activeMaintenance = await Maintenance.findOne({
        monitor: monitor._id,
        startTime: { $lte: now },
        endTime: { $gte: now },
    });

    if (!activeMaintenance) {
        if (status === "down" && monitor.consecutiveDownCount === threshold) {
            const user = await User.findById(monitor.user);
            if (user && user.emailNotifications) {
                await sendDownAlert(user.email, monitor);
            }
        }

        if (status === "up" && previousStatus === "down" && monitor.consecutiveDownCount === 0) {
            const user = await User.findById(monitor.user);
            if (user && user.emailNotifications) {
                await sendUpAlert(user.email, monitor);
            }
        }
    } else {
        console.log(`🔧 Skipping alert for "${monitor.name}" — active maintenance window: "${activeMaintenance.title}"`);
    }

    return checkRecord;
};

const checkOfflineServers = async () => {
    try {
        const cutoff = new Date(Date.now() - 3 * 60 * 1000);
        await Server.updateMany(
            { lastSeen: { $lt: cutoff }, status: "online" },
            { status: "offline" }
        );
    } catch (error) {
        console.error("Error checking offline servers:", error.message);
    }
};

module.exports = { checkAllMonitors, checkSingleMonitor, checkOfflineServers, checkTcpPort };
