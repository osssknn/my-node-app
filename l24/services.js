const Joi = require('joi');
const bcrypt = require('bcryptjs');
const { getDB } = require('./db');
const jwt = require('jsonwebtoken');

// Схема валидации (Задание 2 и 3)
const userSchema = Joi.object({
    name: Joi.string().min(2).required(),
    email: Joi.string().email().required(),
    group_name: Joi.string().pattern(/^ББМО-\d{2}-\d{2}$/).required(),
    age: Joi.number().integer().min(16).max(100).required(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('user', 'admin').default('user')
});

// Схема для логина
const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
});

async function createUser(data) {
    // 1. Валидация
    const { error, value } = userSchema.validate(data);
    if (error) throw { status: 400, message: 'Validation failed', details: error.details };

    const db = getDB();
    
    // 2. Проверка на дубликат
    const existing = await db.collection('users').findOne({ email: value.email });
    if (existing) throw { status: 409, message: 'Email already exists' };

    // 3. Хэширование пароля
    const salt = await bcrypt.genSalt(10);
    value.password = await bcrypt.hash(value.password, salt);

    // 4. Сохранение
    const result = await db.collection('users').insertOne(value);
    return { _id: result.insertedId, ...value };
}

async function loginUser(data) {
    const { error, value } = loginSchema.validate(data);
    if (error) throw { status: 400, message: 'Validation failed' };

    const db = getDB();
    const user = await db.collection('users').findOne({ email: value.email });
    if (!user) throw { status: 401, message: 'Invalid credentials' };

    const isValid = await bcrypt.compare(value.password, user.password);
    if (!isValid) throw { status: 401, message: 'Invalid credentials' };

    // Генерация токена (Задание 4)
    const token = jwt.sign(
        { userId: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '15m' }
    );
    return { token, user: { _id: user._id, email: user.email, name: user.name } };
}

module.exports = { createUser, loginUser };