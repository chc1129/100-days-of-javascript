const board = document.getElementById('board');
const levelSelect = document.getElementById('level');
const restartBtn = document.getElementById('restart-btn');
const movesElem = document.getElementById('moves');
const timeElem = document.getElementById('time');
const bestElem = document.getElementById('best');
const message = document.getElementById('message');

const icons = ['🐶', '🐱', '🦊', '🐼', '🐸', '🐵', '🦁', '🐷', '🐰', '🐨'];

let openCards = [];
let moves = 0;
let matchedPairs = 0;
let seconds = 0;
let timer = null;
let closeTimeout = null;

// Fisher-Yates shuffle
function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
}

function formatTime(total) {
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

// The best score (fewest moves) is saved for each level
function bestKey() {
    return `memory-best-${levelSelect.value}`;
}

function showBest() {
    bestElem.textContent = localStorage.getItem(bestKey()) || '-';
}

function startGame() {
    clearInterval(timer);
    clearTimeout(closeTimeout);
    timer = null;
    openCards = [];
    moves = 0;
    matchedPairs = 0;
    seconds = 0;
    movesElem.textContent = '0';
    timeElem.textContent = '0:00';
    message.textContent = '';
    showBest();

    const picked = shuffle([...icons]).slice(0, Number(levelSelect.value));
    board.innerHTML = '';
    shuffle([...picked, ...picked]).forEach((icon, index) => {
        board.appendChild(createCard(icon, index));
    });
}

function createCard(icon, index) {
    const card = document.createElement('button');
    card.className = 'card';
    card.dataset.icon = icon;
    card.dataset.number = index + 1;
    card.setAttribute('aria-label', `Card ${index + 1}, face down`);
    card.innerHTML = `<span class="back">?</span><span class="front">${icon}</span>`;
    card.addEventListener('click', () => flipCard(card));
    return card;
}

function flipCard(card) {
    // Ignore clicks while two cards are open, or on a card that is already face up
    if (openCards.length === 2 || card.classList.contains('flipped')) return;

    // The timer starts with the first flip
    if (!timer) {
        timer = setInterval(() => {
            seconds++;
            timeElem.textContent = formatTime(seconds);
        }, 1000);
    }

    card.classList.add('flipped');
    card.setAttribute('aria-label', `Card ${card.dataset.number}, ${card.dataset.icon}`);
    openCards.push(card);

    if (openCards.length === 2) {
        moves++;
        movesElem.textContent = moves;
        checkMatch();
    }
}

function checkMatch() {
    const [first, second] = openCards;

    if (first.dataset.icon === second.dataset.icon) {
        first.classList.add('matched');
        second.classList.add('matched');
        openCards = [];
        matchedPairs++;
        if (matchedPairs === Number(levelSelect.value)) finishGame();
        return;
    }

    // Not a match, so turn both cards back over after a short delay
    closeTimeout = setTimeout(() => {
        openCards.forEach(card => {
            card.classList.remove('flipped');
            card.setAttribute('aria-label', `Card ${card.dataset.number}, face down`);
        });
        openCards = [];
    }, 800);
}

function finishGame() {
    clearInterval(timer);
    const best = Number(localStorage.getItem(bestKey()));
    const isNewBest = !best || moves < best;
    if (isNewBest) {
        localStorage.setItem(bestKey(), moves);
        showBest();
    }
    message.textContent = `🎉 Cleared in ${moves} moves!${isNewBest ? ' New best!' : ''}`;
}

restartBtn.addEventListener('click', startGame);
levelSelect.addEventListener('change', startGame);

startGame();
