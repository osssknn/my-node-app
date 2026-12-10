const { Readable } = require('stream');

console.log('=== Демонстрация Readable-потока ===');

const chunks = [
    'Группа: ББМО-01-23\n',
    'Студент: Осокин Никита\n',
    'Лабораторная работа: №21\n',
    'Тема: Потоки в Node.js\n'
];

let chunkIndex = 0;
let totalChunks = 0;
let totalSize = 0;

const myReadable = new Readable({
    read(size) {
        if (chunkIndex < chunks.length) {
            const chunk = chunks[chunkIndex];
            totalChunks++;
            totalSize += Buffer.byteLength(chunk);
            console.log(`[CHUNK ${chunkIndex + 1}] ${chunk.trim()}`);
            this.push(chunk);
            chunkIndex++;
        } else {
            this.push(null); // Конец потока
        }
    }
});

myReadable.on('data', () => {});

myReadable.on('end', () => {
    console.log('[END] Поток завершён');
    console.log(`Всего получено чанков: ${totalChunks}`);
    console.log(`Общий размер данных: ${totalSize} байт`);
});

myReadable.on('error', (err) => {
    console.error('[ERROR]', err.message);
});