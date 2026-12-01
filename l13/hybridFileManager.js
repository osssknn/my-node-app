const fs = require('fs');
const path = require('path');
const util = require('util');

class HybridFileManager {
    constructor(baseDir = './data-hybrid') {
        this.baseDir = baseDir;
        if (!fs.existsSync(this.baseDir)) {
            fs.mkdirSync(this.baseDir, { recursive: true });
        }
    }

    // Гибридный метод: если передан callback — работает как колбэк, иначе возвращает Promise
    createFile(filename, content, callback) {
        const filePath = path.join(this.baseDir, filename);
        
        if (callback) {
            // Стиль колбэков
            fs.writeFile(filePath, content, 'utf8', (err) => {
                if (err) return callback(err);
                callback(null, filePath);
            });
        } else {
            // Стиль промисов
            return util.promisify(fs.writeFile)(filePath, content, 'utf8')
                .then(() => filePath);
        }
    }

    readFile(filename, callback) {
        const filePath = path.join(this.baseDir, filename);
        
        if (callback) {
            fs.readFile(filePath, 'utf8', (err, data) => {
                if (err) return callback(err);
                callback(null, data);
            });
        } else {
            return util.promisify(fs.readFile)(filePath, 'utf8');
        }
    }

    // Добавь сюда остальные методы (deleteFile, listFiles и т.д.) по аналогии, если требуется по заданию
}

module.exports = HybridFileManager;