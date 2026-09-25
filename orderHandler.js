const EventEmitter = require('events');

class OrderHandler extends EventEmitter {
    processOrder(orderId) {
        this.emit('order:start', orderId);

        setTimeout(() => {
            this.emit('order:processing', orderId, 'Идет обработка...');

            setTimeout(() => {
                const sum = Math.floor(Math.random() * 900) + 100; // от 100 до 1000
                this.emit('order:complete', orderId, sum);
            }, 2000);
        }, 2000);
    }
}

// Функция для вычисления Пи (без Math.PI)
function calculatePi() {
    let pi = 0;
    for (let i = 0; i < 1000000; i++) {
        pi += Math.pow(-1, i) / (2 * i + 1);
    }
    return (pi * 4).toFixed(7); // 7 знаков после запятой
}

// Подписываемся на событие завершения заказа
const orderHandler = new OrderHandler();
orderHandler.on('order:complete', (orderId, sum) => {
    const piValue = calculatePi();
    console.log(`Заказ #${orderId} завершён на сумму ${sum} руб. PI = ${piValue}`);
});

module.exports = orderHandler;