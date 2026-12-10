const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router();

// Плагин, чтобы сервер понимал JSON из POST/PUT запросов
app.use(bodyParser());

// ==========================================
// ЗАДАНИЕ 3: Middleware (логирование и ошибки)
// ==========================================

// Логирование запросов
app.use(async (ctx, next) => {
    const start = Date.now();
    const date = new Date().toISOString().replace('T', ' ').substring(0, 19);
    await next(); 
    const ms = Date.now() - start;
    console.log(`[${date}] ${ctx.method} ${ctx.url} - ${ms}ms`);
});

// Обработка ошибок
app.use(async (ctx, next) => {
    try {
        await next();
    } catch (err) {
        ctx.status = err.status || 500;
        ctx.body = { error: err.message || 'Внутренняя ошибка сервера', status: ctx.status };
        console.error(`Ошибка: ${err.message}`);
    }
});

// Проверка авторизации
async function authMiddleware(ctx, next) {
    if (!ctx.headers.authorization) {
        ctx.throw(401, 'Неавторизован. Отсутствует заголовок Authorization');
    }
    await next();
}

// ==========================================
// ЗАДАНИЕ 1: Главная страница
// ==========================================
router.get('/', (ctx) => {
    ctx.type = 'html';
    ctx.body = `
        <h1>Лабораторная работа №15</h1>
        <p>Группа: ББМО-01-23</p>
        <p>Текущая дата и время: ${new Date().toLocaleString()}</p>
        <p>Приветственное сообщение: Добро пожаловать на сервер Koa.js!</p>
        <hr>
        <a href="/api/users">/api/users</a> | 
        <a href="/students">/students</a> | 
        <a href="/protected">/protected (нужна авторизация)</a> | 
        <a href="/error">/error (тест ошибки)</a>
    `;
});

// ==========================================
// ЗАДАНИЕ 3: Тестовые маршруты
// ==========================================
router.get('/protected', authMiddleware, (ctx) => {
    ctx.body = { message: 'Доступ к защищенному маршруту разрешен!' };
});

router.get('/error', (ctx) => {
    ctx.throw(500, 'Это тестовая ошибка для проверки middleware');
});

// ==========================================
// ЗАДАНИЕ 2: API пользователей
// ==========================================
let users = [
    { id: 1, name: "Иванов Иван", group: "ББМО-01-23" },
    { id: 2, name: "Петров Петр", group: "ББМО-02-23" }
];
let nextUserId = 3;

router.get('/api/users', (ctx) => { ctx.body = users; });

router.post('/api/users', (ctx) => {
    const { name, group } = ctx.request.body;
    if (!name || !group) ctx.throw(400, 'Невалидные данные: нужны name и group');
    const newUser = { id: nextUserId++, name, group };
    users.push(newUser);
    ctx.status = 201;
    ctx.body = newUser;
});

router.put('/api/users/:id', (ctx) => {
    const id = parseInt(ctx.params.id);
    const user = users.find(u => u.id === id);
    if (!user) ctx.throw(404, 'Пользователь не найден');
    const { name, group } = ctx.request.body;
    if (!name || !group) ctx.throw(400, 'Невалидные данные');
    user.name = name; user.group = group;
    ctx.body = user;
});

router.delete('/api/users/:id', (ctx) => {
    const id = parseInt(ctx.params.id);
    const index = users.findIndex(u => u.id === id);
    if (index === -1) ctx.throw(404, 'Пользователь не найден');
    users.splice(index, 1);
    ctx.body = { message: `Пользователь с ID ${id} удален` };
});

// ==========================================
// ЗАДАНИЕ 4 и 5: API студентов
// ==========================================
const firstNames = ['Анна', 'Александр', 'Алексей', 'Иван', 'Мария', 'Петр', 'Елена', 'Дмитрий', 'Ольга', 'Антон'];
const lastNames = ['Иванов', 'Петров', 'Сидоров', 'Смирнов', 'Кузнецов', 'Попов', 'Васильев', 'Соколов'];
const groups = ['ББМО-01-23', 'ББМО-02-23', 'ББМО-03-23'];

let students = [];
let nextStudentId = 1;

// Генерируем 50 студентов при старте
for (let i = 1; i <= 50; i++) {
    const name = `${lastNames[Math.floor(Math.random() * lastNames.length)]} ${firstNames[Math.floor(Math.random() * firstNames.length)]}`;
    const group = groups[Math.floor(Math.random() * groups.length)];
    const course = Math.floor(Math.random() * 4) + 1;
    students.push({ id: nextStudentId++, name, group, course });
}

router.get('/students', (ctx) => {
    let result = [...students];
    const { group, limit, offset, sort, search } = ctx.query;

    if (group) result = result.filter(s => s.group === group);
    if (search) result = result.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));

    if (sort) {
        const isDesc = sort.startsWith('-');
        const field = isDesc ? sort.substring(1) : sort;
        result.sort((a, b) => {
            if (a[field] < b[field]) return isDesc ? 1 : -1;
            if (a[field] > b[field]) return isDesc ? -1 : 1;
            return 0;
        });
    }

    const total = result.length;

    if (limit || offset) {
        const l = parseInt(limit) || 10;
        const o = parseInt(offset) || 0;
        result = result.slice(o, o + l);
    }

    ctx.body = { total, data: result };
});

router.get('/students/:id', (ctx) => {
    const id = parseInt(ctx.params.id);
    const student = students.find(s => s.id === id);
    if (!student) ctx.throw(404, 'Студент не найден');
    ctx.body = student;
});

router.post('/students', (ctx) => {
    const { name, group, course } = ctx.request.body;
    if (!name || !group || !course) ctx.throw(400, 'Невалидные данные');
    const newStudent = { id: nextStudentId++, name, group, course };
    students.push(newStudent);
    ctx.status = 201;
    ctx.body = newStudent;
});

router.put('/students/:id', (ctx) => {
    const id = parseInt(ctx.params.id);
    const student = students.find(s => s.id === id);
    if (!student) ctx.throw(404, 'Студент не найден');
    const { name, group, course } = ctx.request.body;
    if (name) student.name = name;
    if (group) student.group = group;
    if (course) student.course = course;
    ctx.body = student;
});

router.delete('/students/:id', (ctx) => {
    const id = parseInt(ctx.params.id);
    const index = students.findIndex(s => s.id === id);
    if (index === -1) ctx.throw(404, 'Студент не найден');
    students.splice(index, 1);
    ctx.body = { message: `Студент с ID ${id} удален` };
});

// Подключаем маршруты
app.use(router.routes()).use(router.allowedMethods());

// Запуск
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
    console.log(`Сгенерировано ${students.length} студентов.`);
});