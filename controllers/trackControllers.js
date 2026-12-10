const trackModel = require('../models/trackSchema')



const AddFoodTrack = (req,res)=>{
    let userData = req.body
    try{
        let data = trackModel.create(userData)
        res.status(201).send({"message":"Food Item Added To Your Track"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
}



const MyTrack = async(req,res)=>{
    let id = req.params.id
    try{
        let data = await trackModel.find({userId:id})
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
}



const MyTrackDate = async(req,res)=>{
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
}



module.exports = {AddFoodTrack, MyTrack, MyTrackDate};