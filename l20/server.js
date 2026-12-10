const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = 3000;
const GROUP = 'ББМО-01-23';

// --- Задание 5: Метрики ---
let metrics = {
    total: 0,
    byMethod: { GET: 0, POST: 0, PUT: 0, DELETE: 0 },
    byStatus: {}
};

// --- Задание 4: База данных в памяти ---
let students = [
    { id: 1, name: "Иван Иванов", group: GROUP },
    { id: 2, name: "Петр Петров", group: "ББМО-02-23" }
];
let nextId = 3;

// --- Задание 3: Функция чтения тела запроса (с лимитом 1 МБ) ---
function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        let size = 0;
        req.on('data', chunk => {
            size += chunk.length;
            if (size > 1024 * 1024) {
                reject({ status: 413, message: 'Payload Too Large' });
                req.destroy();
            }
            body += chunk.toString();
        });
        req.on('end', () => resolve(body));
        req.on('error', (err) => reject({ status: 500, message: err.message }));
    });
}

// --- Задание 5: Кэш ---
const cache = new Map();
const CACHE_TTL = 60 * 1000; // 60 секунд

// --- Главный сервер ---
const server = http.createServer(async (req, res) => {
    // Парсим URL
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;
    const method = req.method;

    // Задание 5: Метрики
    metrics.total++;
    if (metrics.byMethod[method] !== undefined) metrics.byMethod[method]++;

    // Устанавливаем базовые заголовки (Задание 5)
    res.setHeader('X-Powered-By', 'Node.js');
    res.setHeader('X-Group', 'BBMO-01-23'); 

    // Вспомогательная функция для отправки ответа
    const send = (status, contentType, data, isJson = false) => {
        res.writeHead(status, { 'Content-Type': contentType });
        res.end(isJson ? JSON.stringify(data, null, 2) : data);
        
        metrics.byStatus[status] = (metrics.byStatus[status] || 0) + 1;
        const time = new Date().toISOString().replace('T', ' ').substring(0, 19);
        console.log(`[${time}] [${GROUP}] ${method} ${pathname} ${status}`);
    };

    try {
        // ==========================================
        // ЗАДАНИЕ 1: Базовые маршруты
        // ==========================================
        if (method === 'GET' && pathname === '/') {
            return send(200, 'text/html; charset=utf-8', `
                <h1>=== Лабораторная работа №20 ===</h1>
                <p>Группа: ${GROUP}</p>
                <p>Метод: ${method}</p>
                <p>URL: ${pathname}</p>
            `);
        }
        if (method === 'GET' && pathname === '/about') {
            return send(200, 'text/html; charset=utf-8', `
                <h1>=== О студенте ===</h1>
                <p>Группа: ${GROUP}</p>
                <p>Студент: Осокин Никита</p>
            `);
        }

        // ==========================================
        // ЗАДАНИЕ 2: Заголовки
        // ==========================================
        if (method === 'GET' && pathname === '/headers') {
            return send(200, 'application/json; charset=utf-8', {
                headers: req.headers,
                method: req.method,
                url: req.url,
                httpVersion: req.httpVersion
            }, true);
        }
        if (method === 'GET' && pathname === '/headers/set') {
            res.setHeader('X-Group', 'BBMO-01-23');
            res.setHeader('Cache-Control', 'no-cache');
            return send(200, 'text/html; charset=utf-8', '<h1>Заголовки установлены!</h1>');
        }
        if (method === 'GET' && pathname === '/headers/check') {
            return send(200, 'application/json; charset=utf-8', {
                hasContentType: res.hasHeader('Content-Type'),
                hasXGroup: res.hasHeader('X-Group'),
                hasUnknown: res.hasHeader('X-Unknown')
            }, true);
        }

        // ==========================================
        // ЗАДАНИЕ 3: Чтение тела запроса (Echo и Form)
        // ==========================================
        if (method === 'POST' && pathname === '/echo') {
            const body = await readBody(req);
            const contentType = req.headers['content-type'] || '';
            
            if (contentType.includes('application/json')) {
                try {
                    const parsed = JSON.parse(body);
                    parsed.group = GROUP;
                    console.log(`Размер тела: ${Buffer.byteLength(body)} байт`);
                    return send(200, 'application/json; charset=utf-8', parsed, true);
                } catch (e) {
                    return send(400, 'application/json; charset=utf-8', { error: 'Invalid JSON' }, true);
                }
            } else {
                console.log(`Размер тела: ${Buffer.byteLength(body)} байт`);
                return send(200, 'text/plain; charset=utf-8', `Echo: ${body}`);
            }
        }
        if (method === 'POST' && pathname === '/form') {
            const body = await readBody(req);
            const params = new URLSearchParams(body);
            const obj = {};
            for (const [key, value] of params) obj[key] = value;
            return send(200, 'application/json; charset=utf-8', obj, true);
        }

        // ==========================================
        // ЗАДАНИЕ 4: Маршрутизация REST API
        // ==========================================
        if (pathname === '/api/students' || pathname.startsWith('/api/students/')) {
            if (method === 'GET' && pathname === '/api/students') {
                let result = students;
                const groupQuery = parsedUrl.searchParams.get('group');
                if (groupQuery) result = result.filter(s => s.group === groupQuery);
                return send(200, 'application/json; charset=utf-8', result, true);
            }
            if (method === 'POST' && pathname === '/api/students') {
                const body = await readBody(req);
                const data = JSON.parse(body);
                const newStudent = { id: nextId++, name: data.name, group: GROUP };
                students.push(newStudent);
                return send(201, 'application/json; charset=utf-8', newStudent, true);
            }

            const match = pathname.match(/^\/api\/students\/(\d+)$/);
            if (match) {
                const id = parseInt(match[1]);
                const student = students.find(s => s.id === id);

                if (method === 'GET') {
                    if (!student) return send(404, 'application/json; charset=utf-8', { error: 'Not found' }, true);
                    return send(200, 'application/json; charset=utf-8', student, true);
                }
                if (method === 'PUT') {
                    if (!student) return send(404, 'application/json; charset=utf-8', { error: 'Not found' }, true);
                    const body = await readBody(req);
                    const data = JSON.parse(body);
                    student.name = data.name || student.name;
                    return send(200, 'application/json; charset=utf-8', student, true);
                }
                if (method === 'DELETE') {
                    if (!student) return send(404, 'application/json; charset=utf-8', { error: 'Not found' }, true);
                    students = students.filter(s => s.id !== id);
                    return send(200, 'application/json; charset=utf-8', { deleted: true, id }, true);
                }
                return send(405, 'application/json; charset=utf-8', { error: 'Method Not Allowed' }, true);
            }
            if (method !== 'GET' && method !== 'POST') return send(405, 'text/plain; charset=utf-8', '405 Method Not Allowed');
        }

        // ==========================================
        // ЗАДАНИЕ 5: Статика, Стриминг, Метрики, Кэш
        // ==========================================
        
        // Статика /static/*
        if (method === 'GET' && pathname.startsWith('/static/')) {
            let filePath = path.join(__dirname, 'public', pathname.replace('/static/', ''));
            
            // Защита от Path Traversal
            if (!filePath.startsWith(path.join(__dirname, 'public'))) {
                return send(403, 'text/plain; charset=utf-8', '403 Forbidden');
            }

            // Кэширование
            if (cache.has(pathname)) {
                const cached = cache.get(pathname);
                if (Date.now() - cached.time < CACHE_TTL) {
                    res.setHeader('Cache-Control', 'max-age=60');
                    return send(200, cached.mime, cached.data);
                }
            }

            fs.readFile(filePath, (err, data) => {
                if (err) return send(404, 'text/plain; charset=utf-8', '404 Not Found');
                
                const ext = path.extname(filePath);
                const mime = ext === '.css' ? 'text/css; charset=utf-8' : ext === '.html' ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8';
                
                cache.set(pathname, { time: Date.now(), mime, data });
                res.setHeader('Cache-Control', 'max-age=60');
                return send(200, mime, data);
            });
            return;
        }

        // Стриминг /stream
        if (method === 'GET' && pathname === '/stream') {
            res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
            const stream = fs.createReadStream(__filename);
            stream.pipe(res);
            metrics.byStatus[200] = (metrics.byStatus[200] || 0) + 1;
            return;
        }

        // Метрики /metrics
        if (method === 'GET' && pathname === '/metrics') {
            return send(200, 'application/json; charset=utf-8', {
                group: GROUP,
                total: metrics.total,
                byMethod: metrics.byMethod,
                byStatus: metrics.byStatus,
                uptime: process.uptime()
            }, true);
        }

        // 404 - Если ничего не подошло
        send(404, 'text/html; charset=utf-8', `<h1>=== 404 Not Found ===</h1><p>Путь ${pathname} не найден</p>`);

    } catch (err) {
        if (err.status === 413) {
            return send(413, 'text/plain; charset=utf-8', '413 Payload Too Large');
        }
        send(500, 'application/json; charset=utf-8', { error: 'Internal Server Error', message: err.message }, true);
    }
});

server.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
    console.log(`Группа: ${GROUP}`);
});