const mongoose = require('mongoose');

async function testConnection() {
  try {
    const uri = 'mongodb+srv://kirpalsinghlotteywork_db_user:Kirpal2601@cluster0.rubu35h.mongodb.net/?appName=Cluster0';
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log("SUCCESS");
  } catch (error) {
    console.error("ERROR:", error.message);
  } finally {
    mongoose.disconnect();
  }
}

testConnection();
