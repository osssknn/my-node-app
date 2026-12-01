const http = require('http'); 
const number = 15;
function arctan(x, terms) {
    let sum = 0; 
    let sign = 1;
    let power =  x;
    for (let i = 0; i < terms; i++) {
        sum += sign * power / (2 * i + 1);
        sign *= -1;
        power *= x * x;
const http = require('http');
const EventEmitter = require('events');
const logger = require('./logger');
const orderHandler = require('./orderHandler');
const userTracker = require('./userTracker');

// Задание 1: Класс AppServer
class AppServer extends EventEmitter {
    constructor() {
        super();
        this.server = null;
    }

    start(port) {
        this.server = http.createServer((req, res) => {
            // Генерируем событие при запросе
            this.emit('request:received', { url: req.url, method: req.method });

            // Задание 3: Эндпоинт для заказа
            if (req.method === 'GET' && req.url.startsWith('/order/')) {
                const orderId = req.url.split('/')[2];
                orderHandler.processOrder(orderId);
                res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end(`Заказ #${orderId} принят в обработку`);
                return;
            }

            // Обычный ответ
            res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Hello from Event-Driven Server!');
        });

        this.server.listen(port, () => {
            this.emit('server:started', port);
        });
    }

    stop() {
        if (this.server) {
            this.server.close(() => {
                this.emit('server:stopped');
            });
        }
    }
    return sum;
}
function PIII(decimals) {
    const terms = 20;
    const pi = 16 * arctan(1/5, terms) - 4 * arctan(1/239, terms);
    return pi.toFixed(decimals);
}
 const piValue = PIII(number);
const server = http.createServer((req, res) => { 
res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); 
res.end('<h1>Осокин Никита</h1><p>478</p><p>Ответ: ${piValue}</p>'); 

// Инициализация
const app = new AppServer();

// Задание 2: Подключаем логгер
logger.setupLogger(app);

// Подписываемся на события для вывода в консоль
app.on('server:started', (port) => {
    console.log(`Сервер запущен на порту ${port}`);
});

app.on('request:received', (data) => {
    console.log(`Получен запрос: ${data.method} ${data.url}`);
});

app.on('server:stopped', () => {
    console.log('Сервер остановлен');
});
const PORT = 3000; 
server.listen(PORT, () => { 
console.log(`Сервер запущен на http://localhost:${PORT}`); 
});

// Запуск
app.start(3000);

// Эмуляция остановки через 10 секунд (исправленный синтаксис)
setTimeout(() => {
    app.stop();
}, 10000);