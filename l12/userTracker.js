const EventEmitter = require('events');

class UserTracker extends EventEmitter {
    trackAction(userId, action, metadata) {
        const eventObj = {
            userId: userId,
            action: action,
            timestamp: new Date().toISOString(),
            metadata: metadata,
            id: Math.random().toString(36).substr(2, 9)
        };
        this.emit('user:action', eventObj);
    }
}

// Создаем экземпляр и подписываемся на событие
const tracker = new UserTracker();
tracker.on('user:action', (data) => {
    console.log(`👤 Пользователь ${data.userId} совершил действие "${data.action}"`);
    console.log(`Время: ${data.timestamp}`);
    console.log(`ID события: ${data.id}`);
    console.log(`Доп. данные:`, data.metadata);
    console.log('---');
});

// Тестовые вызовы
tracker.trackAction('user_1', 'login', { ip: '192.168.1.1' });
tracker.trackAction('user_2', 'purchase', { item: 'book', price: 500 });
tracker.trackAction('user_1', 'logout', { reason: 'timeout' });

module.exports = tracker;