// ==========================================================
// Задание 3. Анализ директории, отчёт report_15.json
// Вариант 15 (11-15) => только .js .json .txt .md
// ==========================================================
const fs = require('fs').promises;
const path = require('path');

const VARIANT = 15;
const REPORT_FILE = `report_${VARIANT}.json`;
const ALLOWED_EXT = ['.js', '.json', '.txt', '.md'];

async function main() {
    try {
        const targetDir = process.argv[2]
            ? path.resolve(process.argv[2])
            : process.cwd();

        console.log(`Анализ директории: ${targetDir}`);

        const st = await fs.stat(targetDir);
        if (!st.isDirectory()) throw new Error('Путь не является директорией');

        const files = [];
        let dirCount = 0;
        await scanDir(targetDir, files, () => dirCount++);

        // Фильтр по разрешённым расширениям
        const filtered = files.filter(f => {
            const ext = path.extname(f.name).toLowerCase();
            return ALLOWED_EXT.includes(ext);
        });

        const totalSize = filtered.reduce((s, f) => s + f.size, 0);

        const byExt = {};
        for (const f of filtered) {
            const ext = path.extname(f.name).toLowerCase() || '(без расширения)';
            if (!byExt[ext]) byExt[ext] = { count: 0, size: 0 };
            byExt[ext].count++;
            byExt[ext].size += f.size;
        }

        const sortedDesc = [...filtered].sort((a, b) => b.size - a.size);
        const sortedAsc = [...filtered].sort((a, b) => a.size - b.size);
        const top5Largest = sortedDesc.slice(0, 5);
        const top5Smallest = sortedAsc.slice(0, 5);

        const fmtSize = b => {
            if (b < 1024) return `${b} Б`;
            if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} КБ`;
            return `${(b / (1024 * 1024)).toFixed(2)} МБ`;
        };

        console.log(`Общее количество папок: ${dirCount}`);
        console.log(`Общее количество файлов (по фильтру): ${filtered.length}`);
        console.log(`Общий размер: ${fmtSize(totalSize)} (${totalSize} байт)`);
        console.log('Расширения файлов:');
        for (const [ext, info] of Object.entries(byExt).sort((a, b) => b[1].size - a[1].size)) {
            console.log(`  ${ext}: ${info.count} файлов (${fmtSize(info.size)})`);
        }
        console.log('Топ-5 самых больших файлов:');
        top5Largest.forEach((f, i) =>
            console.log(`  ${i + 1}. ${f.name} (${fmtSize(f.size)}) - ${f.rel}`));
        console.log('Топ-5 самых маленьких файлов:');
        top5Smallest.forEach((f, i) =>
            console.log(`  ${i + 1}. ${f.name} (${fmtSize(f.size)}) - ${f.rel}`));

        const report = {
            directory: targetDir,
            generatedAt: new Date().toISOString(),
            variant: VARIANT,
            filter: { extensions: ALLOWED_EXT },
            stats: {
                directories: dirCount,
                files: filtered.length,
                totalSize,
                totalSizeHuman: fmtSize(totalSize),
            },
            byExtension: byExt,
            top5Largest: top5Largest.map(f => ({ name: f.name, path: f.rel, size: f.size })),
            top5Smallest: top5Smallest.map(f => ({ name: f.name, path: f.rel, size: f.size })),
        };
        await fs.writeFile(path.join(__dirname, REPORT_FILE),
            JSON.stringify(report, null, 2), 'utf8');
        console.log(`Отчет сохранен: ${REPORT_FILE}`);
    } catch (err) {
        console.error('Ошибка:', err.message);
        process.exit(1);
    }
}

async function scanDir(dir, files, onDir) {
    let entries;
    try {
        entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
        return;
    }
    for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
            onDir();
            await scanDir(full, files, onDir);
        } else if (e.isFile()) {
            try {
                const st = await fs.stat(full);
                files.push({
                    name: e.name,
                    path: full,
                    rel: path.relative(process.cwd(), full),
                    size: st.size,
                });
            } catch { /* skip */ }
        }
    }
}

main();