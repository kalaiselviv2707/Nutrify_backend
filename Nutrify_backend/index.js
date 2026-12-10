const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userModel = require('./models/userSchema');
const foodModel = require('./models/foodSchema');
const trackModel = require('./models/trackSchema');
require('dotenv').config();
const helmet = require('helmet');
const limiter = require('express-rate-limit');
const cors = require('cors');

//Creating a server
const app = express();
app.use(express.json())

app.use(helmet())
app.use(cors())

const rateLimit = limiter.rateLimit({
    windowMs:5*60*1000,
    limit:5,
    message:"Please Try After 5 Minutes"
})

app.use("/login",rateLimit)
app.use("/register",rateLimit)


//Middleware
function middleware(req,res,next){
    let auth = req.headers.authorization;
    if(!auth){
        res.status(401).send({"message":"Unauthorized User"})
    }
    else{
        let token = auth.split(" ")[1];
        if(!token){
            res.status(401).send({"message":"Unauthorized User"})
        }
        else{
            jwt.verify(token,process.env.secret_key,(err,success)=>{
                if(success){
                    req.user = success;
                    console.log(success)
                    next()
                }
                else{
                    res.status(401).send({"message":"Invalid Token"})
                }
            })
        }
    }
}


//Auth Middleware
function AuthMiddleware(req,res,next){
    if(req.user.role != "Admin"){
        res.status(401).send("Only Admin's are Alllowed")
    }
    else{
        next()
    }
}


//Register Endpoint
app.post("/register",(req,res)=>{
    let userCred = req.body;
    try{
        bcrypt.hash(userCred.password,10,async(err,hashP)=>{
            if(hashP){
                userCred.password = hashP;
                let data = await userModel.create(userCred)
                res.status(201).send({"message":"User Created Successfully"})
            }
        })
       
    }
    catch(err){
        console.log(err)
    } 
})


// //Login Endpoint
app.post("/login",async(req,res)=>{
    let userCred = req.body;
    try{
        let data = await userModel.findOne({email:userCred.email})
        if(!data){
            res.send({"message":"User Not Found"})
        }
        else{
            bcrypt.compare(userCred.password,data.password,(err,success)=>{
                if(success){
                    jwt.sign({id:data._id,role:data.role,email:data.email},process.env.secret_key,(err,token)=>{
                        if(token){
                            res.send({"message":"User Login Successful","Token":token})
                        }
                        else{
                            res.send({"message":"Token Not Generated"})
                        }
                    })
                }
                else{
                    res.send({"message":"Incorrect Password"})
                }
            })
        }
    }
    catch(err){
        console.log(err)
    }
})


//Foods Endpoint
app.get('/foods',middleware,async(req,res)=>{
    try{
        let data = await foodModel.find()
        res.send(data)
    }
    catch(err){
        console.log(err)
    }
})


//Searching the Specific Food Item
app.get("/foods/:name",middleware,async(req,res)=>{
    let userFood = req.params.name
    try{
        let data = await foodModel.find({name:{$regex:userFood,$options:'i'}})
        if(!data){
            res.status(404).send({"message":"Food Item Not Found"})
        }
        else{
            res.status(200).send(data)
        }
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//User Adding Food Data Into Track
app.post("/addFoodTrack",middleware,(req,res)=>{
    let userData = req.body
    try{
        let data = trackModel.create(userData)
        res.status(201).send({"message":"Food Item Added To Your Track"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Tracking My Food I have Eaten
app.get("/mytrack/:id",middleware,async(req,res)=>{
    let id = req.params.id
    try{
        let data = await trackModel.find({userId:id})
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})

//Tracking My Food using Date
app.get("/mytrack/:id/:date",middleware,async(req,res)=>{
    let id = req.params.id
    let userDate = new Date(req.params.date)
    let stringDate = userDate.getDate()+"/"+(userDate.getMonth()+1)+"/"+userDate.getFullYear()
    try{
        let data = await trackModel.find({userId:id,date:stringDate}).populate('userId').populate('foodId')
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Users Endpoint
app.get("/users",middleware,AuthMiddleware,async(req,res)=>{
    try{
        let data = await userModel.find()
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Add New Dish
app.post("/addDish",middleware,AuthMiddleware,async(req,res)=>{
    let userData = req.body
    try{
        let data = await foodModel.create(userData)
        res.status(201).send({"message":"New Dish Added"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Connecting to Database
mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("Connected to Database"))
.catch((err)=>console.log(err))


//Assigning the Port Number
app.listen(process.env.port,()=>{
    console.log("Server is running on port 6427");
})