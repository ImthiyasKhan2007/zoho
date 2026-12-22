const express = require("express");
const axios = require("axios");
const router = express.Router();

const SyntheticTransaction = require("../models/SyntheticTransaction");
const { protect } = require("../middleware/authMiddleware");

// GET ALL SYNTHETIC TRANSACTIONS
router.get("/", protect, async (req, res) => {
    try {
        const transactions = await SyntheticTransaction.find({
            user: req.user._id,
        }).sort({ createdAt: -1 });

        res.json({ success: true, transactions });
    } catch (error) {
        console.error("Get transactions error:", error);
        res.status(500).json({ message: "Failed to fetch synthetic transactions" });
    }
});

// GET ONE SYNTHETIC TRANSACTION
router.get("/:id", protect, async (req, res) => {
    try {
        const transaction = await SyntheticTransaction.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!transaction) {
            return res.status(404).json({ message: "Synthetic transaction not found" });
        }

        res.json({ success: true, syntheticTransaction: transaction, transaction });
    } catch (error) {
        console.error("Get transaction error:", error);
        res.status(500).json({ message: "Failed to fetch transaction" });
    }
});

// CREATE SYNTHETIC TRANSACTION
router.post("/", protect, async (req, res) => {
    try {
        const { name, description, steps, interval } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ message: "Transaction name is required" });
        }

        if (!Array.isArray(steps) || steps.length === 0) {
            return res.status(400).json({ message: "At least one step is required" });
        }

        const transaction = await SyntheticTransaction.create({
            user: req.user._id,
            team: req.headers["x-team-id"] || null,
            name: name.trim(),
            description: description || "",
            steps,
            interval: Math.max(1, Number(interval) || 15),
            status: "pending",
            enabled: true,
            isActive: true,
        });

        res.status(201).json({ success: true, syntheticTransaction: transaction, transaction });
    } catch (error) {
        console.error("Create transaction error:", error);
        res.status(500).json({
            message: "Failed to create synthetic transaction",
            error: error.message,
        });
    }
});

// UPDATE SYNTHETIC TRANSACTION
router.put("/:id", protect, async (req, res) => {
    try {
        const transaction = await SyntheticTransaction.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            { $set: req.body },
            { new: true, runValidators: true }
        );

        if (!transaction) {
            return res.status(404).json({ message: "Synthetic transaction not found" });
        }

        res.json({ success: true, syntheticTransaction: transaction, transaction });
    } catch (error) {
        console.error("Update transaction error:", error);
        res.status(500).json({ message: "Failed to update transaction" });
    }
});

// DELETE SYNTHETIC TRANSACTION
router.delete("/:id", protect, async (req, res) => {
    try {
        const transaction = await SyntheticTransaction.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!transaction) {
            return res.status(404).json({ message: "Synthetic transaction not found" });
        }

        res.json({ success: true, message: "Synthetic transaction deleted" });
    } catch (error) {
        console.error("Delete transaction error:", error);
        res.status(500).json({ message: "Failed to delete transaction" });
    }
});

// EXECUTE (RUN) SYNTHETIC TRANSACTION — actually executes each HTTP step!
router.post("/:id/execute", protect, async (req, res) => {
    try {
        const transaction = await SyntheticTransaction.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!transaction) {
            return res.status(404).json({ message: "Synthetic transaction not found" });
        }

        const stepResults = [];
        let overallSuccess = true;
        let failedStep = null;
        let firstError = null;
        const startTotal = Date.now();

        for (let i = 0; i < transaction.steps.length; i++) {
            const step = transaction.steps[i];
            const stepStart = Date.now();
            const stepName = step.name || `Step ${i + 1}`;

            try {
                const method = (step.method || "GET").toUpperCase();
                let data;
                if (["POST", "PUT", "PATCH"].includes(method) && step.body) {
                    try {
                        data = typeof step.body === "string" ? JSON.parse(step.body) : step.body;
                    } catch {
                        data = step.body;
                    }
                }

                const response = await axios({
                    method,
                    url: step.url,
                    headers: step.headers || {},
                    data,
                    timeout: step.timeout || 15000,
                    validateStatus: () => true,
                });

                const timeMs = Date.now() - stepStart;
                const expected = Number(step.expectedStatusCode || 200);
                const passed = response.status === expected;

                stepResults.push({
                    stepIndex: i,
                    name: stepName,
                    success: passed,
                    statusCode: response.status,
                    timeMs,
                    error: passed ? "" : `Expected HTTP ${expected}, got ${response.status}`,
                });

                if (!passed && overallSuccess) {
                    overallSuccess = false;
                    failedStep = stepName;
                    firstError = `Expected HTTP ${expected}, got ${response.status}`;
                }
            } catch (err) {
                const timeMs = Date.now() - stepStart;
                overallSuccess = false;
                if (!failedStep) {
                    failedStep = stepName;
                    firstError = err.message;
                }
                stepResults.push({
                    stepIndex: i,
                    name: stepName,
                    success: false,
                    statusCode: err.response?.status || null,
                    timeMs,
                    error: err.message,
                });
            }
        }

        const totalTimeMs = Date.now() - startTotal;
        const result = {
            success: overallSuccess,
            totalTimeMs,
            failedStep,
            steps: stepResults,
        };

        const now = new Date();
        transaction.status = overallSuccess ? "up" : "down";
        transaction.lastChecked = now;
        transaction.lastRun = now;
        transaction.lastRunAt = now;
        transaction.lastResponseTime = totalTimeMs;
        transaction.lastError = firstError;
        transaction.lastResult = result;
        await transaction.save();

        res.json({
            success: true,
            syntheticTransaction: transaction,
            transaction,
            result,
        });
    } catch (error) {
        console.error("Execute transaction error:", error);
        res.status(500).json({ message: "Failed to execute transaction" });
    }
});

module.exports = router;
