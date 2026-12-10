require('dotenv').config();
const mysql = require('mysql2/promise');

class StudentDAO {
    constructor(pool) {
        this.pool = pool;
    }

    validate(data) {
        if (!data.name || data.name.length < 2) throw new Error('name слишком короткое');
        if (!data.group_name.match(/^ББМО-\d{2}-\d{2}$/)) throw new Error('group_name не соответствует формату');
        if (data.course < 1 || data.course > 4) throw new Error('course должен быть от 1 до 4');
    }

    async create(data) {
        this.validate(data);
        const [res] = await this.pool.query(
            'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
            [data.name, data.group_name, data.course, data.grade || null]
        );
        return { id: res.insertId, ...data };
    }

    async findAll(options = {}) {
        const limit = options.limit || 10;
        const offset = options.offset || 0;
        const [rows] = await this.pool.query('SELECT * FROM students LIMIT ? OFFSET ?', [limit, offset]);
        const [count] = await this.pool.query('SELECT COUNT(*) as total FROM students');
        return { data: rows, total: count[0].total, limit, offset };
    }

    async getStats() {
        const [stats] = await this.pool.query(`
            SELECT COUNT(*) as total, AVG(grade) as avgGrade, MIN(grade) as minGrade, MAX(grade) as maxGrade FROM students
        `);
        return stats[0];
    }
}

async function run() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    const dao = new StudentDAO(pool);
    console.log('=== StudentDAO ===');

    try {
        const created = await dao.create({ name: 'Алексей', group_name: 'ББМО-01-23', course: 2, grade: 4.5 });
        console.log('✔ Создан:', created);
    } catch (err) {
        console.log('❖ Ошибка:', err.message);
    }

    try {
        await dao.create({ name: 'А', group_name: 'ББМО-01-23', course: 2 });
    } catch (err) {
        console.log('❖ Ошибка:', err.message);
    }

    const list = await dao.findAll({ limit: 5, offset: 0 });
    console.log(`findAll({ limit: 5 }): Всего ${list.total}`);
    list.data.forEach(s => console.log(`id=${s.id}, name=${s.name}`));

    const stats = await dao.getStats();
    console.log('\nСтатистика:', stats);

    await pool.end();
}
run();