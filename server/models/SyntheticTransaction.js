const mongoose = require("mongoose");

const stepSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            default: "Step",
            trim: true,
        },
        method: {
            type: String,
            enum: ["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD"],
            default: "GET",
        },
        url: {
            type: String,
            required: true,
            trim: true,
        },
        expectedStatusCode: {
            type: Number,
            default: 200,
        },
        timeout: {
            type: Number,
            default: 10000,
        },
        headers: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
        body: {
            type: String,
            default: "",
        },
    },
    { _id: true }
);

const stepResultSchema = new mongoose.Schema(
    {
        stepIndex: Number,
        name: String,
        success: Boolean,
        statusCode: Number,
        timeMs: Number,
        error: String,
    },
    { _id: false }
);

const syntheticTransactionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        team: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Team",
            default: null,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            default: "",
        },
        steps: {
            type: [stepSchema],
            required: true,
            validate: {
                validator: function (value) {
                    return Array.isArray(value) && value.length > 0;
                },
                message: "At least one step is required",
            },
        },
        interval: {
            type: Number,
            default: 15,
            min: 1,
        },
        status: {
            type: String,
            enum: ["pending", "running", "success", "failed", "up", "down"],
            default: "pending",
        },
        enabled: {
            type: Boolean,
            default: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        lastChecked: {
            type: Date,
            default: null,
        },
        lastRun: {
            type: Date,
            default: null,
        },
        lastRunAt: {
            type: Date,
            default: null,
        },
        lastResponseTime: {
            type: Number,
            default: null,
        },
        lastError: {
            type: String,
            default: null,
        },
        lastResult: {
            success: { type: Boolean, default: null },
            totalTimeMs: { type: Number, default: null },
            failedStep: { type: String, default: null },
            steps: { type: [stepResultSchema], default: [] },
        },
    },
    {
        timestamps: true,
    }
);

module.exports =
    mongoose.models.SyntheticTransaction ||
    mongoose.model("SyntheticTransaction", syntheticTransactionSchema);
