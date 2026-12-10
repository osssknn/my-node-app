const EventEmitter = require('events');
const emitter = new EventEmitter();

console.log('=== Сравнение on и once ===');
let onCount = 0;
let onceCount = 0;

// on вызывается всегда
emitter.on('tick', () => {
    onCount++;
    console.log(`[tick #${onCount}] on-слушатель`);
});

// once вызывается только 1 раз
emitter.once('tick', () => {
    onceCount++;
    console.log(`[tick #${onCount}] once-слушатель`);
});

// Эмитим 3 раза
emitter.emit('tick');
emitter.emit('tick');
emitter.emit('tick');

console.log(`on-слушатель вызван: ${onCount} раза`);
console.log(`once-слушатель вызван: ${onceCount} раз`);

console.log('\n=== Управление подписками ===');
const listener1 = () => {};
const listener2 = () => {};
const listener3 = () => {};

emitter.on('test', listener1);
emitter.on('test', listener2);
emitter.on('test', listener3);

console.log(`Слушателей до удаления: ${emitter.listenerCount('test')}`);

emitter.removeListener('test', listener2);
console.log(`Слушателей после удаления одного: ${emitter.listenerCount('test')}`);

emitter.removeAllListeners('test');
console.log(`Слушателей после removeAllListeners: ${emitter.listenerCount('test')}`);

console.log('\n=== Порядок вызова ===');
emitter.on('order', () => console.log('1. Первый слушатель (группа ББМО-01-23)'));
emitter.on('order', () => console.log('2. Второй слушатель'));
emitter.on('order', () => console.log('3. Третий слушатель'));
emitter.emit('order');