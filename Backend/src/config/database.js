const mongoose = require('mongoose');

const connectDB = async () => {
  const primaryUri = (process.env.MONGODB_URI || '').trim();
  const fallbackUri = (process.env.MONGODB_FALLBACK_URI || 'mongodb://127.0.0.1:27017/attendance_system').trim();

  const connectWithUri = async (uri, label) => {
    const conn = await mongoose.connect(uri, {
      maxPoolSize: 10,
    });
    console.log(`✅ MongoDB Connected (${label}): ${conn.connection.host}`);
    return conn;
  };

  try {
    if (primaryUri) {
      await connectWithUri(primaryUri, 'primary');
    } else {
      await connectWithUri(fallbackUri, 'fallback');
    }

    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('MongoDB reconnected');
    });

  } catch (error) {
    const isAuthError = /auth|Authentication failed|bad auth/i.test(error.message || '');

    if (isAuthError && primaryUri && primaryUri !== fallbackUri) {
      try {
        console.warn('⚠️ Mongo auth failed for primary URI. Retrying with local fallback URI...');
        await connectWithUri(fallbackUri, 'fallback');
        return;
      } catch (fallbackError) {
        console.error('❌ MongoDB Fallback Connection Error:', fallbackError.message);
        if (process.env.VERCEL !== '1') process.exit(1);
        throw fallbackError;
      }
    }

    console.error('❌ MongoDB Connection Error:', error.message);
    if (process.env.VERCEL !== '1') process.exit(1);
    throw error;
  }
};

module.exports = connectDB;
