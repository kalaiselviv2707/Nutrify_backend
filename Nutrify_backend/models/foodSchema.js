const mongoose = require('mongoose')
let foodSchema = mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name is Required"],
        minlength:[3,"Atleast 3 characters needed"]
    },
    category:{
        type:String,
        required:[true,"Category is Required"],
        enum:["Fruits","Indian Dishes","Grains","Vegetables","Nuts","Protein","Diary"]
    },
    image:{
        type:String,
        required:[true,"Image is Required"]
    },
    servingSize:{
        type:Number,
        required:[true,"Serving Size is Required"],
        default:"100"
    },
    servingUnit:{
        type:String,
        required:[true,"Serving Unit is Required"],
        default:"g"
    },
    calories:{
        type:Number,
        required:[true,"Calories is Required"]
    },
    protein:{
        type:Number,
        required:[true,"Protein is Required"]
    },
    carbs:{
        type:Number,
        required:[true,"Carbs is Required"]
    },
    fats:{
        type:Number,
        required:[true,"Fats is Required"]
    },
    fiber:{
        type:Number,
        required:[true,"fiber is Required"]
    },
    sugar:{
        type:Number,
        required:[true,"Sugar is Required"]
    },
    saturatedFat:{
        type:Number,
        required:[true,"Saturated Fat is Required"]
    },
    cholesterol:{
        type:Number,
        required:[true,"Cholesterol is Required"]
    },
    sodium:{
        type:Number,
        required:[true,"Sodium is Required"]
    },
    potassium:{
        type:Number,
        required:[true,"Potassium is Required"]
    },
    vitaminC:{
        type:Number,
        required:[true,"Vitamin C is Required"]
    },
    calcium:{
        type:Number,
        required:[true,"Calcium is Required"]
    },
    iron:{
        type:Number,
        required:[true,"Iron is Required"]
    },
    foodType:{
        type:String,
        enum:["Vegetarian","Non-Vegetarian"],
        required:[true,"Food type is Required"]
    }
},{timestamps:true})

let foodModel = mongoose.model("foods",foodSchema)

module.exports = foodModel