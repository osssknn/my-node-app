// ==========================================================
// Задание 5. Резервное копирование source_15 → backup_15
// Вариант 15 (11-15) => инкрементальное копирование
// ==========================================================
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { pipeline } = require('stream/promises');

const VARIANT = 15;
const SOURCE = path.join(__dirname, `source_${VARIANT}`);
const BACKUP = path.join(__dirname, `backup_${VARIANT}`);
const SYNC_REPORT = path.join(__dirname, `sync_report_${VARIANT}.txt`);

const TEXT_EXT = ['.txt', '.js', '.json'];
const IMG_EXT  = ['.jpg', '.png', '.gif'];

async function createSourceIfMissing() {
    try {
        await fsp.access(SOURCE);
        console.log(`source_${VARIANT} уже существует, создание пропущено`);
        return;
    } catch { /* создаём */ }

    console.log(`Создание source_${VARIANT}...`);
    await fsp.mkdir(SOURCE, { recursive: true });

    const manifest = { created: new Date().toISOString(), files: [] };
    const exts = ['.txt', '.js', '.json', '.jpg', '.png', '.gif', '.md', '.html'];

    // 20 файлов в корне
    for (let i = 1; i <= 20; i++) {
        const ext = exts[(i - 1) % exts.length];
        const name = `file_${i}${ext}`;
        const size = 100 + Math.floor(Math.random() * 2000);
        await fsp.writeFile(path.join(SOURCE, name), 'x'.repeat(size), 'utf8');
        manifest.files.push({ name, size, ext });
    }

    // 3 подпапки с файлами
    for (let d = 1; d <= 3; d++) {
        const sub = path.join(SOURCE, `sub_${d}`);
        await fsp.mkdir(sub, { recursive: true });
        for (let i = 1; i <= 3; i++) {
            const name = `subfile_${d}_${i}.txt`;
            await fsp.writeFile(path.join(sub, name), 'y'.repeat(200), 'utf8');
            manifest.files.push({ name: `sub_${d}/${name}`, size: 200, ext: '.txt' });
        }
    }

    // Большой файл 1.5 МБ — через поток
    const bigPath = path.join(SOURCE, 'big.txt');
    const bigStream = fs.createWriteStream(bigPath);
    const chunk = Buffer.alloc(64 * 1024, 'z');
    const BIG_SIZE = Math.round(1.5 * 1024 * 1024);
    let written = 0;
    while (written < BIG_SIZE) {
        const toWrite = Math.min(chunk.length, BIG_SIZE - written);
        if (!bigStream.write(chunk.subarray(0, toWrite))) {
            await new Promise(r => bigStream.once('drain', r));
        }
        written += toWrite;
    }
    await new Promise(r => bigStream.end(r));
    manifest.files.push({ name: 'big.txt', size: BIG_SIZE, ext: '.txt' });

    await fsp.writeFile(path.join(SOURCE, 'manifest.json'),
        JSON.stringify(manifest, null, 2), 'utf8');

    console.log(`Создано файлов: ${manifest.files.length + 1} (включая manifest.json)`);
}

async function listFiles(dir) {
    const result = [];
    async function walk(d) {
        const entries = await fsp.readdir(d, { withFileTypes: true });
        for (const e of entries) {
            const full = path.join(d, e.name);
            if (e.isDirectory()) {
                await walk(full);
            } else {
                const st = await fsp.stat(full);
                result.push({
                    rel: path.relative(dir, full),
                    full,
                    size: st.size,
                    mtime: st.mtimeMs,
                });
            }
        }
    }
    await walk(dir);
    return result;
}

async function copyStream(src, dst) {
    await pipeline(
        fs.createReadStream(src, { highWaterMark: 64 * 1024 }),
        fs.createWriteStream(dst),
    );
}
async function copyInChunks(src, dst) {
    const input = fs.createReadStream(src, { highWaterMark: 512 * 1024 });
    const out = fs.createWriteStream(dst);
    for await (const c of input) {
        if (!out.write(c)) await new Promise(r => out.once('drain', r));
    }
    await new Promise(r => out.end(r));
}
async function copyNormal(src, dst) {
    await fsp.copyFile(src, dst);
}

