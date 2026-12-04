const express = require('express');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3000;
const SECRET_KEY = 'super_secret_key_for_lab16';

// Позволяет серверу читать JSON из тела POST/PUT запросов
app.use(express.json());

// ==========================================
// ЗАДАНИЕ 3: MIDDLEWARE
// ==========================================

// 1. Логирование
app.use((req, res, next) => {
    const start = Date.now();
    const date = new Date().toISOString().replace('T', ' ').substring(0, 19);
    
    // Слушаем событие окончания ответа, чтобы узнать статус-код
    res.on('finish', () => {
        const ms = Date.now() - start;
        console.log(`[${date}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${ms}ms`);
    });
    next();
});

// 2. Сжатие (gzip/deflate)
app.use(compression());

// 3. Ограничение скорости (100 запросов в минуту с одного IP)
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 минута
    max: 100,
    message: { error: 'Слишком много запросов, попробуйте позже', status: 429 }
});
app.use(limiter);

// ==========================================
// ЗАДАНИЕ 1: Базовые страницы
// ==========================================
app.get('/', (req, res) => {
    res.send(`
        <h1>Лабораторная работа №16</h1>
        <p>Группа: ББМО-01-23</p>
        <p>Текущая дата и время: ${new Date().toLocaleString()}</p>
        <p>Приветственное сообщение: Сервер на Express.js работает!</p>
        <h3>Доступные маршруты:</h3>
        <ul>
            <li><a href="/about">/about</a></li>
            <li><a href="/contacts">/contacts</a></li>
            <li><a href="/api/books">/api/books</a> (Список книг)</li>
            <li><a href="/api/books/stats">/api/books/stats</a> (Статистика)</li>
            <li><a href="/api-docs">/api-docs</a> (Документация)</li>
            <li><a href="/error">/error</a> (Тест ошибки)</li>
        </ul>
    `);
});

app.get('/about', (req, res) => {
    res.send('<h1>О разработчике</h1><p>Студент: Осокин Никита</p><p>Группа: ББМО-01-23</p>');
});

app.get('/contacts', (req, res) => {
    res.send('<h1>Контакты</h1><p>Email: nikita.osokin.89@gmail.com</p><p>GitHub: osssknn</p>');
});

// ==========================================
// ЗАДАНИЕ 5: АУТЕНТИФИКАЦИЯ (JWT)
// ==========================================
let users = [
    { id: 1, email: 'admin@mail.ru', password: '123', name: 'Админ', role: 'admin' }
];

app.post('/auth/register', (req, res) => {
    const { email, password, name } = req.body;
    if (!email || !password || !name) return res.status(400).json({ error: 'Заполните все поля' });
    if (users.find(u => u.email === email)) return res.status(400).json({ error: 'Пользователь уже существует' });
    
    const newUser = { id: users.length + 1, email, password, name, role: 'user' };
    users.push(newUser);
    res.status(201).json({ message: 'Успешная регистрация' });
});

app.post('/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) return res.status(401).json({ error: 'Неверный email или пароль' });

    const token = jwt.sign({ id: user.id, role: user.role }, SECRET_KEY, { expiresIn: '1h' });
    res.json({ token });
});

// Мидлвар для проверки токена
const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Нет токена авторизации' });
    
    const token = authHeader.split(' ')[1]; // Bearer TOKEN
    try {
        req.user = jwt.verify(token, SECRET_KEY);
        next();
    } catch (err) {
        res.status(403).json({ error: 'Невалидный токен' });
    }
};

// ==========================================
// ЗАДАНИЯ 2, 4, 5: API КНИГ
// ==========================================

// Генерация 100 книг при старте
const genres = ['роман', 'фантастика', 'детектив', 'поэзия', 'история'];
const authors = ['Толстой', 'Достоевский', 'Булгаков', 'Пушкин', 'Лермонтов'];
let books = [];
let nextBookId = 1;

for (let i = 1; i <= 100; i++) {
    books.push({
        id: nextBookId++,
        title: `Книга ${i}`,
        author: authors[Math.floor(Math.random() * authors.length)],
        year: 1800 + Math.floor(Math.random() * 200), // 1800 - 1999
        genre: genres[Math.floor(Math.random() * genres.length)],
        isbn: `978-${Math.floor(Math.random()*10000)}`,
        available: Math.random() > 0.2, // 80% доступны
        reviews: []
    });
}

// Кэширование GET запросов (Задание 5)
let cache = {};
const CACHE_TIME = 5 * 60 * 1000; // 5 минут

// Получить все книги (с фильтрацией, пагинацией, сортировкой, поиском)
app.get('/api/books', (req, res) => {
    // Проверяем кэш
    if (cache.books && Date.now() - cache.books.time < CACHE_TIME) {
        return res.json(cache.books.data);
    }

    let result = [...books];
    const { author, year, yearFrom, yearTo, limit, page, sort, search } = req.query;

    // Фильтрация
    if (author) result = result.filter(b => b.author.toLowerCase().includes(author.toLowerCase()));
    if (year) result = result.filter(b => b.year === parseInt(year));
    if (yearFrom) result = result.filter(b => b.year >= parseInt(yearFrom));
    if (yearTo) result = result.filter(b => b.year <= parseInt(yearTo));
    
    // Поиск по названию или автору
    if (search) {
        const s = search.toLowerCase();
        result = result.filter(b => b.title.toLowerCase().includes(s) || b.author.toLowerCase().includes(s));
    }

    // Сортировка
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

    // Пагинация
    const l = parseInt(limit) || 10;
    const p = parseInt(page) || 1;
    const offset = (p - 1) * l;
    result = result.slice(offset, offset + l);

    const responseData = { total, page: p, limit: l, data: result };
    
    // Сохраняем в кэш
    cache.books = { time: Date.now(), data: responseData };

    res.json(responseData);
});

