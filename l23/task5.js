require('dotenv').config();
const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const { MongoClient } = require('mongodb');

const app = new Koa();
const router = new Router();
app.use(bodyParser());

const client = new MongoClient(process.env.MONGO_URI);
let db, students;

async function start() {
    await client.connect();
    db = client.db(process.env.DB_NAME);
    students = db.collection('students');
    console.log('[INFO] MongoDB подключена:', process.env.DB_NAME);

    // Middleware
    app.use(async (ctx, next) => {
        ctx.db = db;
        await next();
    });

    // Routes
    router.get('/api/students', async (ctx) => {
        const limit = parseInt(ctx.query.limit) || 10;
        const offset = parseInt(ctx.query.offset) || 0;
        const data = await students.find({}).skip(offset).limit(limit).toArray();
        const total = await students.countDocuments();
        ctx.body = { data, pagination: { total, limit, offset } };
    });

    router.post('/api/students/batch', async (ctx) => {
        const docs = ctx.request.body;
        const session = client.startSession();
        try {
            session.startTransaction();
            await students.insertMany(docs, { session });
            await session.commitTransaction();
            ctx.body = { inserted: docs.length, transaction: 'committed' };
        } catch (err) {
            await session.abortTransaction();
            ctx.status = 500;
            ctx.body = { error: 'Transaction rolled back' };
        } finally {
            await session.endSession();
        }
    });

    router.get('/api/students/stats', async (ctx) => {
        const stats = await students.aggregate([
            { $group: { _id: '$group_name', count: { $sum: 1 }, avgGrade: { $avg: '$grade' } } }
        ]).toArray();
        ctx.body = { total: await students.countDocuments(), byGroup: stats };
    });

    app.use(router.routes()).use(router.allowedMethods());

    app.listen(3000, () => {
        console.log('[INFO] Koa-сервер запущен на порту 3000');
    });
}
start();