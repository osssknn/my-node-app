const { Writable } = require('stream');

console.log('=== Демонстрация Writable-потока ===');

let totalChunks = 0;

const myWritable = new Writable({
    highWaterMark: 16, // Очень маленький буфер для демонстрации
    write(chunk, encoding, callback) {
        totalChunks++;
        console.log(`[WRITE] ${chunk.toString().trim()}`);
        
        // Имитируем задержку обработки
        setTimeout(() => {
            callback();
        }, 100);
    }
});

const dataToWrite = [
    'Группа: ББМО-01-23\n',
    'Студент: Осокин Никита\n',
    'Лабораторная работа: №21\n',
    'Тема: Потоки в Node.js\n'
];

myWritable.on('drain', () => {
    console.log('[DRAIN] Буфер освобождён, продолжаем запись');
});

myWritable.on('finish', () => {
    console.log('[FINISH] Все данные записаны');
    console.log(`Всего записано: ${totalChunks} чанка`);
});

// Записываем данные
for (let i = 0; i < dataToWrite.length; i++) {
    const isBufferFree = myWritable.write(dataToWrite[i]);
    console.log(`write() вернул: ${isBufferFree} ${isBufferFree ? '' : '← буфер переполнен!'}`);
}

myWritable.end();