const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Team = require("../models/Team");

const formatUser = (user) => ({
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    emailNotifications: user.emailNotifications ?? true,
    createdAt: user.createdAt,
});

// Register User
const registerUser = async (req, res) => {
    try {
        const { name, email, password, teamName } = req.body;

        if (!name || !name.trim() || !email || !email.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email, and password are required",
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
        });

        let createdTeam = null;
        if (teamName && teamName.trim()) {
            createdTeam = await Team.create({
                name: teamName.trim(),
                owner: user._id,
                members: [{ user: user._id, role: "owner" }],
            });
        }

        let token = null;
        if (process.env.JWT_SECRET) {
            token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
                expiresIn: "30d",
            });
        }

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            token,
            user: formatUser(user),
            team: createdTeam,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// Login User
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(503).json({
                success: false,
                message: "JWT_SECRET is not configured on the server.",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "30d" }
        );

        res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: formatUser(user),
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// Get Current User
const getMe = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            user: formatUser(req.user),
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// Change Password
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Current and new password are required",
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 6 characters",
            });
        }

        const user = await User.findById(req.user._id);
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect",
            });
        }

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        await user.save();

        res.status(200).json({
            success: true,
            message: "Password updated successfully",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// Update Profile
const updateProfile = async (req, res) => {
    try {
        const { name, email } = req.body;
        const user = await User.findById(req.user._id);

        if (email && email.trim().toLowerCase() !== user.email) {
            const normalizedEmail = email.trim().toLowerCase();
            const existing = await User.findOne({ email: normalizedEmail });
            if (existing) {
                return res.status(400).json({
                    success: false,
                    message: "Email is already in use",
                });
            }
            user.email = normalizedEmail;
        }

        if (name && name.trim()) user.name = name.trim();

        await user.save();

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: formatUser(user),
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// Toggle Email Notification Preference
const updateNotificationPreference = async (req, res) => {
    try {
        const { emailNotifications } = req.body;
        const user = await User.findById(req.user._id);
        user.emailNotifications = Boolean(emailNotifications);
        await user.save();

        res.status(200).json({
            success: true,
            message: "Notification preference updated",
            emailNotifications: user.emailNotifications,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// Delete Account & All Associated Data
const deleteAccount = async (req, res) => {
    try {
        const Monitor = require("../models/Monitor");
        const Check = require("../models/Check");
        const Server = require("../models/Server");
        const ServerStat = require("../models/ServerStat");
        const Log = require("../models/Log");
        const Maintenance = require("../models/Maintenance");
        const SyntheticTransaction = require("../models/SyntheticTransaction");

        const userId = req.user._id;

        const monitors = await Monitor.find({ user: userId });
        const monitorIds = monitors.map((m) => m._id);
        await Check.deleteMany({ monitor: { $in: monitorIds } });
        await Maintenance.deleteMany({ user: userId });
        await Monitor.deleteMany({ user: userId });

        const servers = await Server.find({ user: userId });
        const serverIds = servers.map((s) => s._id);
        await ServerStat.deleteMany({ server: { $in: serverIds } });
        await Server.deleteMany({ user: userId });

        await Log.deleteMany({ user: userId });
        await SyntheticTransaction.deleteMany({ user: userId });
        await User.findByIdAndDelete(userId);

        res.status(200).json({
            success: true,
            message: "Account and all associated data deleted",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    getMe,
    changePassword,
    updateProfile,
    updateNotificationPreference,
    deleteAccount,
};
