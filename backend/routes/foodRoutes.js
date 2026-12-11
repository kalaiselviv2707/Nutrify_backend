const express =require('express');
const router = express.Router()

const {Food, Search, AddNewFood}= require('../controllers/foodControllers') ;
const{middleware,adminMiddleware} = require('../middleware/Authmiddleware');

router.get("/foods",middleware,Food)
router.get("/foods/:name",middleware,Search)
router.post("/addFoodTrack",middleware,adminMiddleware,AddNewFood)

module.exports =router;