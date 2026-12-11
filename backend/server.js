const dns = require('node:dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

require('dotenv').config();

const path = require('node:path');
const express = require('express');
const app = require('./app');
const connectDb = require('./config/db');

// Serve static files from Vite build folder (frontend-new/dist)
// Note: If your API routes are already registered inside ./app,
// any /api/... route matched in ./app will run first.
app.use(express.static(path.join(__dirname, '../frontend-new/dist')));

// Catch-all route so React client-side routing works on refresh
app.get('*splat', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend-new/dist', 'index.html'));
});

const startServer = async () => {
    try {
        await connectDb();

        const PORT = process.env.PORT || 6427;
        app.listen(PORT, () => {
            console.log("Server is Running on port " + PORT);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();