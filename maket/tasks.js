const teamLabel = document.querySelector('#team');
const team = questSession.read('team');
if (team) teamLabel.textContent = 'Команда · ' + team;
const answers = questSession.read(current) || {};
function saveAnswers() {
    questSession.save(current, answers);
    document.querySelector('#saved').textContent =
        JSON.stringify(questSession.read(current)) === JSON.stringify(answers)
        ? 'Сохранено в этой вкладке' : 'Хранилище недоступно';
}

for (const input of document.querySelectorAll('.answers input')) {
    input.value = answers[input.name] || '';
    input.oninput = () => {
        if (input.name === 'code') input.value = input.value.replace(/\D/g, '');
        answers[input.name] = input.value;
        saveAnswers();
    };
}

const order = document.querySelector('[name="order"]');
for (const card of document.querySelectorAll('[data-letter]')) {
    const letter = card.dataset.letter;
    card.setAttribute('aria-pressed', order.value.includes(letter));
    card.onclick = () => {
        order.value = order.value.includes(letter) ? order.value.replace(letter, '') : order.value + letter;
        card.setAttribute('aria-pressed', order.value.includes(letter));
        order.oninput();
    };
}

if (current === 'stage2') setupDrawing();

function setupDrawing() {
    const board = document.querySelector('.rooms');
    const svg = board.querySelector('svg');
    const undo = document.querySelector('#undo');
    const limits = [9, 4, 1, 13];
    const types = ['Ноутбук', 'Коммутатор', 'Сервер', 'Кабель'];
    const history = answers.history ??= [{nodes:[], links:[]}];
    let tool = 0;
    let selected = null;
    const rooms = ['Кабинет 1','Кабинет 2','Кабинет 3','Серверная'].map((name, room) => {
        const area = document.createElement('section');
        area.className = 'room';
        area.innerHTML = '<div class="room-title">' + name + '</div><div class="devices"></div>';
        board.append(area);
        area.tabIndex = 0;
        area.onkeydown = event => {
            if (event.target === area && event.key === 'Enter') area.click();
        };
        area.onclick = () => {
            const {nodes, links} = history.at(-1);
            if (tool === 3 || remaining(tool) === 0) return;
            update([...nodes, {room, type:tool}], links);
        };
        return area.querySelector('.devices');
    });

    function remaining(type) {
        const {nodes, links} = history.at(-1);
        return limits[type] - (type === 3 ? links.length : nodes.filter(n => n.type === type).length);
    }

    function update(nodes, links) {
        history.push({nodes, links});
        if (history.length > 60) history.shift();
        saveAnswers();
        render();
    }

    function connect(id) {
        tool = 3;
        if (selected === null || selected === id) {
            render(selected === id ? null : id);
            return;
        }
        const {nodes, links} = history.at(-1);
        const pair = [selected, id];
        const existing = links.find(edge => edge.includes(id) && edge.includes(selected));
        if (existing) update(nodes, links.filter(edge => edge !== existing));
        else if (remaining(3)) update(nodes, [...links, pair]);
        else render();
    }

    const buttons = types.map((type, i) => {
        const button = document.createElement('button');
        button.className = 'tool';
        button.onclick = () => { tool = i; render(); };
        document.querySelector('#tools').append(button);
        return button;
    });
    let devices = [];
    function render(active = null) {
        selected = active;
        undo.disabled = history.length === 1;
        buttons.forEach((button, i) => {
            button.textContent = types[i] + ' · ' + remaining(i);
            button.setAttribute('aria-pressed', tool === i);
        });
        rooms.forEach(room => room.replaceChildren());
        devices = history.at(-1).nodes.map(({room,type}, id) => {
            const item = document.createElement('button');
            item.className = 'tool';
            item.textContent = ['НБ','КМ','Сервер'][type] + ' ' + (id + 1);
            item.title = types[type];
            item.setAttribute('aria-pressed', id === selected);
            item.onclick = event => { event.stopPropagation(); connect(id); };
            rooms[room].append(item);
            return item;
        });
        draw();
    }
    function draw() {
        const rect = svg.getBoundingClientRect();
        svg.replaceChildren();
        for (const edge of history.at(-1).links) {
            const line = document.createElementNS(svg.namespaceURI, 'line');
            edge.forEach((id, i) => {
                const box = devices[id].getBoundingClientRect();
                line.setAttribute('x' + (i+1), box.left - rect.left + box.width/2);
                line.setAttribute('y' + (i+1), box.top - rect.top + box.height/2);
            });
            svg.append(line);
        }
    }
    undo.onclick = () => { history.pop(); saveAnswers(); render(); };
    new ResizeObserver(draw).observe(board);
    render();
}
