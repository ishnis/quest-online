const schools = [
    {
        id: 'school-17',
        name: 'Средняя школа № 17',
        students: [
            'Артём Смирнов', 'Варвара Соколова', 'Дарья Волкова', 'Иван Лебедев',
            'Мария Кузнецова', 'Михаил Попов', 'София Морозова', 'Тимофей Егоров',
        ],
    },
    {
        id: 'school-42',
        name: 'Гимназия № 42',
        students: [
            'Алиса Зайцева', 'Александр Фёдоров', 'Анна Никитина', 'Даниил Павлов',
            'Ева Соловьёва', 'Кирилл Романов', 'Максим Орлов', 'Полина Козлова',
        ],
    },
    {
        id: 'school-58',
        name: 'Лицей № 58',
        students: [
            'Виктория Белова', 'Глеб Медведев', 'Елизавета Захарова', 'Илья Борисов',
            'Ксения Крылова', 'Матвей Гаврилов', 'Никита Семёнов', 'Ульяна Виноградова',
        ],
    },
    {
        id: 'school-103',
        name: 'Средняя школа № 103',
        students: [
            'Андрей Макаров', 'Василиса Тихонова', 'Вероника Фомина', 'Дмитрий Ковалёв',
            'Екатерина Миронова', 'Лев Антонов', 'Роман Денисов', 'Яна Фролова',
        ],
    },
];

const form = document.getElementById('registration-form');
const teamName = document.getElementById('team-name');
const fields = document.getElementById('participant-fields');
const template = document.getElementById('participant-template');
const addButton = document.getElementById('add-participant');
const startButton = document.getElementById('btn-start');
const startHint = document.getElementById('start-hint');
const message = document.getElementById('reg-message');

const minimumParticipants = 2;
let nextParticipantId = 0;
const participants = [];

function normalize(value) {
    return value.trim().toLowerCase().replaceAll('ё', 'е');
}

function invalidateRegistration() {
    message.textContent = '';
    startButton.disabled = true;
    startHint.hidden = false;
}

function updateParticipantLabels() {
    participants.forEach(({ title, removeButton }, index) => {
        const number = index + 1;
        title.textContent = 'Участник ' + number;
        removeButton.setAttribute('aria-label', 'Убрать участника ' + number);
    });
}

