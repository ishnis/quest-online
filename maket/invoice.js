const invoice = [
    {
        clue: 'Устройства, за которыми будут работать ученики.',
        cipher: 'III × III',
        names: ['ноутбук', 'ноутбуки'],
        quantity: 9,
    },
    {
        clue: 'Устройства, объединяющие компьютеры в локальную сеть.',
        cipher: '2²',
        names: ['коммутатор', 'коммутаторы'],
        quantity: 4,
    },
    {
        clue: 'Центральное устройство, предоставляющее данные компьютерам.',
        cipher: '2⁰',
        names: ['сервер', 'серверы'],
        quantity: 1,
    },
    {
        clue: 'Средства физического соединения сетевых устройств.',
        cipher: '√81 + 4',
        names: ['кабель', 'кабели'],
        quantity: 13,
    },
];

const demoCode = '1205';
const duration = 5 * 60 * 1000;
const maxAttempts = 2;
const key = 'stage1b';
const gate = document.getElementById('invoice-gate');
const task = document.getElementById('invoice-task');
const unlockForm = document.getElementById('invoice-unlock');
const code = document.getElementById('invoice-code');
const codeMessage = document.getElementById('code-message');
const clock = document.getElementById('invoice-clock');
const form = document.getElementById('invoice-form');
const submit = document.getElementById('invoice-submit');
const hint = document.getElementById('invoice-hint');
const status = document.getElementById('invoice-status');
const rows = document.getElementById('invoice-rows');
const template = document.getElementById('invoice-row-template');

const state = questSession.read(key) ?? {
    startedAt: null,
    completedAt: null,
    reason: null,
    mistakes: 0,
    answers: invoice.map(() => ({ item: '', quantity: '' })),
    errors: invoice.map(() => ({ item: false, quantity: false })),
};
let stopCountdown = () => {};

function deadline() {
    return state.startedAt + duration;
}

const fields = invoice.map(({ clue, cipher }, index) => {
    const row = template.content.firstElementChild.cloneNode(true);
    row.querySelector('.number').textContent = index + 1;
    const description = document.createElement('li');
    document.querySelector('#notes').append(description);
    description.id = 'invoice-clue-' + (index + 1);
    description.textContent = clue;
    row.querySelector('.invoice-cipher').textContent = cipher;

    const inputs = {};
    for (const field of ['item', 'quantity']) {
        const input = row.querySelector('.' + field + '-input');
        input.id = field + '-' + (index + 1);
        input.setAttribute('aria-label', input.getAttribute('aria-label') + ', строка ' + (index + 1));
        input.setAttribute('aria-describedby', description.id);
        input.value = state.answers[index][field];
        input.addEventListener('input', () => {
            if (expireIfNeeded()) return;
            state.answers[index][field] = input.value;
            state.errors[index][field] = false;
            input.removeAttribute('aria-invalid');
            questSession.save(key, state);
        });
        inputs[field] = input;
    }

    rows.append(row);
    return inputs;
});

function gradeAnswers() {
    return invoice.map(({ names, quantity }, index) => {
        const answer = state.answers[index];
        return {
            item: !names.includes(answer.item.trim().toLowerCase()),
            quantity: answer.quantity === '' || Number(answer.quantity) !== quantity,
        };
    });
}

function correctPairs() {
    return state.errors.filter(error => !error.item && !error.quantity).length;
}

function showFeedback(message, tone) {
    status.dataset.tone = tone;
    status.textContent = message;
}

function showErrors() {
    fields.forEach((inputs, index) => {
        for (const field of ['item', 'quantity']) {
            if (state.errors[index][field]) {
                inputs[field].setAttribute('aria-invalid', 'true');
            } else {
                inputs[field].removeAttribute('aria-invalid');
            }
        }
    });
}

function showResult() {
    showErrors();
    fields.forEach(({ item, quantity }, index) => {
        item.value = state.answers[index].item;
        quantity.value = state.answers[index].quantity;
        item.readOnly = true;
        quantity.readOnly = true;
    });
    hint.hidden = true;
    submit.hidden = true;
    clock.textContent = formatQuestTime(deadline() - state.completedAt);

    const pairs = correctPairs();
    const penalty = state.mistakes * 2;
    const score = pairs * 2 - penalty;
    const elapsed = formatQuestTime(state.completedAt - state.startedAt);
    const summaries = {
        correct: 'Накладная принята.',
        attempts: 'Обе попытки использованы. Результат сохранён.',
        time: 'Время вышло. Введённые ответы сохранены.',
    };
    const points = penalty > 0 ? ' (штраф ' + penalty + ')' : '';
    showFeedback(
        summaries[state.reason] + ' Верных строк: ' + pairs + ' из ' + invoice.length +
            '. Баллы: ' + score + ' из 8' + points + '. Время: ' + elapsed + '.',
        state.reason === 'correct' ? 'success' : 'neutral',
    );
}

function finish(reason) {
    state.reason = reason;
    state.completedAt = Math.min(Date.now(), deadline());
    questSession.save(key, state);
    stopCountdown();
    showResult();
}

function expireIfNeeded() {
    if (state.completedAt !== null) return true;
    if (Date.now() < deadline()) return false;
    state.errors = gradeAnswers();
    finish('time');
    return true;
}

function openTask() {
    document.getElementById('invoice-team').textContent = questSession.read('team') ?? 'Тестовая команда';
    gate.hidden = true;
    task.hidden = false;
    if (state.completedAt !== null) {
        showResult();
        return;
    }
    showErrors();
    if (state.mistakes > 0) {
        showFeedback('Проверьте выделенные поля. Осталась одна попытка.', 'error');
    }
    stopCountdown = watchQuestDeadline(clock, deadline(), expireIfNeeded);
}

unlockForm.addEventListener('submit', event => {
    event.preventDefault();
    if (code.value.trim() !== demoCode) {
        code.setAttribute('aria-invalid', 'true');
        codeMessage.textContent = 'Код не подошёл. Проверьте его у ведущего.';
        return;
    }
    state.startedAt = Date.now();
    questSession.save(key, state);
    openTask();
    document.getElementById('invoice-title').focus();
});

code.addEventListener('input', () => {
    code.removeAttribute('aria-invalid');
    codeMessage.textContent = '';
});

form.addEventListener('submit', event => {
    event.preventDefault();
    if (expireIfNeeded()) return;
    state.errors = gradeAnswers();
    if (correctPairs() === invoice.length) {
        finish('correct');
        return;
    }
    state.mistakes += 1;
    if (state.mistakes === maxAttempts) {
        finish('attempts');
        return;
    }
    questSession.save(key, state);
    showErrors();
    showFeedback('Проверьте выделенные поля. Осталась одна попытка.', 'error');
    form.querySelector('[aria-invalid="true"]').focus();
});

if (state.startedAt !== null) openTask();
