const pages = [
    ['index', 'Регистрация'], ['stage1a', 'Склад'], ['stage1b', 'Накладная'],
    ['stage2', 'Чертёж'], ['stage3a', 'Архив'], ['stage3b', 'Лабиринт'],
    ['stage3c', 'Пакеты'], ['stage4', 'Авария']
];
const current = location.pathname.split('/').pop().split('.')[0] || 'index';
const position = pages.findIndex(([id]) => id === current);
document.querySelector('#navigation').innerHTML = `
    <div class="brand">Операция: Школа Online<img src="logo.png" alt="Московский Политех"></div>
    <nav aria-label="Задания">${pages.map(([id, title]) =>
        `<a href="${id}.html" ${id === current ? 'aria-current="page"' : ''}>${title}</a>`).join('')}</nav>`;
const nextPage = pages[position + 1];
if (position >= 2) {
    const footer = document.createElement('footer');
    footer.innerHTML = `<a href="${pages[position-1][0]}.html">← Назад</a>
        <a class="btn btn-primary" href="${nextPage?.[0] || 'index'}.html">${nextPage?.[1] || 'К регистрации'} →</a>`;
    document.querySelector('main').append(footer);
    if (current === 'stage1b') {
        const refresh = () => footer.hidden = !questSession.read('stage1b')?.completedAt;
        refresh();
        new MutationObserver(refresh).observe(document.querySelector('#invoice-status'), {childList:true});
    }
}
