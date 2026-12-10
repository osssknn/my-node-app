const EventEmitter = require('events');
const emitter = new EventEmitter();

console.log('=== Демонстрация EventEmitter ===');

// Подписка на события
emitter.on('greet', (name) => console.log(`[greet] Привет, ${name}!`));
emitter.on('info', () => console.log(`[info] Группа: ББМО-01-23`));
emitter.on('bye', () => console.log(`[bye] До свидания!`));

// Эмитим события по очереди
emitter.emit('greet', 'Иван');
emitter.emit('info');
emitter.emit('bye');

// Демонстрация возвращаемого значения emit()
const unknownResult = emitter.emit('unknown');
const greetResult = emitter.emit('greet', 'Петр');

console.log(`Событие "unknown" без слушателей: ${unknownResult}`);
console.log(`Событие "greet" со слушателями: ${greetResult}`);