// Статистика (Задание 4)
app.get('/api/books/stats', (req, res) => {
    const total = books.length;
    const byAuthor = {};
    const byGenre = {};
    let oldest = books[0], newest = books[0];

    books.forEach(b => {
        byAuthor[b.author] = (byAuthor[b.author] || 0) + 1;
        byGenre[b.genre] = (byGenre[b.genre] || 0) + 1;
        if (b.year < oldest.year) oldest = b;
        if (b.year > newest.year) newest = b;
    });

    res.json({
        totalBooks: total,
        byAuthor,
        byGenre,
        oldestBook: { title: oldest.title, year: oldest.year },
        newestBook: { title: newest.title, year: newest.year }
    });
});

// Получить конкретную книгу
app.get('/api/books/:id', (req, res) => {
    const book = books.find(b => b.id === parseInt(req.params.id));
    if (!book) return res.status(404).json({ error: 'Книга не найдена', status: 404 });
    res.json(book);
});

// Создать книгу (только для авторизованных)
app.post('/api/books', authenticate, (req, res) => {
    const { title, author, year, genre } = req.body;
    if (!title || !author || !year) return res.status(400).json({ error: 'Невалидные данные', status: 400 });
    
    // Проверка на дубликаты
    if (books.find(b => b.title === title && b.author === author)) {
        return res.status(400).json({ error: 'Такая книга уже есть', status: 400 });
    }

    const newBook = { id: nextBookId++, title, author, year, genre: genre || 'неизвестно', available: true, reviews: [] };
    books.push(newBook);
    cache = {}; // Очищаем кэш
    res.status(201).json(newBook);
});

// Обновить книгу
app.put('/api/books/:id', authenticate, (req, res) => {
    const book = books.find(b => b.id === parseInt(req.params.id));
    if (!book) return res.status(404).json({ error: 'Книга не найдена' });

    const { title, author, year, genre } = req.body;
    if (title) book.title = title;
    if (author) book.author = author;
    if (year) book.year = year;
    if (genre) book.genre = genre;
    
    cache = {};
    res.json(book);
});

// Удалить книгу (только для админа)
app.delete('/api/books/:id', authenticate, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступно только администраторам' });
    }
    const index = books.findIndex(b => b.id === parseInt(req.params.id));
    if (index === -1) return res.status(404).json({ error: 'Книга не найдена' });

    books.splice(index, 1);
    cache = {};
    res.json({ message: 'Книга удалена' });
});

// Добавить отзыв
app.post('/api/books/:id/reviews', authenticate, (req, res) => {
    const book = books.find(b => b.id === parseInt(req.params.id));
    if (!book) return res.status(404).json({ error: 'Книга не найдена' });
    const { text, rating } = req.body;
    if (!text) return res.status(400).json({ error: 'Введите текст отзыва' });
    
    book.reviews.push({ user: req.user.id, text, rating: rating || 5 });
    res.status(201).json({ message: 'Отзыв добавлен', reviews: book.reviews });
});

// Экспорт книг
app.get('/api/books/export', (req, res) => {
    res.setHeader('Content-Disposition', 'attachment; filename="books.json"');
    res.setHeader('Content-Type', 'application/json');
    res.send(JSON.stringify(books, null, 2));
});

// Документация (Задание 5 - имитация Swagger)
app.get('/api-docs', (req, res) => {
    res.send(`
        <h1>Документация API</h1>
        <p>Это базовая документация. В реальном проекте здесь был бы Swagger UI.</p>
        <ul>
            <li><b>GET /api/books</b> - Список книг (limit, page, sort, search, author, year)</li>
            <li><b>POST /auth/login</b> - Получить токен</li>
            <li><b>POST /api/books</b> - Создать книгу (нужен токен)</li>
        </ul>
    `);
});

// ==========================================
// ЗАДАНИЕ 3: ТЕСТИРОВАНИЕ ОШИБОК
// ==========================================
app.get('/error', (req, res) => {
    throw new Error('Это синхронная ошибка!');
});

app.get('/async-error', async (req, res) => {
    await new Promise((_, reject) => setTimeout(() => reject(new Error('Это асинхронная ошибка!')), 100));
});

// ==========================================
// ГЛОБАЛЬНЫЙ ОБРАБОТЧИК ОШИБОК (Middleware)
// ==========================================
app.use((err, req, res, next) => {
    console.error(`[ОШИБКА] ${err.message}`);
    res.status(500).json({ 
        error: err.message || 'Внутренняя ошибка сервера', 
        status: 500 
    });
});

// Запуск
app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
    console.log(`Сгенерировано ${books.length} книг для тестов.`);
});