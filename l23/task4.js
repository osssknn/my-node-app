require('dotenv').config();
const { MongoClient } = require('mongodb');

async function run() {
    const client = new MongoClient(process.env.MONGO_URI);
    try {
        await client.connect();
        const db = client.db(process.env.DB_NAME);
        const collection = db.collection('transactions_test');
        await collection.deleteMany({});

        console.log('=== Транзакция (успех) ===');
        const session = client.startSession();
        try {
            session.startTransaction();
            console.log('[BEGIN] Транзакция начата');
            
            await collection.insertOne({ name: 'Иван' }, { session });
            console.log('[INSERT] Студент 1: Иван');
            
            await collection.insertOne({ name: 'Мария' }, { session });
            console.log('[INSERT] Студент 2: Мария');
            
            await session.commitTransaction();
            console.log('[COMMIT] Транзакция зафиксирована ✔ Данные сохранены');
        } catch (err) {
            await session.abortTransaction();
            console.log('[ABORT] Откат выполнен');
        } finally {
            await session.endSession();
        }

        console.log('\n=== Транзакция (откат) ===');
        const session2 = client.startSession();
        try {
            session2.startTransaction();
            console.log('[BEGIN] Транзакция начата');
            
            await collection.insertOne({ name: 'Петр' }, { session2 });
            console.log('[INSERT] Студент 3: Петр');
            
            // Искусственная ошибка
            throw new Error('Искусственная ошибка!');
            
        } catch (err) {
            await session2.abortTransaction();
            console.log('[ABORT] Транзакция отменена ✔ Данные не сохранены (Петр не добавлен)');
        } finally {
            await session2.endSession();
        }

        const count = await collection.countDocuments();
        console.log(`Проверка: студентов в БД = ${count} (должно быть 2)`);

    } catch (err) {
        console.error(err);
    } finally {
        await client.close();
    }
}
run();