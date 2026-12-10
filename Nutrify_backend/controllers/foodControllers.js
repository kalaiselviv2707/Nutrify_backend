const foodModel = require('../models/foodSchema');


const Food = async(req,res)=>{
    try{
        let data = await foodModel.find()
        res.send(data)
    }
    catch(err){
        console.log(err)
    }
}

const Search = async(req,res)=>{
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
}


const AddNewFood = async(req,res)=>{
    let userData = req.body
    try{
        let data = await foodModel.create(userData)
        res.status(201).send({"message":"New Dish Added"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
}



module.exports = {Food, Search, AddNewFood};