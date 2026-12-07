const EventEmitter = require('events');

// Наследование от EventEmitter
class DatabaseConnection extends EventEmitter {
    connect() {
        this.emit('connect');
    }
    query(sql) {
        const result = sql.includes('SELECT') ? '50 записей' : '1 запись добавлена';
        this.emit('query', sql, result);
    }
    close() {
        this.emit('close');
    }
    error(msg) {
        this.emit('error', new Error(msg));
    }
}

console.log('=== DatabaseConnection (группа ББМО-01-23) ===');
const db = new DatabaseConnection();

// Подписка на события
db.on('connect', () => {
    console.log('[EVENT] Подключение к БД...');
    console.log('[EVENT] Соединение установлено');
});

db.on('query', (sql, result) => {
    console.log(`[EVENT] Выполнение запроса: ${sql}`);
    console.log(`[EVENT] Результат: ${result}`);
});

db.on('close', () => {
    console.log('[EVENT] Закрытие соединения');
    console.log('[EVENT] Соединение закрыто');
});

db.on('error', (err) => {
    console.log(`[EVENT] Ошибка: ${err.message}`);
});

// Выполнение операций
db.connect();
db.query('SELECT * FROM students');
db.query('INSERT INTO students');
db.close();

// Демонстрация ошибки
console.log('\n=== Демонстрация ошибки ===');
db.error('Connection timeout');

// Демонстрация падения без слушателя error
console.log('\n=== Падение без слушателя error ===');
const db2 = new DatabaseConnection();
try {
    db2.error('Нет слушателя для этой ошибки!');
} catch (err) {
    console.log(`Процесс перехвачен! Node.js выбросил: ${err.message}`);
}