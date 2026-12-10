const express =require('express');
const router = express.Router()


const{Login,Register,User} = require('../controllers/userControllers');
const rateLimit = require('../middleware/rateLimiter');
const { middleware, adminMiddleware } = require('../middleware/authMiddleware');

router.post("/login",rateLimit,Login)
router.post("/Register",rateLimit,Register)

router.get("/users", middleware, async (req, res, next) => {
    if (String(req.user?.role || "").toLowerCase() !== "admin") {
        return res.status(403).json({
            message: "Only admins are allowed"
        });
    }

    next();
}, User);

module.exports = router;