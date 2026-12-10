const app =require('./app');
const connectDb =require('./config/db');
require('dotenv').config();

const startServer =()=>{
    connectDb();
    app.listen(process.env.port,()=>{
        console.log("Server is Running on port 6427")
    })
}
startServer()