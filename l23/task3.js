require('dotenv').config();
const { MongoClient } = require('mongodb');

async function run() {
    const client = new MongoClient(process.env.MONGO_URI);
    try {
        await client.connect();
        const db = client.db(process.env.DB_NAME);
        const collection = db.collection('students');

        // Очистим и создадим тестовые данные
        await collection.deleteMany({});
        const bulkData = [];
        for (let i = 1; i <= 100; i++) {
            bulkData.push({
                name: `Студент_${i}`, group_name: `ББМО-0${(i%3)+1}-23`,
                course: (i % 4) + 1, grade: Math.floor(Math.random() * 4) + 2
            });
        }
        await collection.insertMany(bulkData);

        console.log('=== Агрегации ===');
        const avgGrade = await collection.aggregate([
            { $group: { _id: '$group_name', avgGrade: { $avg: '$grade' } } },
            { $sort: { _id: 1 } }
        ]).toArray();
        console.log('Средний балл по группам:', avgGrade);

        console.log('\n=== Индексы ===');
        await collection.createIndex({ group_name: 1 });
        await collection.createIndex({ group_name: 1, grade: -1 });
        console.log('✔ Индексы созданы');

        console.log('\n=== Текстовый поиск ===');
        await collection.createIndex({ name: 'text' });
        const textSearch = await collection.find({ $text: { $search: 'Студент_1' } }).toArray();
        console.log(`Поиск по тексту: найдено ${textSearch.length}`);

    } catch (err) {
        console.error(err);
    } finally {
        await client.close();
    }
}
run();