const mongoose = require('mongoose')
let trackSchema = mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"users",
        required:[true,"UserId Is Mandatory"]
    },
    foodId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"foods",
        required:[true,"FoodId Is Mandatory"]
    },
    date:{
        type:String,
        default:new Date().toLocaleDateString()
    },
    quantity:{
        type:Number,
        required:[true,"Quantity Is Mandatory"]
    }
},{timestamps:true})

let trackModel = mongoose.model("tracks",trackSchema)

module.exports = trackModel