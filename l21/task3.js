const fs = require('fs');
const { pipeline, Transform } = require('stream');

console.log('=== Демонстрация pipe() ===');
const readStream = fs.createReadStream('input.txt');
const writeStream = fs.createWriteStream('output-pipe.txt');

readStream.pipe(writeStream);
writeStream.on('finish', () => {
    console.log('✔ Копирование завершено. Размер:', fs.statSync('output-pipe.txt').size, 'байт');
});

console.log('\n=== Демонстрация pipe() с ошибкой ===');
const readMissing = fs.createReadStream('missing.txt');
const writePipe = fs.createWriteStream('output-error-pipe.txt');

readMissing.on('error', (err) => {
    console.log(`❖ Ошибка: ${err.code}`);
    console.log('△ Внимание: pipe() не закрыл целевой поток (возможна утечка)!');
});
readMissing.pipe(writePipe);

setTimeout(() => {
    console.log('\n=== Демонстрация pipeline() с ошибкой ===');
    const readMissing2 = fs.createReadStream('missing.txt');
    const writePipeline = fs.createWriteStream('output-error-pipeline.txt');

    pipeline(
        readMissing2,
        writePipeline,
        (err) => {
            if (err) {
                console.log(`❖ Ошибка: ${err.code}`);
                console.log('✔ Все потоки автоматически закрыты. Утечек нет.');
            }
        }
    );
}, 1000);

setTimeout(() => {
    console.log('\n=== Цепочка потоков (pipe) ===');
    const upperCaseTransform = new Transform({
        transform(chunk, encoding, callback) {
            this.push(chunk.toString().toUpperCase());
            callback();
        }
    });

    pipeline(
        fs.createReadStream('input.txt'),
        upperCaseTransform,
        fs.createWriteStream('output-chain.txt'),
        (err) => {
            if (!err) console.log('✔ Обработка (в верхний регистр) завершена!');
        }
    );
}, 2000);