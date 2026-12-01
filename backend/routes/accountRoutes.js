const express = require("express");
const router = express.Router();
<<<<<<< HEAD
const protect = require("../middleware/authMiddleware");
const { getAccount, updateName, changePassword, deleteAccount } = require("../controllers/accountController");

router.get("/", protect, getAccount);
router.put("/name", protect, updateName);
router.put("/password", protect, changePassword);
=======

const protect = require("../middleware/authMiddleware");

const {
    getAccount,
    updateName,
    changePassword,
    deleteAccount,
    getSessions,
    revokeSession,
    logout,
    logoutAll
} = require("../controllers/accountController");

router.get("/", protect, getAccount);

router.put("/name", protect, updateName);
router.put("/password", protect, changePassword);

router.get("/sessions", protect, getSessions);
router.delete("/sessions/:sessionId", protect, revokeSession);

router.post("/logout", protect, logout);
router.post("/logout-all", protect, logoutAll);

>>>>>>> 1faadc8 (My changes)
router.delete("/", protect, deleteAccount);

module.exports = router;
