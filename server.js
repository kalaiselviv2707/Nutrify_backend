/*const app =require('./app');
const connectDb =require('./config/db');
require('dotenv').config();

const startServer =()=>{
    connectDb();
    app.listen(process.env.port,()=>{
        console.log("Server is Running on port 6427")
    })
}
startServer()*/




require('dotenv').config();

const app = require('./app');
const connectDb = require('./config/db');

const startServer = async () => {
    try {
        await connectDb();

        const PORT = process.env.PORT || 6427;

        app.listen(PORT, () => {
            console.log(`Server is Running on port ${PORT}`);
        });

    } catch (error) {
        console.log("Server Error:", error);
    }
};

startServer();
