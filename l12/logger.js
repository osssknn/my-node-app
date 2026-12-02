const fs = require('fs');

function setupLogger(app) {
    // Подписываемся на события сервера
    app.on('server:started', (port) => {
        logToFile('server:started', `Порт: ${port}`);
    });

    app.on('server:stopped', () => {
        logToFile('server:stopped', 'Сервер остановлен');
    });

    app.on('request:received', (data) => {
        logToFile('request:received', `${data.method} ${data.url}`);
    });
}

function logToFile(eventName, data) {
    const time = new Date().toISOString();
    const logMessage = `[${time}] ${eventName}: ${data}\n`;
    
    // Асинхронная запись в файл
    fs.appendFile('logs.txt', logMessage, (err) => {
        if (err) console.error('Ошибка записи в лог:', err);
    });
}

module.exports = { setupLogger };