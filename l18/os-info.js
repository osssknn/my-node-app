const os = require('os');

console.log('=== Информация о системе (группа ББМО-01-23) ===');

// Собираем данные
const platform = os.platform();
const type = os.type();
const arch = os.arch();
const release = os.release();
const hostname = os.hostname();
const uptimeSec = os.uptime();

// Переводим секунды в часы, минуты, секунды
const hours = Math.floor(uptimeSec / 3600);
const minutes = Math.floor((uptimeSec % 3600) / 60);
const seconds = Math.floor(uptimeSec % 60);

console.log(`Платформа: ${platform}`);
console.log(`Тип ОС: ${type}`);
console.log(`Архитектура: ${arch}`);
console.log(`Версия ОС: ${release}`);
console.log(`Имя хоста: ${hostname}`);
console.log(`Время работы: ${hours} ч ${minutes} мин ${seconds} сек`);

// Условный вывод
if (platform === 'win32') {
    console.log('Вы работаете в Windows');
} else if (platform === 'linux') {
    console.log('Вы работаете в Linux');
} else if (platform === 'darwin') {
    console.log('Вы работаете в macOS');
} else {
    console.log('Неизвестная платформа');
}