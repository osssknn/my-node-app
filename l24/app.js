require('dotenv').config();
const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const helmet = require('koa-helmet');
const jwt = require('jsonwebtoken');
const { connectDB, getDB } = require('./db');
const { createUser, loginUser } = require('./services');

const app = new Koa();
const router = new Router();

// Middleware безопасности (Задание 4)
app.use(helmet());
app.use(bodyParser());

// Middleware логирования
app.use(async (ctx, next) => {
    console.log(`[${new Date().toISOString()}] ${ctx.method} ${ctx.url}`);
    ctx.set('X-Group', 'BBMO-01-23');
    await next();
});

// Централизованная обработка ошибок (Задание 1)
app.use(async (ctx, next) => {
    try {
        await next();
    } catch (err) {
        ctx.status = err.status || 500;
        ctx.body = { error: err.message || 'Internal Server Error' };
        if (err.details) ctx.body.details = err.details;
    }
});

// Middleware авторизации (Задание 4)
const authMiddleware = async (ctx, next) => {
    const authHeader = ctx.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        ctx.throw(401, 'Unauthorized: No token provided');
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        ctx.user = decoded;
        await next();
    } catch (err) {
        ctx.throw(401, 'Unauthorized: Invalid or expired token');
    }
};

// --- МАРШРУТЫ ---

// Регистрация и вход
router.post('/api/auth/register', async (ctx) => {
    const user = await createUser(ctx.request.body);
    ctx.status = 201;
    ctx.body = { data: user };
});

router.post('/api/auth/login', async (ctx) => {
    const result = await loginUser(ctx.request.body);
    ctx.body = result;
});

// Защищенные маршруты (только с токеном)
router.get('/api/users', authMiddleware, async (ctx) => {
    const db = getDB();
    // Пагинация и фильтрация (Задание 3)
    const page = parseInt(ctx.query.page) || 1;
    const limit = parseInt(ctx.query.limit) || 10;
    const skip = (page - 1) * limit;

    const users = await db.collection('users').find({}, { projection: { password: 0 } })
        .skip(skip).limit(limit).toArray();
    const total = await db.collection('users').countDocuments();

    ctx.body = {
        data: users,
        pagination: { total, page, limit, pages: Math.ceil(total / limit) }
    };
});

router.get('/api/users/stats', authMiddleware, async (ctx) => {
    const db = getDB();
    const stats = await db.collection('users').aggregate([
        { $group: { _id: '$group_name', count: { $sum: 1 }, avgAge: { $avg: '$age' } } }
    ]).toArray();
    ctx.body = { total: await db.collection('users').countDocuments(), byGroup: stats };
});

// Только для админа (Задание 4)
router.get('/api/admin/users', authMiddleware, async (ctx) => {
    if (ctx.user.role !== 'admin') {
        ctx.throw(403, 'Forbidden: admin role required');
    }
    const users = await getDB().collection('users').find({}, { projection: { password: 0 } }).toArray();
    ctx.body = { data: users };
});

// Документация Swagger (Задание 5 - упрощенная версия)
router.get('/api-docs', async (ctx) => {
    ctx.body = `
        <h1>API Documentation (Lab 24)</h1>
        <ul>
            <li><b>POST /api/auth/register</b> - Регистрация</li>
            <li><b>POST /api/auth/login</b> - Вход</li>
            <li><b>GET /api/users</b> - Список (требует токен)</li>
            <li><b>GET /api/users/stats</b> - Статистика (требует токен)</li>
            <li><b>GET /api/admin/users</b> - Все юзеры (только admin)</li>
        </ul>
    `;
});

app.use(router.routes()).use(router.allowedMethods());

// Запуск сервера
connectDB().then(() => {
    app.listen(process.env.PORT, () => {
        console.log(`[INFO] Koa-сервер на порту ${process.env.PORT}`);
        console.log(`[INFO] Группа: ББМО-01-23`);
        console.log(`[INFO] Документация: http://localhost:${process.env.PORT}/api-docs`);
    });
});