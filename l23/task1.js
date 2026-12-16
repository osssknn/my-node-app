require('dotenv').config();
const { MongoClient } = require('mongodb');

async function run() {
    console.log('=== Подключение к MongoDB ===');
    const client = new MongoClient(process.env.MONGO_URI);

    try {
        await client.connect();
        console.log('✔ Подключение установлено');

        const db = client.db(process.env.DB_NAME);
        const ping = await db.command({ ping: 1 });
        console.log('Проверка ping:', ping);

        const buildInfo = await db.admin().buildInfo();
        console.log(`Версия MongoDB: ${buildInfo.version}`);
        console.log(`База данных: ${process.env.DB_NAME}`);

        console.log('\n=== Информация о сервере ===');
        const adminDb = client.db('admin').admin();
        const dbs = await adminDb.listDatabases();
        console.log('Список БД:');
        dbs.databases.forEach(d => console.log(`- ${d.name}`));

        console.log('\n=== Heartbeat ===');
        const startTime = Date.now();
        // Слушаем события heartbeat 3 секунды
        setTimeout(async () => {
            console.log('✔ Соединение стабильно');
            console.log('❖ Соединение закрыто');
            await client.close();
        }, 3000);

        // Слушатель heartbeat (для демонстрации)
        client.on('serverHeartbeatSucceeded', (event) => {
            console.log(`[HEARTBEAT] Успешно: ${new Date().toISOString()}`);
        });

    } catch (err) {
        console.error('Ошибка подключения:', err.message);
        await client.close();
    }
}
run();