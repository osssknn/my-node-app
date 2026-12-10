require('dotenv').config();
const mysql = require('mysql2/promise');

async function run() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        console.log('=== Создание таблицы ===');
        await pool.query(`
            CREATE TABLE IF NOT EXISTS students (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                group_name VARCHAR(20) NOT NULL,
                course INT NOT NULL,
                grade DECIMAL(3,2),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);
        console.log('✓ Таблица students создана');

        console.log('\n=== INSERT ===');
        const [res1] = await pool.query(
            'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
            ['Иван', 'ББМО-01-23', 1, 4.5]
        );
        console.log(`✓ Вставлен студент: id=${res1.insertId}, affectedRows=${res1.affectedRows}`);

        const [res2] = await pool.query(
            'INSERT INTO students (name, group_name, course, grade) VALUES ?',
            [[
                ['Мария', 'ББМО-01-23', 2, 3.8],
                ['Петр', 'ББМО-01-23', 1, 4.2]
            ]]
        );
        console.log(`✓ Вставлено ${res2.affectedRows} студента`);

        console.log('\n=== SELECT ===');
        const [students] = await pool.query('SELECT * FROM students');
        students.forEach(s => console.log(`id=${s.id}, name=${s.name}, group=${s.group_name}, grade=${s.grade}`));

        console.log('\n=== UPDATE ===');
        const [upd1] = await pool.query('UPDATE students SET grade = ? WHERE id = ?', [4.8, res1.insertId]);
        console.log(`✔ Обновлён: affectedRows=${upd1.affectedRows}, changedRows=${upd1.changedRows}`);
        
        const [upd2] = await pool.query('UPDATE students SET grade = ? WHERE id = ?', [4.8, res1.insertId]);
        console.log(`✔ Повторное обновление: affectedRows=${upd2.affectedRows}, changedRows=${upd2.changedRows}`);

        console.log('\n=== Защита от SQL-инъекции ===');
        const maliciousName = "'; DROP TABLE students; --";
        await pool.query('INSERT INTO students (name, group_name, course) VALUES (?, ?, ?)', [maliciousName, 'ББМО-01-23', 1]);
        console.log('✔ Параметризованный запрос безопасен (таблица цела)');

        console.log('\n=== DELETE ===');
        const [del] = await pool.query('DELETE FROM students WHERE id = ?', [res1.insertId]);
        console.log(`✔ Удалён студент id=${res1.insertId}: affectedRows=${del.affectedRows}`);

    } catch (err) {
        console.error('Ошибка:', err.message);
    } finally {
        await pool.end();
    }
}
run();