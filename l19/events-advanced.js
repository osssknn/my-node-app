const EventEmitter = require('events');

class PluginManager extends EventEmitter {
    constructor() {
        super();
        this.on('newListener', (event, listener) => {
            console.log(`[newListener] Добавлен слушатель "${event}"`);
        });
        this.on('removeListener', (event, listener) => {
            console.log(`[removeListener] Удалён слушатель "${event}"`);
        });
    }
    registerPlugin(name, event) {
        this.on(event, () => {
            console.log(`[PLUGIN] Зарегистрирован: ${name}`);
        });
        this.emit(event);
    }
    removePlugin(event) {
        this.removeAllListeners(event);
    }
}

console.log('=== Система плагинов ===');
const pm = new PluginManager();
pm.registerPlugin('LoggerPlugin', 'log');
pm.registerPlugin('AlertPlugin', 'alert');
pm.removePlugin('log');

console.log('\n=== Демонстрация утечки ===');
const leakEmitter = new EventEmitter();
const dummy = () => {};
for (let i = 0; i < 10; i++) leakEmitter.on('leak', dummy);
console.log(`Слушателей до: ${leakEmitter.listenerCount('leak')}`);
for (let i = 0; i < 1000; i++) leakEmitter.on('leak', dummy);
console.log(`Слушателей после добавления 1000: ${leakEmitter.listenerCount('leak')}`);
leakEmitter.removeAllListeners('leak');
console.log(`Слушателей после removeAllListeners: ${leakEmitter.listenerCount('leak')}`);

console.log('\n=== Асинхронные слушатели ===');
const asyncEmitter = new EventEmitter();
asyncEmitter.on('async-event', async () => {
    await new Promise(r => setTimeout(r, 100));
    console.log('[BBMO-01-23] async-слушатель завершён через 100ms');
});
console.log('[BBMO-01-23] emit вызван (не ждёт async-слушатель)');
asyncEmitter.emit('async-event');
