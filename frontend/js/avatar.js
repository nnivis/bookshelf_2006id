const SYMBOLS   = ['⏾', '✦', '಄', '❤︎', '✴︎', '☁︎'];
const GRADIENTS = [
    ['#0d1a2e', '#1a3a5e'],
    ['#1e0d2e', '#3a1a5e'],
    ['#0d2e1a', '#1a5e3a'],
    ['#2e0d1a', '#5e1a2a'],
    ['#0d2a2e', '#1a4a5e'],
    ['#2a1e0d', '#5e3a1a'],
];

function hashUsername(username) {
    return [...username].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
}

export function getAvatarSymbol(username) {
    return SYMBOLS[hashUsername(username) % SYMBOLS.length];
}

export function getAvatarGradient(username) {
    const [c1, c2] = GRADIENTS[hashUsername(username) % GRADIENTS.length];
    return `linear-gradient(135deg, ${c1}, ${c2})`;
}

// Рендерит аватар в элемент-обёртку
export function renderAvatar(wrapperEl, avatarUrl, username) {
    if (avatarUrl) {
        wrapperEl.style.background = '';
        wrapperEl.innerHTML = `<img src="${avatarUrl}" alt="Аватар" class="avatar-img">`;
    } else {
        wrapperEl.style.background = getAvatarGradient(username);
        wrapperEl.innerHTML = `<span class="avatar-symbol">${getAvatarSymbol(username)}</span>`;
    }
}
