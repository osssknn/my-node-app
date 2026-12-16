const { Readable, Transform, Writable, pipeline } = require('stream');
const fs = require('fs');

console.log('=== Конвейер обработки данных (группа ББМО-01-23) ===');
console.log('Источник: 10000 студентов');
console.log('Фильтр: оценка > 3\n');

const TOTAL_STUDENTS = 10000;
let processed = 0;
let filteredOut = 0;
const startTime = Date.now();

// 1. Генератор данных (Readable)
class StudentGenerator extends Readable {
    constructor() {
        super({ objectMode: true });
        this.count = 0;
    }
    _read() {
        if (this.count >= TOTAL_STUDENTS) {
            this.push(null);
            return;
        }
        const student = {
            id: this.count + 1,
            name: `Студент_${this.count + 1}`,
            group: 'ББМО-01-23',
            course: (this.count % 4) + 1,
            grade: Math.floor(Math.random() * 5) + 1 // Оценки от 1 до 5
        };
        this.count++;
        this.push(student);
    }
}

// 2. Валидация (Transform)
const validateTransform = new Transform({
    objectMode: true,
    transform(student, encoding, callback) {
        if (!student.name || student.grade < 1) {
            filteredOut++;
            return callback(); // Пропускаем
        }
        callback(null, student);
    }
});

// 3. Обогащение (Transform)
const enrichTransform = new Transform({
    objectMode: true,
    transform(student, encoding, callback) {
        student.averageGrade = (student.grade + 4.5) / 2; // Имитация
        callback(null, student);
    }
});

// 4. Фильтрация и Форматирование в CSV (Transform)
const formatTransform = new Transform({
    objectMode: true,
    transform(student, encoding, callback) {
        if (student.grade <= 3) {
            filteredOut++;
            return callback(); // Фильтр оценка > 3
        }
        
        processed++;
        
        // Прогресс-бар каждые 2000 записей
        if (processed % 2000 === 0) {
            const percent = Math.round((processed / TOTAL_STUDENTS) * 100);
            const speed = Math.round(processed / ((Date.now() - startTime) / 1000));
            process.stdout.write(`[PROGRESS] ${percent}% | ${processed}/${TOTAL_STUDENTS} | ${speed} записей/сек\n`);
        }

        const csvLine = `${student.id},${student.name},${student.group},${student.course},${student.grade},${student.averageGrade.toFixed(1)}\n`;
        callback(null, csvLine);
    }
});

// 5. Запись в файл (Writable)
const writeStream = fs.createWriteStream('students.csv');
writeStream.write('id,name,group,course,grade,averageGrade\n'); // Заголовок CSV

// Запуск конвейера
pipeline(
    new StudentGenerator(),
    validateTransform,
    enrichTransform,
    formatTransform,
    writeStream,
    (err) => {
        if (err) {
            console.error('Ошибка конвейера:', err);
            return;
        }
        const time = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log('\n=== Результаты ===');
        console.log(`Всего сгенерировано: ${TOTAL_STUDENTS}`);
        console.log(`Прошло фильтр (записано в CSV): ${processed}`);
        console.log(`Отфильтровано (оценка <= 3 или ошибки): ${filteredOut}`);
        console.log(`Время выполнения: ${time} сек`);
        
        const stats = fs.statSync('students.csv');
        console.log(`Файл: students.csv (${(stats.size / 1024 / 1024).toFixed(2)} МБ)`);
    }
);