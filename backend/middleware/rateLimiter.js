const limiter = require('express-rate-limit');

const rateLimit = limiter.rateLimit({
    windowMs:5*60*1000,
    limit:5,
    message:"Please Try After 5 Minutes"
})

module.exports = rateLimit;