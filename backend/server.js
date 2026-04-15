const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config({ path: __dirname + '/.env' });

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/accounts', require('./routes/accounts'));
app.use('/api/transactions', require('./routes/transactions'));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'NovaPay API works!' });
});

// Port logic (for local dev)
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    let mongoUri = process.env.MONGODB_URI;
    mongoose.set('strictQuery', false);
    
    // Vercel/Production usually has URI preset
    if (mongoUri) {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      console.log('Connected to Primary MongoDB Atlas');
    } else {
      // Fallback for local dev/crashes
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      await mongoose.connect(mongod.getUri());
      console.log('Connected to Local In-Memory MongoDB Fallback');
    }
  } catch (error) {
    console.error('Database initialization error:', error);
  }
};

// Initiate connection
startServer();

// For local development
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
