
const express = require('express');
const router = express.Router();

const {AddFoodTrack, MyTrack, MyTrackDate} = require('../controllers/trackControllers');

const { middleware, adminMiddleware } = require('../middleware/Authmiddleware');

router.post("/addFoodTrack", middleware, AddFoodTrack);

router.get("/mytrack/:id", middleware, MyTrack);

router.get("/mytrack/:id/:date", middleware, MyTrackDate);

module.exports = router;