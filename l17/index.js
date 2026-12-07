#!/usr/bin/env node

const { program } = require('commander');
const inquirer = require('inquirer');
const chalk = require('chalk');
const ora = require('ora');
const cliProgress = require('cli-progress');

// Настройка приложения
program
    .name('my-cli')
    .description('CLI-приложение для лабораторной работы №17 (Группа ББМО-01-23)')
    .version('1.0.0');

// ==========================================
// ЗАДАНИЕ 1: Базовые команды
// ==========================================
program
    .command('greet <name>')
    .description('поприветствовать пользователя')
    .action((name) => {
        console.log(chalk.green(`Привет, ${name}! Добро пожаловать в CLI-приложение группы ББМО-01-23.`));
    });

program
    .command('info')
    .description('вывести информацию о группе')
    .action(() => {
        console.log(chalk.blue('Группа: ББМО-01-23'));
        console.log(chalk.blue('Студент: Осокин Никита'));
        console.log(chalk.blue('Лабораторная работа: №17'));
        console.log(chalk.blue(`Дата: ${new Date().toISOString().split('T')[0]}`));
    });

// ==========================================
// ЗАДАНИЕ 2: Опции и флаги (generate)
// ==========================================
program
    .command('generate')
    .description('сгенерировать отчёт')
    .option('-t, --type <type>', 'тип отчёта (html, pdf, json, csv)', 'html')
    .option('-o, --output <path>', 'путь для сохранения', 'output.html')
    .option('-f, --force', 'перезаписать существующий файл')
    .option('--dry-run', 'показать что будет сделано без выполнения')
    .option('-v, --verbose', 'подробный вывод')
    .action((options) => {
        const allowedTypes = ['html', 'pdf', 'json', 'csv'];
        
        // Ошибка валидации
        if (!allowedTypes.includes(options.type)) {
            console.error(chalk.red(`Ошибка: недопустимый тип отчёта "${options.type}".`));
            console.error(chalk.yellow(`Допустимые значения: ${allowedTypes.join(', ')}`));
            process.exit(1);
        }

        if (options.verbose) {
            console.log(chalk.cyan('[VERBOSE] Запуск генерации отчёта...'));
            console.log(chalk.cyan(`[VERBOSE] Тип отчёта: ${options.type}`));
            console.log(chalk.cyan(`[VERBOSE] Путь сохранения: ${options.output}`));
        }

        if (options.dryRun) {
            console.log(chalk.yellow(`[DRY-RUN] Будет сгенерирован отчёт типа: ${options.type}`));
            console.log(chalk.yellow(`[DRY-RUN] Файл будет сохранён в: ./${options.output}`));
            console.log(chalk.yellow('[DRY-RUN] Действия не выполнены (режим проверки)'));
            return;
        }

        console.log(chalk.green(`Отчёт успешно сгенерирован: ${options.output}`));
    });

// ==========================================
// ЗАДАНИЕ 3: Интерактивный режим (init)
// ==========================================
program
    .command('init')
    .description('инициализация проекта')
    .option('--name <name>', 'название проекта')
    .option('--type <type>', 'тип проекта')
    .option('--typescript', 'использовать TypeScript')
    .option('--prettier', 'использовать Prettier')
    .option('--git', 'использовать Git')
    .option('--no-interactive', 'отключить интерактивный режим')
    .action(async (options) => {
        let answers = { ...options };

        if (options.interactive === false) {
            if (!options.name || !options.type) {
                console.error(chalk.red('Ошибка: в неинтерактивном режиме необходимо указать --name и --type'));
                process.exit(1);
            }
            answers.options = [];
            if (options.typescript) answers.options.push('TypeScript');
            if (options.prettier) answers.options.push('Prettier');
        } else {
            const questions = [];
            if (!options.name) {
                questions.push({ type: 'input', name: 'name', message: 'Введите название проекта:' });
            }
            if (!options.type) {
                questions.push({ 
                    type: 'list', 
                    name: 'type', 
                    message: 'Выберите тип проекта:', 
                    choices: ['Web-приложение', 'CLI-утилита', 'Библиотека', 'Микросервис'] 
                });
            }
            questions.push({
                type: 'checkbox',
                name: 'options',
                message: 'Выберите дополнительные опции:',
                choices: ['TypeScript', 'ESLint', 'Prettier', 'Jest']
            });
            questions.push({ type: 'confirm', name: 'git', message: 'Использовать Git?', default: true });
            questions.push({ type: 'password', name: 'token', message: 'Введите токен доступа (нажмите Enter):', mask: '*' });

            const result = await inquirer.prompt(questions);
            answers = { ...answers, ...result };
        }

        console.log('\n' + chalk.green(`✓ Проект "${answers.name}" успешно инициализирован!`));
        console.log(`Тип: ${answers.type || 'не указан'}`);
        console.log(`Опции: ${(answers.options || []).join(', ') || 'нет'}`);
        console.log(`Git: ${answers.git ? 'да' : 'нет'}`);
    });

// ==========================================
// ЗАДАНИЕ 4: Спиннеры, прогресс-бары (process)
// ==========================================
program
    .command('process')
    .description('обработка файлов (демонстрация прогресс-бара)')
    .option('-f, --files <files...>', 'список файлов для обработки')
    .action(async (options) => {
        if (!options.files || options.files.length === 0) {
            console.error(chalk.red('Ошибка: укажите файлы через --files'));
            process.exit(1);
        }

        const spinner = ora('Инициализация...').start();
        await new Promise(r => setTimeout(r, 1000));
        spinner.text = 'Обработка файлов...';

        const progressBar = new cliProgress.SingleBar({
            format: 'Обработка |' + chalk.cyan('{bar}') + '| {percentage}% | {value}/{total} файлов',
            barCompleteChar: '\u2588',
            barIncompleteChar: '\u2591',
            hideCursor: true
        }, cliProgress.Presets.shades_classic);

        progressBar.start(options.files.length, 0);
        
        let successCount = 0;
        let missingCount = 0;

        for (let i = 0; i < options.files.length; i++) {
            await new Promise(r => setTimeout(r, 500));
            progressBar.increment();
            
            if (options.files[i].includes('missing')) {
                missingCount++;
                console.error(chalk.red(`\n✖ Файл ${options.files[i]} не найден`));
            } else {
                successCount++;
            }
        }

        progressBar.stop();
        spinner.succeed(chalk.green(`Обработка завершена`));

        if (missingCount > 0) {
            console.error(chalk.yellow(`⚠ Пропущено ${missingCount} файл(ов)`));
            process.exitCode = 1; 
        } 
        
        if (successCount > 0) {
             console.log(JSON.stringify({ processed: successCount, status: 'success' }));
        }
    });

// ==========================================
// ЗАДАНИЕ 5: Глобальная обработка ошибок
// ==========================================
process.on('uncaughtException', (err) => {
    console.error(chalk.red('\nКритическая ошибка:'), err.message);
    if (process.env.NODE_ENV === 'development') {
        console.error(err.stack);
    } else {
        console.error(chalk.gray('(Для подробностей запустите с NODE_ENV=development)'));
    }
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error(chalk.red('\nНеобработанный промис:'), reason);
    process.exit(1);
});

program.parse(process.argv);

if (!process.argv.slice(2).length) {
    program.outputHelp();
}