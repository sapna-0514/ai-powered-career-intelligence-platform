const jwt = require("jsonwebtoken");

const generateToken = (userId, sessionId) => {
    return jwt.sign(
        {
            id: userId,
            sid: sessionId
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};

module.exports = generateToken;