function addParticipant(focus = false) {
    const row = template.content.firstElementChild.cloneNode(true);
    const title = row.querySelector('.participant-title');
    const schoolLabel = row.querySelector('.school-label');
    const schoolSelect = row.querySelector('select');
    const studentLabel = row.querySelector('.student-label');
    const input = row.querySelector('input');
    const dropdown = row.querySelector('.student-dropdown');
    const list = row.querySelector('.student-options');
    const empty = row.querySelector('.student-empty');
    const removeButton = row.querySelector('.remove-participant');

    const participantId = 'participant-' + ++nextParticipantId;
    title.id = participantId + '-title';
    row.setAttribute('aria-labelledby', title.id);
    schoolSelect.id = participantId + '-school';
    schoolLabel.htmlFor = schoolSelect.id;
    input.id = participantId;
    studentLabel.id = participantId + '-label';
    studentLabel.htmlFor = input.id;
    list.id = participantId + '-options';
    list.setAttribute('aria-labelledby', studentLabel.id);
    input.setAttribute('aria-controls', list.id);
    removeButton.hidden = participants.length < minimumParticipants;

    for (const school of schools) {
        schoolSelect.add(new Option(school.name, school.id));
    }

    let matches = [];
    let activeIndex = -1;

    function closeList() {
        dropdown.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        activeIndex = -1;
    }

    const participant = { title, schoolSelect, input, removeButton };
    participants.push(participant);
    fields.append(row);
    updateParticipantLabels();

    function showMatches() {
        const school = schools.find(school => school.id === schoolSelect.value);
        const query = normalize(input.value);
        const terms = query && !input.dataset.student ? query.split(/\s+/) : [];
        const taken = new Set(participants
            .filter(other => other !== participant && other.schoolSelect.value === schoolSelect.value)
            .map(other => other.input.dataset.student));
        const available = (school?.students ?? []).filter(student => !taken.has(student));
        matches = available.filter(student => terms.every(term => normalize(student).includes(term)));

        activeIndex = -1;
        input.removeAttribute('aria-activedescendant');
        const options = matches.map((student, index) => {
            const option = document.createElement('li');
            option.id = list.id + '-' + index;
            option.setAttribute('role', 'option');
            option.setAttribute('aria-selected', 'false');
            option.dataset.index = index;
            option.textContent = student;
            return option;
        });
        list.replaceChildren(...options);
        empty.hidden = matches.length > 0;
        empty.textContent = available.length
            ? 'Совпадений нет. Попробуйте другой запрос.'
            : 'Все ученики этой школы уже добавлены.';
        dropdown.hidden = false;
        input.setAttribute('aria-expanded', 'true');
    }

    function selectStudent(student) {
        input.value = student;
        input.dataset.student = student;
        input.setCustomValidity('');
        closeList();
        invalidateRegistration();
    }

    schoolSelect.addEventListener('change', () => {
        input.value = '';
        delete input.dataset.student;
        input.setCustomValidity('');
        closeList();
        input.disabled = !schoolSelect.value;
        invalidateRegistration();
    });

    input.addEventListener('focus', showMatches);
    input.addEventListener('click', () => {
        if (dropdown.hidden) showMatches();
    });
    input.addEventListener('input', () => {
        delete input.dataset.student;
        input.setCustomValidity(input.value ? 'Выберите ученика из выпадающего списка.' : '');
        showMatches();
    });
    input.addEventListener('blur', closeList);
    input.addEventListener('keydown', event => {
        if (event.isComposing) return;
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp': {
                event.preventDefault();
                if (dropdown.hidden) showMatches();
                if (!matches.length) break;
                list.children[activeIndex]?.setAttribute('aria-selected', 'false');
                const direction = event.key === 'ArrowDown' ? 1 : -1;
                activeIndex = activeIndex < 0
                    ? (direction > 0 ? 0 : matches.length - 1)
                    : (activeIndex + direction + matches.length) % matches.length;
                const option = list.children[activeIndex];
                option.setAttribute('aria-selected', 'true');
                input.setAttribute('aria-activedescendant', option.id);
                option.scrollIntoView({ block: 'nearest' });
                break;
            }
            case 'Enter':
                if (activeIndex >= 0) {
                    event.preventDefault();
                    selectStudent(matches[activeIndex]);
                }
                break;
            case 'Escape':
                if (!dropdown.hidden) {
                    event.preventDefault();
                    closeList();
                }
                break;
        }
    });

    list.addEventListener('mousedown', event => event.preventDefault());
    list.addEventListener('click', event => {
        const option = event.target.closest('[role="option"]');
        if (option) selectStudent(matches[Number(option.dataset.index)]);
    });

    removeButton.addEventListener('click', () => {
        participants.splice(participants.indexOf(participant), 1);
        row.remove();
        updateParticipantLabels();
        invalidateRegistration();
        addButton.focus();
    });

    if (focus) {
        schoolSelect.focus();
    }
}

for (let index = 0; index < minimumParticipants; index++) {
    addParticipant();
}

teamName.addEventListener('input', () => teamName.setCustomValidity(''));
form.addEventListener('input', invalidateRegistration);
addButton.addEventListener('click', () => {
    addParticipant(true);
    invalidateRegistration();
});

form.addEventListener('submit', event => {
    event.preventDefault();
    const name = teamName.value.trim();
    if (!name) {
        teamName.setCustomValidity('Введите название команды.');
        teamName.reportValidity();
        return;
    }

    const incomplete = participants.find(({ input }) => !input.dataset.student);
    if (incomplete) {
        incomplete.input.setCustomValidity('Выберите ученика из выпадающего списка.');
        incomplete.input.reportValidity();
        return;
    }

    questSession.register(name);
    message.textContent = 'Команда «' + name + '» зарегистрирована.';
    startButton.disabled = false;
    startHint.hidden = true;
});

startButton.addEventListener('click', () => {
    window.location.href = 'stage1a.html';
});
