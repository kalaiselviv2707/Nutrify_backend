const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userSchema');
const middleware = require('../middleware/authMiddleware');


const Register = (req,res)=>{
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
}



const Login = async(req,res)=>{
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
}
const User = async (req, res) => {
    try {
        const data = await userModel.find().select("-password");
        res.status(200).json(data);
    } catch (err) {
        res.status(500).json({
            message: "Server Failed To Load"
        });
        console.log(err);
    }
};





module.exports = {Login, Register, User};