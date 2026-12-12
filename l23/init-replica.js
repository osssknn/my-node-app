const { MongoClient } = require('mongodb');

async function run() {
    // Принудительно подключаемся к конкретному IP и ставим таймаут 5 сек для быстрой диагностики
    const client = new MongoClient('mongodb://127.0.0.1:27017/?directConnection=true', { serverSelectionTimeoutMS: 5000 });
    try {
        await client.connect();
        console.log('Подключение к базе для настройки...');
        const admin = client.db('admin').admin();
        const res = await admin.command({ replSetInitiate: {} });
        console.log('УСПЕХ! Реплика-сет инициализирован:', res);
    } catch (err) {
        if (err.message.includes('already initialized')) {
            console.log('Реплика-сет уже был инициализирован ранее.');
        } else {
            console.log('Ошибка:', err.message);
        }
    } finally {
        await client.close();
    }
}
run();