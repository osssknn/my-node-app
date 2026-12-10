const EventEmitter = require('events');
const http = require('http');

class EventBus extends EventEmitter {
    constructor() {
        super();
        this.listenersMap = new Map();
        this.anyListeners = [];
        this.metrics = {};
        this.totalEvents = 0;
    }

    on(event, listener, priority = 0, isOnce = false) {
        if (!this.listenersMap.has(event)) this.listenersMap.set(event, []);
        const entry = { listener, priority, isOnce };
        this.listenersMap.get(event).push(entry);
        this.listenersMap.get(event).sort((a, b) => b.priority - a.priority);
        return this;
    }

    once(event, listener, priority = 0) {
        return this.on(event, listener, priority, true);
    }

    onAny(listener) {
        this.anyListeners.push(listener);
        return this;
    }

    off(event, listener) {
        if (this.listenersMap.has(event)) {
            const list = this.listenersMap.get(event).filter(e => e.listener !== listener);
            this.listenersMap.set(event, list);
        }
        return this;
    }

    emit(event, ...args) {
        this.metrics[event] = (this.metrics[event] || 0) + 1;
        this.totalEvents++;

        this.anyListeners.forEach(l => l(event, args));

        if (this.listenersMap.has(event)) {
            const entries = this.listenersMap.get(event);
            const toRemove = [];
            for (const entry of entries) {
                try {
                    entry.listener(...args);
                } catch (err) {
                    console.error(`[ERROR] [ББМО-01-23] Ошибка в слушателе "${event}": ${err.message}`);
                    this.metrics[event + '_errors'] = (this.metrics[event + '_errors'] || 0) + 1;
                }
                if (entry.isOnce) toRemove.push(entry);
            }
            if (toRemove.length > 0) {
                this.listenersMap.set(event, entries.filter(e => !toRemove.includes(e)));
            }
        }
        return true;
    }

    getMetrics() {
        const listeners = {};
        for (const [key, val] of this.listenersMap.entries()) {
            if (val.length > 0) listeners[key] = val.length;
        }
        return { group: 'ББМО-01-23', events: this.metrics, total: this.totalEvents, listeners };
    }
}

console.log('=== EventBus (группа ББМО-01-23) ===');
const bus = new EventBus();

bus.onAny((event, args) => console.log(`[onAny] Событие "${event}" с аргументами:`, args));

console.log('--- Приоритеты ---');
bus.on('priority', () => console.log('[priority 0] Низкий приоритет'), 0);
bus.on('priority', () => console.log('[priority 10] Высокий приоритет'), 10);
bus.on('priority', () => console.log('[priority 5] Средний приоритет'), 5);
bus.emit('priority');

console.log('\n--- Once-кэш ---');
let onceCount = 0;
bus.on('tick', () => console.log('[tick] Вызов 1'));
bus.once('tick', () => { onceCount++; console.log('[once] Сработал!'); });
bus.emit('tick');
bus.emit('tick');
bus.emit('tick');

console.log('\n--- Обработка ошибок ---');
bus.on('test', () => { throw new Error('Тестовая ошибка!'); });
bus.emit('test');

const server = http.createServer((req, res) => {
    bus.emit('request', req.url);
    if (req.url === '/metrics') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(bus.getMetrics(), null, 2));
    } else {
        res.end('OK');
    }
});

server.listen(3000, () => {
    console.log('\nСервер запущен на http://localhost:3000/metrics');
    console.log('Открой ссылку в браузере, чтобы увидеть метрики!');
});
