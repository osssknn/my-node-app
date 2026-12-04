// ==========================================================
// Задание 1. Создание и чтение student_N.txt
// ==========================================================
const fs = require('fs').promises;
const path = require('path');

const VARIANT = 15;
const FILE_NAME = `student_${VARIANT}.txt`;
const FILE_PATH = path.join(__dirname, FILE_NAME);

async function main() {
    try {
        // Формируем дату "ГГГГ-ММ-ДД ЧЧ:ММ:СС"
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const dateStr =
            `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ` +
            `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

        const favorites = [
            '1. "Война и мир" - Л. Толстой',
            '2. "Преступление и наказание" - Ф. Достоевский',
            '3. "Мастер и Маргарита" - М. Булгаков',
            '4. "1984" - Дж. Оруэлл',
            '5. "Гарри Поттер" - Дж. Роулинг',
        ];

        const lines = [
            'Студент: Осокин Никита',
            'Группа: 478',
            `Вариант: ${VARIANT}`,
            `Дата: ${dateStr}`,
            'Любимые книги:',
            ...favorites,
        ];

        // 1. Записать файл
        await fs.writeFile(FILE_PATH, lines.join('\n') + '\n', 'utf8');
        console.log(`Создан файл: ${FILE_NAME}`);

        // 2. Добавить строку с количеством записей
        const content = await fs.readFile(FILE_PATH, 'utf8');
        const lineCount = content.split('\n').filter(l => l !== '').length;
        await fs.appendFile(FILE_PATH, `Количество записей: ${lineCount}\n`, 'utf8');

        // 3. Прочитать и напечатать
        const finalContent = await fs.readFile(FILE_PATH, 'utf8');
        console.log('Содержимое файла:');
        console.log(finalContent);
    } catch (err) {
        console.error('Ошибка:', err.message);
        process.exit(1);
    }
}

main();