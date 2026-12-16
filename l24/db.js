const { MongoClient } = require('mongodb');
require('dotenv').config();

const client = new MongoClient(process.env.MONGO_URI);
let db;

async function connectDB() {
    await client.connect();
    db = client.db(process.env.DB_NAME);
    console.log('[INFO] MongoDB подключена');
    
    // Создаем уникальный индекс для email (Задание 1 и 2)
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    return db;
}

function getDB() {
    return db;
}

module.exports = { connectDB, getDB, client };