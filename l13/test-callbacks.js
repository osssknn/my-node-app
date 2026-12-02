const FileManager = require('./fileOperations');
const fileManager = new FileManager('./test-data');

console.log('=== ТЕСТИРОВАНИЕ КОЛБЭКОВ ===\n');

fileManager.createFile('test1.txt', 'Привет, мир!', (err, filePath) => {
    if (err) return console.error('Ошибка создания:', err.message);
    console.log(`1. Файл создан: ${filePath}`);

    fileManager.readFile('test1.txt', (err, content) => {
        if (err) return console.error('Ошибка чтения:', err.message);
        console.log(`2. Содержимое: "${content}"`);

        fileManager.getFileStats('test1.txt', (err, stats) => {
            if (err) return console.error('Ошибка статистики:', err.message);
            console.log(`3. Статистика: Размер: ${stats.size} байт, Создан: ${stats.created}`);

            fileManager.createFile('test2.txt', 'Второй файл', (err) => {
                if (err) return console.error(err.message);
                console.log(`4. Второй файл создан`);

                fileManager.listFiles((err, files) => {
                    if (err) return console.error(err.message);
                    console.log(`5. Файлы в директории:`, files);

                    fileManager.deleteFile('test1.txt', (err) => {
                        if (err) return console.error(err.message);
                        console.log(`6. test1.txt удалён`);

                        fileManager.deleteFile('test2.txt', (err) => {
                            if (err) return console.error(err.message);
                            console.log(`7. test2.txt удалён`);
                            console.log('\nВсе операции завершены! (Обратите внимание на глубину вложенности)');
                        });
                    });
                });
            });
        });
    });
});