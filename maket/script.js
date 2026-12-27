const gridData = [
    ['Е', 'Ы', 'В', 'Б', 'П', 'Р', 'И', 'Н', 'Т', 'Е', 'Р', 'Е', 'Н', 'О', 'Б'],
    ['М', 'Ъ', 'О', 'Ь', 'С', 'Н', 'А', 'К', 'Ы', 'Х', 'С', 'Й', 'Н', 'Х', 'Ж'],
    ['Е', 'Ш', 'Ж', 'Ц', 'Ц', 'Р', 'О', 'В', 'К', 'А', 'Б', 'Е', 'Л', 'Ь', 'Э'],
    ['З', 'Ж', 'Е', 'С', 'Т', 'Ч', 'М', 'У', 'М', 'Д', 'В', 'О', 'Т', 'Е', 'О'],
    ['Ж', 'Ш', 'С', 'Е', 'Э', 'Ч', 'К', 'Ы', 'Т', 'Ч', 'Ц', 'Н', 'С', 'Д', 'К'],
    ['К', 'П', 'К', 'Р', 'Э', 'Ш', 'Ш', 'С', 'С', 'Б', 'О', 'Ф', 'Г', 'О', 'О'],
    ['М', 'В', 'Ф', 'В', 'Щ', 'Ь', 'С', 'Д', 'Н', 'К', 'У', 'Ф', 'Н', 'Я', 'М'],
    ['Щ', 'О', 'Э', 'Е', 'Й', 'Р', 'И', 'П', 'Р', 'Ы', 'А', 'К', 'Щ', 'Ч', 'М'],
    ['О', 'И', 'Н', 'Р', 'Я', 'Е', 'Г', 'З', 'Й', 'К', 'Ы', 'Н', 'Д', 'Ш', 'У'],
    ['Ш', 'Э', 'Р', 'И', 'А', 'З', 'С', 'Х', 'З', 'Т', 'Ы', 'К', 'Е', 'Э', 'Т'],
    ['А', 'Р', 'Л', 'Ж', 'Т', 'У', 'М', 'Й', 'Ч', 'К', 'А', 'Ф', 'Я', 'Р', 'А'],
    ['Б', 'З', 'Ч', 'У', 'П', 'О', 'Г', 'П', 'Е', 'Е', 'Я', 'Д', 'И', 'И', 'Т'],
    ['Ю', 'К', 'Р', 'Ы', 'Н', 'М', 'Р', 'У', 'Щ', 'Ч', 'Ь', 'Ь', 'Э', 'П', 'О'],
    ['О', 'Д', 'Х', 'Б', 'О', 'О', 'А', 'Д', 'Г', 'О', 'Д', 'В', 'Х', 'Д', 'Р'],
    ['П', 'С', 'Я', 'Н', 'И', 'Ю', 'П', 'Ю', 'Ъ', 'М', 'Ж', 'Ж', 'Ы', 'Ц', 'Ы']
];

const targetWords = [
    "НОУТБУК", "МЫШЬ", "ПРИНТЕР", "СКАНЕР", "КОММУТАТОР", "КАБЕЛЬ", "СЕРВЕР", "МОНИТОР"];

const duration = 10 * 60 * 1000;
const key = 'stage1a';
const gridElement = document.getElementById('grid');
const counterElement = document.getElementById('found-count');
const btnNext = document.getElementById('btn-next');
const clock = document.getElementById('puzzle-clock');
const status = document.getElementById('puzzle-status');

const state = questSession.read(key) ?? {
    startedAt: Date.now(),
    completedAt: null,
    found: [],
};
const deadline = state.startedAt + duration;
let selectedCells = [];
let stopCountdown = () => {};
const teamName = questSession.read('team');

if (teamName) {
    const team = document.getElementById('puzzle-team');
    team.querySelector('strong').textContent = teamName;
    team.hidden = false;
}

function init() {
    gridData.forEach((row, rowIndex) => {
        row.forEach((letter, colIndex) => {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            if (rowIndex % 2 === 0) cell.classList.add('striped');
            cell.textContent = letter;
            cell.addEventListener('click', () => handleCellClick(rowIndex, colIndex, cell));
            gridElement.appendChild(cell);
        });
    });

    state.found.forEach(markFound);
    counterElement.textContent = state.found.length;
    if (state.completedAt !== null) {
        showResult();
    } else {
        questSession.save(key, state);
        stopCountdown = watchQuestDeadline(clock, deadline, finish);
    }
}

function handleCellClick(r, c, element) {
    if (state.completedAt !== null || element.classList.contains('found')) return;
    if (Date.now() >= deadline) {
        finish();
        return;
    }

    const index = selectedCells.findIndex(cell => cell.r === r && cell.c === c);
    if (index !== -1) {
        if (index === selectedCells.length - 1) {
            element.classList.remove('selected');
            selectedCells.pop();
        } else {
            resetSelection();
        }
        return;
    }

    const last = selectedCells.at(-1);
    if (last && (Math.abs(last.r - r) > 1 || Math.abs(last.c - c) > 1)) {
        resetSelection();
    }

    selectedCells.push({ r, c, element });
    element.classList.add('selected');
    checkSelection();
}

function checkSelection() {
    const word = selectedCells.map(cell => gridData[cell.r][cell.c]).join('');
    const reversed = word.split('').reverse().join('');
    const match = [word, reversed].find(candidate => targetWords.includes(candidate) &&
        !state.found.some(entry => entry.word === candidate));
    if (!match) return;

    const entry = { word: match, cells: selectedCells.map(({ r, c }) => [r, c]) };
    markFound(entry, state.found.length);
    state.found.push(entry);
    counterElement.textContent = state.found.length;
    selectedCells = [];

    if (state.found.length === targetWords.length) {
        finish();
    } else {
        questSession.save(key, state);
    }
}

function markFound(entry, colorIndex) {
    for (const [r, c] of entry.cells) {
        const element = gridElement.children[r * gridData[r].length + c];
        element.classList.remove('selected');
        element.classList.add('found', 'found-color-' + colorIndex);
    }
}

function resetSelection() {
    selectedCells.forEach(({ element }) => element.classList.remove('selected'));
    selectedCells = [];
}

function showResult() {
    clock.textContent = formatQuestTime(deadline - state.completedAt);
    gridElement.classList.add('is-complete');
    btnNext.disabled = false;
    const complete = state.found.length === targetWords.length;
    const points = state.found.length * 2;
    status.dataset.tone = complete ? 'success' : 'neutral';
    const summary = complete ? 'Все слова найдены.' : 'Время вышло. Найденные слова сохранены.';
    status.textContent = summary + ' Баллы: ' + points + ' из 16.';
}

function finish() {
    if (state.completedAt !== null) return;
    state.completedAt = Math.min(Date.now(), deadline);
    questSession.save(key, state);
    stopCountdown();
    resetSelection();
    showResult();
}

btnNext.addEventListener('click', () => {
    window.location.href = 'stage1b.html';
});

init();
