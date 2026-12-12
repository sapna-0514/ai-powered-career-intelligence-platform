const mongoose = require("mongoose");

const loginSessionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        userAgent: {
            type: String,
            default: "Unknown device"
        },

        deviceName: {
            type: String,
            default: "Unknown device"
        },

        createdAt: {
            type: Date,
            default: Date.now
        },

        lastActiveAt: {
            type: Date,
            default: Date.now
        },

        expiresAt: {
            type: Date,
            required: true
        },

        revokedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

// Automatically remove expired session records.
loginSessionSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

module.exports = mongoose.model("LoginSession", loginSessionSchema);
