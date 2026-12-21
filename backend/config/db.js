const mongoose = require('mongoose');

async function connectDB() {
  const mongoUri = (process.env.MONGO_URI || '').trim();
  if (!mongoUri) {
    throw new Error('MONGO_URI is missing in backend/.env.');
  }

  if (
    mongoUri.includes('<username>') ||
    mongoUri.includes('<password>') ||
    mongoUri.includes('<cluster>')
  ) {
    throw new Error(
      'MONGO_URI in backend/.env still contains placeholder values (<username>, <password>, <cluster>). Replace it with your real MongoDB Atlas connection string.'
    );
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
}

module.exports = connectDB;
