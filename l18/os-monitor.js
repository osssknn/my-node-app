const os = require('os');
const fs = require('fs');

const GROUP = 'ББМО-01-23';
let warningCount = 0;

console.log(`Мониторинг (группа ${GROUP}). Ctrl+C для выхода.`);

function logWarning(message) {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    
    const logLine = `[${dateStr}] [${GROUP}] Предупреждение: ${message}\n`;
    fs.appendFileSync('monitor.log', logLine);
    warningCount++;
}

function getCpuUsage() {
    const cpus = os.cpus();
    let idle = 0;
    let total = 0;
    
    for (const cpu of cpus) {
        for (const type in cpu.times) {
            total += cpu.times[type];
        }
        idle += cpu.times.idle;
    }
    return { idle, total };
}

let startMeasure = getCpuUsage();

const interval = setInterval(() => {
    const endMeasure = getCpuUsage();
    const idleDiff = endMeasure.idle - startMeasure.idle;
    const totalDiff = endMeasure.total - startMeasure.total;
    const cpuLoad = 100 - (100 * idleDiff / totalDiff);
    
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memPercent = ((totalMem - freeMem) / totalMem * 100).toFixed(1);
    const freeGB = (freeMem / (1024 ** 3)).toFixed(2);
    
    const output = `CPU: ${cpuLoad.toFixed(1)}% | RAM: ${memPercent}% (${freeGB} ГБ свободно)`;
    process.stdout.write(`\r${output}`);

    // Проверка CPU (если больше 5% - пишем в лог)
    if (cpuLoad > 5) {
        logWarning(`Загрузка CPU: ${cpuLoad.toFixed(1)}%`);
    }
    
    // Проверка RAM (если свободно меньше 20% - пишем в лог)
    if (freeMem / totalMem < 0.2) {
        logWarning(`Мало свободной RAM (меньше 20%): ${freeGB} ГБ`);
    }

    startMeasure = endMeasure;
}, 2000);

process.on('SIGINT', () => {
    clearInterval(interval);
    console.log(`\nМониторинг остановлен. Предупреждений: ${warningCount}`);
    process.exit(0);
});