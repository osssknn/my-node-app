// Задание 4: Демонстрация порядка выполнения
// Ожидаемый вывод: 5, 3, 4, 1, 2

setTimeout(() => {
    console.log("1. setTimeout");
}, 0);

setImmediate(() => {
    console.log("2. setImmediate");
});

process.nextTick(() => {
    console.log("3. process.nextTick");
});

Promise.resolve().then(() => {
    console.log("4. Promise.then");
});

console.log("5. Синхронный код");

/*
Объяснение порядка вывода:
1. Синхронный код (5) выполняется первым, так как он находится в основном потоке.
2. process.nextTick (3) и Promise.then (4) относятся к микро-задачам (Microtasks). 
   Они выполняются сразу после завершения текущей операции, перед переходом к следующей фазе Event Loop.
   process.nextTick имеет приоритет над Promise.
3. setTimeout (1) и setImmediate (2) относятся к макро-задачам (Macrotasks).
   setTimeout попадает в фазу Timers, а setImmediate — в фазу Check.
   В данном случае setTimeout срабатывает раньше setImmediate, так как фаза Timers идет первой.
*/