require('dotenv').config();
const mysql = require('mysql2/promise');

async function run() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    console.log('=== Демонстрация ошибок ===');
    try {
        await pool.query('SELECT * FRM students');
    } catch (err) {
        console.log(`[${err.code}] Синтаксическая ошибка: ${err.message}`);
    }

    console.log('\n=== Потоковый запрос ===');
    console.log('Чтение 10000 записей...');
    const conn = await pool.getConnection();
    const stream = conn.connection.query('SELECT 1 AS num UNION SELECT 2 UNION SELECT 3').stream();
    
    let count = 0;
    stream.on('data', () => { count++; });
    stream.on('end', () => {
        console.log(`✓ Прочитано ${count} записей через .stream()`);
        conn.release();
        
        runTransaction(pool);
    });
}

async function runTransaction(pool) {
    console.log('\n=== Транзакция ===');
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        console.log('Начало транзакции');
        
        await conn.query('INSERT INTO students (name, group_name, course) VALUES (?, ?, ?)', ['Тест1', 'ББМО-01-23', 1]);
        console.log('✓ INSERT 1 выполнен');
        
        await conn.query('INSERT INTO students (name, group_name, course) VALUES (?, ?, ?)', ['Тест2', 'ББМО-01-23', 2]);
        console.log('✓ INSERT 2 выполнен');
        
        // Имитируем ошибку (ссылка на несуществующую таблицу)
        await conn.query('INSERT INTO non_existent_table VALUES (1)');
        
        await conn.commit();
        console.log('Транзакция зафиксирована');
    } catch (err) {
        await conn.rollback();
        console.log(`❖ Ошибка: ${err.message}`);
        console.log('Rollback выполнен');
    } finally {
        conn.release();
        await pool.end();
        console.log('Соединение возвращено в пул');
    }
}
run();