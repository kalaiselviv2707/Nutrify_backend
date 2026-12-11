
const dns = require('node:dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

require('dotenv').config();

const app = require('./app');
const connectDb = require('./config/db');

const startServer = async () => {
    try {
        await connectDb();

        app.listen(process.env.PORT || 6427, () => {
            console.log("Server is Running on port " + (process.env.PORT || 6427));
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