async function doCopy() {
    await fsp.mkdir(BACKUP, { recursive: true });
    const srcFiles = await listFiles(SOURCE);
    const stats = { added: [], modified: [], same: [], total: srcFiles.length };
    let streamCount = 0, normalCount = 0, chunkCount = 0;
    let i = 0;

    for (const f of srcFiles) {
        i++;
        const dst = path.join(BACKUP, f.rel);
        await fsp.mkdir(path.dirname(dst), { recursive: true });

        const srcStat = await fsp.stat(f.full);

        let status = 'added';
        try {
            const dstStat = await fsp.stat(dst);
            if (dstStat.size === srcStat.size &&
                Math.abs(dstStat.mtimeMs - srcStat.mtimeMs) < 2000) {
                status = 'same';
            } else {
                status = 'modified';
            }
        } catch { /* added */ }

        if (status === 'same') {
            stats.same.push(f.rel);
            continue;
        }

        const ext = path.extname(f.rel).toLowerCase();
        if (srcStat.size > 1024 * 1024) {
            await copyInChunks(f.full, dst);
            chunkCount++;
        } else if (TEXT_EXT.includes(ext)) {
            await copyStream(f.full, dst);
            streamCount++;
        } else {
            await copyNormal(f.full, dst);
            normalCount++;
        }

        await fsp.utimes(dst, srcStat.atime, srcStat.mtime);
        stats[status].push(f.rel);
    }

    console.log(`Прогресс копирования: ${i}/${stats.total} файлов`);
    return { stats, streamCount, normalCount, chunkCount };
}

async function compareDirs() {
    const srcFiles = await listFiles(SOURCE);
    const bakFiles = await listFiles(BACKUP);
    const srcMap = new Map(srcFiles.map(f => [f.rel, f]));
    const bakMap = new Map(bakFiles.map(f => [f.rel, f]));

    const deleted = [];
    for (const rel of bakMap.keys()) {
        if (!srcMap.has(rel)) deleted.push(rel);
    }
    return { deleted };
}

async function main() {
    try {
        await createSourceIfMissing();

        console.log(`\nИсходная директория: ${path.basename(SOURCE)}`);
        console.log(`Директория назначения: ${path.basename(BACKUP)}`);

        const t0 = Date.now();
        const { stats, streamCount, normalCount, chunkCount } = await doCopy();
        const elapsed = ((Date.now() - t0) / 1000).toFixed(2);

        const allCopied = stats.added.length + stats.modified.length;
        const totalSize = (await listFiles(BACKUP)).reduce((s, f) => s + f.size, 0);

        const statsLines = [
            'Копирование завершено!',
            'Статистика:',
            `- Обнаружено файлов: ${stats.total}`,
            `- Скопировано файлов: ${allCopied} (добавлено ${stats.added.length}, изменено ${stats.modified.length})`,
            `- Пропущено (не изменялись): ${stats.same.length}`,
            `- Потоковое копирование: ${streamCount}`,
            `- Обычное копирование: ${normalCount}`,
            `- Копирование чанками (>1 МБ): ${chunkCount}`,
            `- Общий размер: ${(totalSize / 1024 / 1024).toFixed(2)} МБ`,
            `- Время выполнения: ${elapsed} сек`,
        ];
        statsLines.forEach(l => console.log(l));

        const { deleted } = await compareDirs();
        const cmpLines = [
            '',
            'Сравнение директорий:',
            `- Совпадают: ${stats.same.length}`,
            `- Изменены: ${stats.modified.length}`,
            `- Добавлены: ${stats.added.length}`,
            `- Удалены: ${deleted.length}`,
        ];
        cmpLines.forEach(l => console.log(l));

        const report = [
            '=== Отчёт синхронизации ===',
            `Дата: ${new Date().toISOString()}`,
            `Исходная: ${SOURCE}`,
            `Назначение: ${BACKUP}`,
            '',
            ...statsLines,
            ...cmpLines,
            '',
            'Добавленные файлы:',
            ...(stats.added.length ? stats.added.map(f => `  + ${f}`) : ['  (нет)']),
            'Изменённые файлы:',
            ...(stats.modified.length ? stats.modified.map(f => `  ~ ${f}`) : ['  (нет)']),
            'Удалённые файлы:',
            ...(deleted.length ? deleted.map(f => `  - ${f}`) : ['  (нет)']),
        ].join('\n') + '\n';

        await fsp.writeFile(SYNC_REPORT, report, 'utf8');
        console.log(`\nОтчет сохранен: ${path.basename(SYNC_REPORT)}`);
    } catch (err) {
        console.error('Ошибка:', err.message);
        process.exit(1);
    }
}

main();