const os = require('os');

// --- Процессор ---
const cpus = os.cpus();
const coresCount = cpus.length;
const model = cpus[0].model;

// Считаем среднюю частоту
const totalSpeed = cpus.reduce((sum, cpu) => sum + cpu.speed, 0);
const avgSpeed = Math.round(totalSpeed / coresCount);

console.log('=== Информация о процессоре ===');
console.log(`Количество логических ядер: ${coresCount}`);
console.log(`Модель процессора: ${model.trim()}`);
console.log(`Средняя частота: ${avgSpeed} МГц`);

// --- Память ---
const totalMem = os.totalmem();
const freeMem = os.freemem();
const usedMem = totalMem - freeMem;

// Перевод в гигабайты
const toGB = (bytes) => (bytes / (1024 ** 3)).toFixed(2);
const percentUsed = ((usedMem / totalMem) * 100).toFixed(1);

console.log('\n=== Информация о памяти ===');
console.log(`Общий объём: ${toGB(totalMem)} ГБ`);
console.log(`Свободно: ${toGB(freeMem)} ГБ`);
console.log(`Использовано: ${toGB(usedMem)} ГБ (${percentUsed}%)`);
console.log(`Группа: ББМО-01-23`);

// Предупреждение, если свободно меньше 20%
if (freeMem / totalMem < 0.2) {
    console.log('⚠ ВНИМАНИЕ: Свободной памяти меньше 20%!');
} else {
    console.log('Память в норме');
}

// --- Средняя загрузка ---
console.log('\n=== Средняя загрузка системы ===');
if (os.platform() === 'win32') {
    console.log('Загрузка (load average) недоступна в Windows (всегда 0, 0, 0)');
    console.log(os.loadavg());
} else {
    console.log(`За 1 мин: ${os.loadavg()[0].toFixed(2)}`);
    console.log(`За 5 мин: ${os.loadavg()[1].toFixed(2)}`);
    console.log(`За 15 мин: ${os.loadavg()[2].toFixed(2)}`);
}