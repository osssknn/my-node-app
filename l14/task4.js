// ==========================================================
// Задание 4. Потоковая обработка data_15.txt (100 000 строк)
// Вариант 15 (11-15) => доп. файл строк с числом > 500
// ==========================================================
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const readline = require('readline');

const VARIANT = 15;
const DATA_FILE     = path.join(__dirname, `data_${VARIANT}.txt`);
const RESULT_FILE   = path.join(__dirname, `processed_${VARIANT}.txt`);
const FILTERED_FILE = path.join(__dirname, `filtered_${VARIANT}.txt`);
const TOTAL_LINES   = 100_000;

async function generateIfMissing() {
    try {
        await fsp.access(DATA_FILE);
        console.log(`${path.basename(DATA_FILE)} уже существует, генерация пропущена`);
        return;
    } catch { /* файла нет */ }

    console.log(`Генерация ${path.basename(DATA_FILE)} (${TOTAL_LINES} строк)...`);

    const stream = fs.createWriteStream(DATA_FILE, { encoding: 'utf8' });
    for (let i = 1; i <= TOTAL_LINES; i++) {
        const num = Math.floor(Math.random() * 1000) + 1;
        const line = `${i}, ${num}, Вариант ${VARIANT}\n`;
        if (!stream.write(line)) {
            await new Promise(r => stream.once('drain', r));
        }
    }
    await new Promise((resolve, reject) => {
        stream.end();
        stream.on('finish', resolve);
        stream.on('error', reject);
    });
    console.log('Генерация завершена');
}

async function processFile() {
    const stat = await fsp.stat(DATA_FILE);
    console.log(`Обработка файла: ${path.basename(DATA_FILE)}`);
    console.log(`Размер файла: ${(stat.size / 1024 / 1024).toFixed(2)} МБ`);

    const started = Date.now();

    const input = fs.createReadStream(DATA_FILE, {
        encoding: 'utf8',
        highWaterMark: 64 * 1024,
    });

    const rl = readline.createInterface({ input, crlfDelay: Infinity });

    let count = 0, sum = 0, max = -Infinity, min = Infinity;
    let nextProgress = 10;

    const filteredOut = fs.createWriteStream(FILTERED_FILE, { encoding: 'utf8' });

    for await (const line of rl) {
        const parts = line.split(',');
        const num = parseInt(parts[1]?.trim(), 10);
        if (Number.isNaN(num)) continue;

        count++;
        sum += num;
        if (num > max) max = num;
        if (num < min) min = num;

        if (num > 500) {
            if (!filteredOut.write(line + '\n')) {
                await new Promise(r => filteredOut.once('drain', r));
            }
        }

        const percent = Math.floor(count / TOTAL_LINES * 100);
        if (percent >= nextProgress) {
            console.log(`Прогресс: ${nextProgress}% (${count} строк обработано)`);
            nextProgress += 10;
        }
    }

    await new Promise(r => filteredOut.end(r));

    const elapsed = ((Date.now() - started) / 1000).toFixed(2);
    const avg = sum / count;

    const linesOut = [
        '=== Результаты обработки ===',
        `Файл: ${path.basename(DATA_FILE)}`,
        `Всего строк: ${count}`,
        `Сумма чисел: ${sum}`,
        `Среднее значение: ${avg.toFixed(2)}`,
        `Максимальное число: ${max}`,
        `Минимальное число: ${min}`,
        `Строк с числом > 500: сохранены в ${path.basename(FILTERED_FILE)}`,
        `Время выполнения: ${elapsed} сек`,
    ];
    await fsp.writeFile(RESULT_FILE, linesOut.join('\n') + '\n', 'utf8');

    console.log('\nОбработка завершена!');
    console.log('Результаты:');
    console.log(`- Всего строк: ${count}`);
    console.log(`- Сумма чисел: ${sum}`);
    console.log(`- Среднее значение: ${avg.toFixed(2)}`);
    console.log(`- Максимальное число: ${max}`);
    console.log(`- Минимальное число: ${min}`);
    console.log(`Результаты сохранены в: ${path.basename(RESULT_FILE)}`);
    console.log(`Строки с числом > 500: ${path.basename(FILTERED_FILE)}`);
    console.log(`Время выполнения: ${elapsed} сек`);
}

async function main() {
    try {
        await generateIfMissing();
        await processFile();
    } catch (err) {
        console.error('Ошибка:', err.message);
        process.exit(1);
    }
}

main();