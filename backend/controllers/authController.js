<<<<<<< HEAD

const User = require("../models/User");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");

=======
const User = require("../models/User");
const LoginSession = require("../models/LoginSession");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

function getDeviceName(userAgent = "") {
    let browser = "Unknown browser";
    let os = "Unknown OS";

    if (/Edg\//i.test(userAgent)) browser = "Microsoft Edge";
    else if (/Chrome\//i.test(userAgent)) browser = "Google Chrome";
    else if (/Firefox\//i.test(userAgent)) browser = "Firefox";
    else if (/Safari\//i.test(userAgent)) browser = "Safari";

    if (/Windows/i.test(userAgent)) os = "Windows";
    else if (/Android/i.test(userAgent)) os = "Android";
    else if (/iPhone|iPad/i.test(userAgent)) os = "iOS";
    else if (/Mac OS/i.test(userAgent)) os = "macOS";
    else if (/Linux/i.test(userAgent)) os = "Linux";

    return `${browser} on ${os}`;
}

async function createLoginSession(user, req) {
    const now = new Date();

    const userAgent = req.get("user-agent") || "Unknown device";

    const session = await LoginSession.create({
        userId: user._id,
        userAgent,
        deviceName: getDeviceName(userAgent),
        createdAt: now,
        lastActiveAt: now,
        expiresAt: new Date(now.getTime() + SESSION_DURATION)
    });

    const token = generateToken(user._id, session._id);

    return token;
}

>>>>>>> 1faadc8 (My changes)
// REGISTER USER
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

<<<<<<< HEAD
        // Validate fields
=======
>>>>>>> 1faadc8 (My changes)
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

<<<<<<< HEAD
        // Check existing user
=======
>>>>>>> 1faadc8 (My changes)
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

<<<<<<< HEAD
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user
=======
        const hashedPassword = await bcrypt.hash(password, 12);

>>>>>>> 1faadc8 (My changes)
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword
        });

<<<<<<< HEAD
        // Generate token
        const token = generateToken(user._id);

        res.status(201).json({
            message: "Registration successful",

=======
        const token = await createLoginSession(user, req);

        res.status(201).json({
            message: "Registration successful",
>>>>>>> 1faadc8 (My changes)
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            },
<<<<<<< HEAD

            token
        });

=======
            token
        });
>>>>>>> 1faadc8 (My changes)
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

<<<<<<< HEAD
        res.status(500).json({
            message: "Registration failed",
            error: error.message
=======
        console.error("Registration error:", error.message);

        res.status(500).json({
            message: "Registration failed"
>>>>>>> 1faadc8 (My changes)
        });
    }
};

<<<<<<< HEAD

=======
>>>>>>> 1faadc8 (My changes)
// LOGIN USER
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

<<<<<<< HEAD
        // Compare passwords
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );
=======
        const isMatch = await bcrypt.compare(password, user.password);
>>>>>>> 1faadc8 (My changes)

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

<<<<<<< HEAD
        const token = generateToken(user._id);

        res.status(200).json({
            message: "Login successful",

=======
        const token = await createLoginSession(user, req);

        res.status(200).json({
            message: "Login successful",
>>>>>>> 1faadc8 (My changes)
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            },
<<<<<<< HEAD

            token
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed",
            error: error.message
=======
            token
        });
    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Login failed"
>>>>>>> 1faadc8 (My changes)
        });
    }
};

<<<<<<< HEAD

// GET LOGGED-IN USER
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select("-password");
=======
// GET LOGGED-IN USER
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password");
>>>>>>> 1faadc8 (My changes)

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({ user });
<<<<<<< HEAD

=======
>>>>>>> 1faadc8 (My changes)
    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch user"
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    getMe
<<<<<<< HEAD
};
=======
};
>>>>>>> 1faadc8 (My changes)
