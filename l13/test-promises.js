const FileManagerPromises = require('./fileOperationsPromises');
const fileManager = new FileManagerPromises('./test-data-promises');

async function testFileOperations() {
    console.log('=== ТЕСТИРОВАНИЕ ПРОМИСОВ ===\n');
    try {
        console.log('1. Создание файла...');
        const filePath = await fileManager.createFile('test1.txt', 'Привет из промисов!');
        console.log(`   Файл создан: ${filePath}`);

        console.log('\n2. Чтение файла...');
        const content = await fileManager.readFile('test1.txt');
        console.log(`   Содержимое: "${content}"`);

        console.log('\n3. Получение статистики...');
        const stats = await fileManager.getFileStats('test1.txt');
        console.log(`   Статистика: Размер: ${stats.size} байт, Создан: ${stats.created}`);

        console.log('\n4. Создание нескольких файлов параллельно...');
        const files = [
            { filename: 'test2.txt', content: 'Второй файл' },
            { filename: 'test3.txt', content: 'Третий файл' },
            { filename: 'test4.txt', content: 'Четвёртый файл' }
        ];
        const paths = await fileManager.createMultipleFiles(files);
        console.log(`   Создано файлов: ${paths.length}`);

        console.log('\n5. Список файлов...');
        const fileList = await fileManager.listFiles();
        console.log(`   Найдено файлов: ${fileList.length}`, fileList);

        console.log('\n6. Чтение нескольких файлов параллельно...');
        const contents = await fileManager.readMultipleFiles(fileList);
        Object.entries(contents).forEach(([filename, text]) => {
            console.log(`   - ${filename}: "${text}"`);
        });

        console.log('\n7. Очистка...');
        for (const file of fileList) {
            await fileManager.deleteFile(file);
            console.log(`   ${file} удалён`);
        }
        console.log('\nВсе операции завершены! (Код стал намного чище и читаемее)');
        
    } catch (error) {
        console.error('\nОшибка:', error.message);
    }
}

testFileOperations();