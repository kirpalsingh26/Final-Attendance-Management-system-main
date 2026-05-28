const mongoose = require('mongoose');

async function testConnection() {
  try {
    const uri = 'mongodb://kirpalsinghlotteywork_db_user:Kirpal2601@ac-iexj1bk-shard-00-00.rubu35h.mongodb.net:27017,ac-iexj1bk-shard-00-01.rubu35h.mongodb.net:27017,ac-iexj1bk-shard-00-02.rubu35h.mongodb.net:27017/?ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Cluster0';
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log("SUCCESS");
  } catch (error) {
    console.error("ERROR:", error.message);
  } finally {
    mongoose.disconnect();
  }
}

testConnection();
