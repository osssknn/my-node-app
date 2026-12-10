const os = require('os');

console.log('=== Сетевые интерфейсы ===');
const nets = os.networkInterfaces();
let mainIp = 'не найден';
let mainInterfaceName = '';

// Проходим по всем интерфейсам
for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
        // Ищем IPv4, но пропускаем внутренние (localhost)
        if (net.family === 'IPv4') {
            const internalStr = net.internal ? 'да' : 'нет';
            
            // Маскируем MAC-адрес (оставляем первые 3 байта)
            let mac = net.mac;
            if (mac && mac !== '00:00:00:00:00:00') {
                const parts = mac.split(':');
                mac = `${parts[0]}:${parts[1]}:${parts[2]}:**:**:**`;
            }

            console.log(`\nИнтерфейс: ${name}`);
            console.log(`IPv4: ${net.address}`);
            console.log(`MAC: ${mac}`);
            console.log(`Внутренний: ${internalStr}`);

            // Если нашли внешний интерфейс и основной IP еще не задан
            if (!net.internal && mainIp === 'не найден') {
                mainIp = net.address;
                mainInterfaceName = name;
            }
        }
    }
}
console.log(`\nВсего интерфейсов: ${Object.keys(nets).length}`);
console.log(`Основной интерфейс: ${mainInterfaceName} (${mainIp})`);


console.log('\n=== Информация о пользователе ===');
const user = os.userInfo();
console.log(`Имя пользователя: ${user.username}`);
console.log(`UID: ${user.uid}`);
console.log(`Домашняя директория: ${user.homedir}`);
console.log(`Оболочка: ${user.shell || 'Недоступно в Windows'}`);
console.log(`Группа: ББМО-01-23`);

// Проверка на root (только для Unix)
const isRoot = user.uid === 0;
console.log(`Проверка root: ${isRoot ? 'ДА (ОПАСНО!)' : 'нет'}`);