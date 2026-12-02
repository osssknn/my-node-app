const http = require('http');
const EventEmitter = require('events');
const logger = require('./logger');
const orderHandler = require('./orderHandler');

// === Задание 1: число Пи по формуле Мачина ===
const number = 15;

function arctan(x, terms) {
    let sum = 0;
    let sign = 1;
    let power = x;
    for (let i = 0; i < terms; i++) {
        sum += sign * power / (2 * i + 1);
        sign *= -1;
        power *= x * x;
    }
    return sum;
}

function PIII(decimals) {
    const terms = 20;
    const pi = 16 * arctan(1 / 5, terms) - 4 * arctan(1 / 239, terms);
    return pi.toFixed(decimals);
}

const piValue = PIII(number);

// === Задание 2,3: Event-Driven сервер ===
class AppServer extends EventEmitter {
    constructor() {
        super();
        this.server = null;
    }

    start(port) {
        this.server = http.createServer((req, res) => {
            this.emit('request:received', { url: req.url, method: req.method });

            if (req.method === 'GET' && req.url.startsWith('/order/')) {
                const orderId = req.url.split('/')[2];
                orderHandler.processOrder(orderId);
                res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end(`Заказ #${orderId} принят в обработку`);
                return;
            }

            // Главная страница с ФИО, группой и числом Пи (обратные кавычки!)
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(`<h1>Осокин Никита</h1><p>478</p><p>Ответ: ${piValue}</p>`);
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
}

// Инициализация
const app = new AppServer();

logger.setupLogger(app);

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
app.start(PORT);

setTimeout(() => {
    app.stop();
}, 10000);