const jwt = require("jsonwebtoken");
const LoginSession = require("../models/LoginSession");

const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Not authorized. Token missing."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded.id || !decoded.sid) {
            return res.status(401).json({
                message: "Session expired. Please log in again."
            });
        }

        const session = await LoginSession.findOne({
            _id: decoded.sid,
            userId: decoded.id,
            revokedAt: null,
            expiresAt: { $gt: new Date() }
        }).select("_id userId lastActiveAt");

        if (!session) {
            return res.status(401).json({
                message: "Your session is invalid or has expired. Please log in again."
            });
        }

        // Update activity at most once every five minutes.
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

        if (session.lastActiveAt < fiveMinutesAgo) {
            await LoginSession.updateOne(
                {
                    _id: session._id,
                    lastActiveAt: { $lt: fiveMinutesAgo }
                },
                {
                    $set: { lastActiveAt: new Date() }
                }
            );
        }

        req.user = {
            id: decoded.id,
            sessionId: decoded.sid
        };

        next();
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired session. Please log in again."
        });
    }
};

module.exports = protect;
