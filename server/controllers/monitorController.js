const Monitor = require("../models/Monitor");
const Check = require("../models/Check");
const { checkSingleMonitor } = require("../services/monitorChecker");

const parseTags = (tags) => {
    if (!tags) return [];
    if (Array.isArray(tags)) {
        return tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10);
    }
    if (typeof tags === "string") {
        return tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 10);
    }
    return [];
};

const getRangeMs = (range) => {
    if (range === "7d") return 7 * 24 * 60 * 60 * 1000;
    if (range === "30d") return 30 * 24 * 60 * 60 * 1000;
    return 24 * 60 * 60 * 1000;
};

// @desc    Create a new monitor
// @route   POST /api/monitors
const createMonitor = async (req, res) => {
    try {
        const {
            name,
            url,
            interval,
            timeout,
            method,
            headers,
            body,
            expectedStatusCode,
            keyword,
            tags,
            notes,
            alertThreshold,
            checkType,
            port,
            isPublic,
        } = req.body;

        if (!name || !name.trim() || !url || !url.trim()) {
            return res.status(400).json({
                success: false,
                message: "Name and URL are required",
            });
        }

        if (checkType === "tcp" && (!port || Number(port) < 1 || Number(port) > 65535)) {
            return res.status(400).json({
                success: false,
                message: "A valid port (1-65535) is required for TCP checks",
            });
        }

        const monitor = await Monitor.create({
            user: req.user._id,
            team: req.headers["x-team-id"] || null,
            name: name.trim(),
            url: url.trim(),
            interval: Number(interval) || 5,
            timeout: Number(timeout) || 10,
            method: method || "GET",
            headers: headers || {},
            body: body || "",
            expectedStatusCode: expectedStatusCode ? Number(expectedStatusCode) : null,
            keyword: keyword ? keyword.trim() : "",
            tags: parseTags(tags),
            notes: notes || "",
            alertThreshold: Number(alertThreshold) || 1,
            checkType: checkType || "http",
            port: checkType === "tcp" ? Number(port) : null,
            isPublic: Boolean(isPublic),
        });

        return res.status(201).json({
            success: true,
            monitor,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc    Get all monitors belonging to the logged-in user
// @route   GET /api/monitors
const getMonitors = async (req, res) => {
    try {
        const monitors = await Monitor.find({ user: req.user._id }).sort({
            createdAt: -1,
        });

        res.status(200).json({
            success: true,
            count: monitors.length,
            monitors,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc    Get a single monitor by ID
// @route   GET /api/monitors/:id
const getMonitorById = async (req, res) => {
    try {
        const monitor = await Monitor.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found",
            });
        }

        res.status(200).json({
            success: true,
            monitor,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc    Trigger an immediate check for a single monitor
// @route   POST /api/monitors/:id/check
const checkMonitorNow = async (req, res) => {
    try {
        const monitor = await Monitor.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found",
            });
        }

        const check = await checkSingleMonitor(monitor);

        res.status(200).json({
            success: true,
            monitor,
            check,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc    Get public status page data for a user (no auth required)
// @route   GET /api/monitors/public/:userId
const getPublicStatus = async (req, res) => {
    try {
        const monitors = await Monitor.find({
            user: req.params.userId,
            isPublic: true,
        }).select("name status lastChecked lastResponseTime url checkType");

        res.status(200).json({
            success: true,
            monitors,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc    Update a monitor
// @route   PUT /api/monitors/:id
const updateMonitor = async (req, res) => {
    try {
        const monitor = await Monitor.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found",
            });
        }

        const {
            name,
            url,
            interval,
            timeout,
            isActive,
            method,
            headers,
            body,
            expectedStatusCode,
            keyword,
            tags,
            notes,
            alertThreshold,
            checkType,
            port,
            isPublic,
        } = req.body;

        if (name !== undefined) monitor.name = name.trim();
        if (url !== undefined) monitor.url = url.trim();
        if (interval !== undefined) monitor.interval = Number(interval) || 5;
        if (timeout !== undefined) monitor.timeout = Number(timeout) || 10;
        if (isActive !== undefined) monitor.isActive = Boolean(isActive);
        if (method !== undefined) monitor.method = method;
        if (headers !== undefined) monitor.headers = headers;
        if (body !== undefined) monitor.body = body;
        if (expectedStatusCode !== undefined) {
            monitor.expectedStatusCode = expectedStatusCode ? Number(expectedStatusCode) : null;
        }
        if (keyword !== undefined) monitor.keyword = String(keyword).trim();
        if (tags !== undefined) monitor.tags = parseTags(tags);
        if (notes !== undefined) monitor.notes = String(notes);
        if (alertThreshold !== undefined) monitor.alertThreshold = Number(alertThreshold) || 1;
        if (checkType !== undefined) monitor.checkType = checkType;
        if (port !== undefined) monitor.port = port ? Number(port) : null;
        if (isPublic !== undefined) monitor.isPublic = Boolean(isPublic);

        await monitor.save();

        res.status(200).json({
            success: true,
            monitor,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc    Delete a monitor and its check history
// @route   DELETE /api/monitors/:id
const deleteMonitor = async (req, res) => {
    try {
        const monitor = await Monitor.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found",
            });
        }

        await Check.deleteMany({ monitor: monitor._id });
        await monitor.deleteOne();

        res.status(200).json({
            success: true,
            message: "Monitor deleted",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc    Get uptime stats + recent history for a monitor
// @route   GET /api/monitors/:id/stats?range=24h|7d|30d
const getMonitorStats = async (req, res) => {
    try {
        const monitor = await Monitor.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found",
            });
        }

        const range = req.query.range || "24h";
        const since = new Date(Date.now() - getRangeMs(range));

        const checks = await Check.find({
            monitor: monitor._id,
            checkedAt: { $gte: since },
        }).sort({ checkedAt: 1 });

        const totalChecks = checks.length;
        const upList = checks.filter((c) => c.status === "up");
        const upChecks = upList.length;

        const uptimePercentage =
            totalChecks === 0 ? null : ((upChecks / totalChecks) * 100).toFixed(2);

        const times = upList.map((c) => c.responseTime || 0).sort((a, b) => a - b);
        const avgResponseTime =
            times.length === 0
                ? null
                : Math.round(times.reduce((sum, t) => sum + t, 0) / times.length);
        const minResponseTime = times.length === 0 ? null : times[0];
        const maxResponseTime = times.length === 0 ? null : times[times.length - 1];
        const p95ResponseTime =
            times.length === 0 ? null : times[Math.min(times.length - 1, Math.floor(times.length * 0.95))];

        const incidents = [];
        let currentIncident = null;

        for (const check of checks) {
            if (check.status === "down") {
                if (!currentIncident) {
                    currentIncident = { start: check.checkedAt, end: check.checkedAt, checkCount: 1 };
                } else {
                    currentIncident.end = check.checkedAt;
                    currentIncident.checkCount += 1;
                }
            } else if (currentIncident) {
                incidents.push(currentIncident);
                currentIncident = null;
            }
        }
        if (currentIncident) incidents.push({ ...currentIncident, ongoing: true });

        const incidentsWithDuration = incidents
            .map((inc) => ({
                ...inc,
                durationMinutes: Math.max(1, Math.round((new Date(inc.end) - new Date(inc.start)) / 60000)),
            }))
            .reverse();

        res.status(200).json({
            success: true,
            range,
            monitor: {
                id: monitor._id,
                _id: monitor._id,
                name: monitor.name,
                url: monitor.url,
                currentStatus: monitor.status,
                lastChecked: monitor.lastChecked,
                lastStatusCode: monitor.lastStatusCode,
                lastResponseTime: monitor.lastResponseTime,
                lastError: monitor.lastError,
                checkType: monitor.checkType,
                method: monitor.method,
                interval: monitor.interval,
                timeout: monitor.timeout,
                port: monitor.port,
                keyword: monitor.keyword,
                expectedStatusCode: monitor.expectedStatusCode,
                alertThreshold: monitor.alertThreshold,
                tags: monitor.tags || [],
                notes: monitor.notes || "",
                isPublic: monitor.isPublic,
                isActive: monitor.isActive,
            },
            stats: {
                totalChecks,
                upChecks,
                downChecks: totalChecks - upChecks,
                uptimePercentage,
                avgResponseTime,
                minResponseTime,
                maxResponseTime,
                p95ResponseTime,
            },
            history: checks,
            incidents: incidentsWithDuration,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc    Export check history as CSV
// @route   GET /api/monitors/:id/report
const exportMonitorReport = async (req, res) => {
    try {
        const monitor = await Monitor.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!monitor) {
            return res.status(404).json({
                success: false,
                message: "Monitor not found",
            });
        }

        const range = req.query.range || "24h";
        const since = new Date(Date.now() - getRangeMs(range));
        const checks = await Check.find({
            monitor: monitor._id,
            checkedAt: { $gte: since },
        }).sort({ checkedAt: 1 });

        const escapeCsv = (value) => `"${String(value).replace(/"/g, '""')}"`;

        let csv = "Date,Time,Status,Status Code,Response Time (ms)\n";
        checks.forEach((c) => {
            const date = new Date(c.checkedAt);
            csv +=
                [
                    escapeCsv(date.toLocaleDateString()),
                    escapeCsv(date.toLocaleTimeString()),
                    escapeCsv(c.status),
                    escapeCsv(c.statusCode ?? ""),
                    escapeCsv(c.responseTime),
                ].join(",") + "\n";
        });

        const filename = `${monitor.name.replace(/[^a-z0-9]/gi, "_")}_${range}_report.csv`;
        const csvWithBom = "\uFEFF" + csv;

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        res.status(200).send(csvWithBom);
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc    Get all incidents across all monitors for the logged-in user
// @route   GET /api/monitors/incidents/all
const getAllIncidents = async (req, res) => {
    try {
        const monitors = await Monitor.find({ user: req.user._id });
        const range = req.query.range || "24h";
        const since = new Date(Date.now() - getRangeMs(range));

        const allIncidents = [];

        for (const monitor of monitors) {
            const checks = await Check.find({
                monitor: monitor._id,
                checkedAt: { $gte: since },
            }).sort({ checkedAt: 1 });

            let currentIncident = null;
            for (const check of checks) {
                if (check.status === "down") {
                    if (!currentIncident) {
                        currentIncident = { start: check.checkedAt, end: check.checkedAt };
                    } else {
                        currentIncident.end = check.checkedAt;
                    }
                } else if (currentIncident) {
                    allIncidents.push({
                        monitorId: monitor._id,
                        monitorName: monitor.name,
                        monitorUrl: monitor.url,
                        ...currentIncident,
                    });
                    currentIncident = null;
                }
            }
            if (currentIncident) {
                allIncidents.push({
                    monitorId: monitor._id,
                    monitorName: monitor.name,
                    monitorUrl: monitor.url,
                    ...currentIncident,
                    ongoing: true,
                });
            }
        }

        const withDuration = allIncidents
            .map((inc) => ({
                ...inc,
                durationMinutes: Math.max(1, Math.round((new Date(inc.end) - new Date(inc.start)) / 60000)),
            }))
            .sort((a, b) => new Date(b.start) - new Date(a.start));

        res.status(200).json({
            success: true,
            range,
            incidents: withDuration,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

module.exports = {
    createMonitor,
    getMonitors,
    getMonitorById,
    checkMonitorNow,
    getPublicStatus,
    updateMonitor,
    deleteMonitor,
    getMonitorStats,
    exportMonitorReport,
    getAllIncidents,
};
