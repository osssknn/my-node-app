// ==========================================================
// Задание 2. Структура каталогов, перемещение, переименование
// ==========================================================
const fs = require('fs').promises;
const path = require('path');

const VARIANT = 15;
const ROOT = path.join(__dirname, `project_${VARIANT}`);
const IS_EVEN = VARIANT % 2 === 0;

async function main() {
    try {
        await fs.rm(ROOT, { recursive: true, force: true });

        const dirs = [
            ROOT,
            path.join(ROOT, 'src'),
            path.join(ROOT, 'src', 'modules'),
            path.join(ROOT, 'src', 'components'),
            path.join(ROOT, 'src', 'utils'),
            path.join(ROOT, 'data'),
            path.join(ROOT, 'data', 'input'),
            path.join(ROOT, 'data', 'output'),
            path.join(ROOT, 'temp'),
        ];
        for (const d of dirs) {
            await fs.mkdir(d, { recursive: true });
        }

        const descriptions = {
            'src': 'Исходный код проекта',
            'src/modules': 'Переиспользуемые модули',
            'src/components': 'UI-компоненты',
            'src/utils': 'Утилиты и вспомогательные функции',
            'data': 'Данные проекта',
            'data/input': 'Входные данные',
            'data/output': 'Выходные данные',
            'temp': 'Временные файлы',
        };
        for (const d of dirs) {
            if (d === ROOT) continue;
            const rel = path.relative(ROOT, d).split(path.sep).join('/');
            const info = `Папка: ${rel}\nНазначение: ${descriptions[rel] || '-'}\n`;
            await fs.writeFile(path.join(d, 'info.txt'), info, 'utf8');
        }

        if (!IS_EVEN) {
            for (let i = 1; i <= 3; i++) {
                await fs.mkdir(path.join(ROOT, 'src', 'components', String(i)),
                    { recursive: true });
            }
        } else {
            const dateStr = new Date().toISOString().slice(0, 10);
            for (const d of dirs) {
                if (d === ROOT) continue;
                await fs.writeFile(path.join(d, 'README.md'),
                    `Дата: ${dateStr}\n`, 'utf8');
            }
        }

        console.log('Дерево до изменений:');
        await printTree(ROOT, '');

        const oldTemp = path.join(ROOT, 'temp');
        const newTemp = path.join(ROOT, 'data', 'temp');
        await fs.rename(oldTemp, newTemp);
        console.log('\nПапка temp перемещена в data/temp');

        const oldOut = path.join(ROOT, 'data', 'output');
        const newRes = path.join(ROOT, 'data', 'results');
        await fs.rename(oldOut, newRes);
        console.log('data/output → data/results');

        await fs.rm(newTemp, { recursive: true, force: true });
        console.log('data/temp удалена');

        console.log('\nДерево после изменений:');
        await printTree(ROOT, '');
    } catch (err) {
        console.error('Ошибка:', err.message);
        process.exit(1);
    }
}

async function printTree(dir, prefix) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => {
        if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
        return a.name.localeCompare(b.name);
    });
    for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
            console.log(`${prefix}├── ${e.name}/`);
            await printTree(full, prefix + '│   ');
        } else {
            console.log(`${prefix}├── ${e.name}`);
        }
    }
}

main();