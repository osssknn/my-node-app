require('dotenv').config();
const { MongoClient } = require('mongodb');

async function run() {
    const client = new MongoClient(process.env.MONGO_URI);
    try {
        await client.connect();
        const db = client.db(process.env.DB_NAME);
        const collection = db.collection('students');

        // Очистим коллекцию перед началом
        await collection.deleteMany({});

        console.log('=== INSERT ===');
        const res1 = await collection.insertOne({
            name: 'Иван Иванов', group_name: 'ББМО-01-23', course: 2, grade: 4.5, created_at: new Date()
        });
        console.log('✔ Вставлен:', res1.insertedId);

        const res2 = await collection.insertMany([
            { name: 'Мария Петрова', group_name: 'ББМО-01-23', course: 1, grade: 3.8, created_at: new Date() },
            { name: 'Петр Сидоров', group_name: 'ББМО-02-23', course: 3, grade: 2.5, created_at: new Date() }
        ]);
        console.log('✔ Вставлено 2 документа:', res2.insertedCount);

        console.log('\n=== SELECT ===');
        const all = await collection.find({}).toArray();
        console.log(`Всего документов: ${all.length}`);

        const filtered = await collection.find({ group_name: 'ББМО-01-23' }).toArray();
        console.log(`Студентов в ББМО-01-23: ${filtered.length}`);

        const projected = await collection.find({}, { projection: { name: 1, grade: 1, _id: 0 } }).toArray();
        console.log('Проекция (только name, grade):', projected);

        console.log('\n=== UPDATE ===');
        const upd1 = await collection.updateOne(
            { name: 'Иван Иванов' },
            { $set: { grade: 5.0 } }
        );
        console.log(`updateOne: matchedCount=${upd1.matchedCount}, modifiedCount=${upd1.modifiedCount}`);

        const upd2 = await collection.updateMany(
            { group_name: 'ББМО-01-23' },
            { $inc: { course: 1 } }
        );
        console.log(`updateMany (course+1): matchedCount=${upd2.matchedCount}`);

        console.log('\n=== DELETE ===');
        const del1 = await collection.deleteOne({ name: 'Петр Сидоров' });
        console.log(`deleteOne: deletedCount=${del1.deletedCount}`);

        const del2 = await collection.deleteMany({ grade: { $lt: 4.0 } });
        console.log(`deleteMany (grade < 4): deletedCount=${del2.deletedCount}`);

    } catch (err) {
        console.error(err);
    } finally {
        await client.close();
    }
}
run();