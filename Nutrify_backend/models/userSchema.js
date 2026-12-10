const mongoose = require('mongoose');
let userSchema = mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name Is Required"],
        minlength:[3,"Minimum Enter Atleast 3 characters"]
    },
    age:{
        type:Number,
        required:[true,"Age Is Required"],
        min:[16,"Age should be Atleast 16"]
    },
    email:{
        type:String,
        required:[true,"Email Is Required"],
        unique:[true,"Email Already Registered"]
    },
    password:{
        type:String,
        required:[true,"Password Is Required"],
        minlength:[8,"Minimum 8 Characters are Required"]
    },
    height:{
        type:Number,
        required:[true,"Height Is Required"]
    },
    weight:{
        type:Number,
        required:[true,"Weight Is Required"]
    },
    role:{
        type:String,
        enum:["User","Admin"],
        required:[true,"Role Is Required"]
    }
},{timestamps:true})


let userModel = mongoose.model("users",userSchema);


module.exports = userModel;