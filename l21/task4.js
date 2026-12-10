const { Transform, Readable, Writable } = require('stream');

console.log('=== Демонстрация Transform-потока ===');
const upperCaseTransform = new Transform({
    transform(chunk, encoding, callback) {
        const str = chunk.toString().trim();
        console.log(`Вход: "${str}"`);
        const result = `[ВВМО-01-23] ${str.toUpperCase()}`;
        console.log(`Выход: "${result}"`);
        this.push(result + '\n');
        callback();
    }
});
upperCaseTransform.write('группа ббмо-01-23\n');
upperCaseTransform.write('студент иванов\n');

console.log('\n=== Демонстрация Object Mode ===');
const students = [
    { id: 1, name: "Иван", group: "ББМО-01-23" },
    { id: 2, name: "Мария", group: "ББМО-02-23" },
    { id: 3, name: "Петр", group: "ББМО-01-23" }
];

const objectReadable = Readable.from(students, { objectMode: true });

const filterTransform = new Transform({
    objectMode: true,
    transform(obj, encoding, callback) {
        if (obj.group === 'ББМО-01-23') {
            this.push(obj);
        }
        callback();
    }
});

const objectWritable = new Writable({
    objectMode: true,
    write(obj, encoding, callback) {
        console.log(`[OBJECT]`, obj);
        callback();
    }
});

objectReadable.pipe(filterTransform).pipe(objectWritable);

// Асинхронный итератор
setTimeout(async () => {
    console.log('\n=== Демонстрация async iterator ===');
    const asyncReadable = Readable.from(['Данные 1', 'Данные 2', 'Данные 3']);
    let i = 1;
    for await (const chunk of asyncReadable) {
        console.log(`[ASYNC] Получен чанк ${i}: "${chunk}"`);
        i++;
    }
    console.log('[ASYNC] Поток завершён');
}, 500);