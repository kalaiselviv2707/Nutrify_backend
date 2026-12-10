
const express = require('express');
const router = express.Router();

const {
    Login,
    Register,
    User
} = require('../controllers/userControllers');

const rateLimit = require('../middleware/rateLimiter');

const {
    middleware,
    adminMiddleware
} = require('../middleware/authmiddleware');

// Existing routes
router.post("/login", rateLimit, Login);
router.post("/Register", rateLimit, Register);

// Admin users list
router.get("/users", middleware, adminMiddleware, User);

module.exports = router;
