const questSession = {
    read(key) {
        try {
            return JSON.parse(sessionStorage.getItem('school-online:' + key));
        } catch {
            return null;
        }
    },

    save(key, value) {
        try {
            sessionStorage.setItem('school-online:' + key, JSON.stringify(value));
        } catch {
            // The current page can still run when browser storage is unavailable.
        }
    },

    register(teamName) {
        this.save('team', teamName);
        this.save('stage1a', null);
        this.save('stage1b', null);
        for (const id of ['stage2','stage3a','stage3b','stage3c','stage4']) this.save(id, null);
    },
};

function formatQuestTime(milliseconds) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
    return minutes + ':' + String(seconds % 60).padStart(2, '0');
}

function watchQuestDeadline(clock, deadline, onExpire) {
    function tick() {
        const remaining = deadline - Date.now();
        clock.textContent = formatQuestTime(remaining);
        if (remaining <= 0) {
            clearInterval(timer);
            onExpire();
        }
    }

    const timer = setInterval(tick, 250);
    tick();
    return () => clearInterval(timer);
}
