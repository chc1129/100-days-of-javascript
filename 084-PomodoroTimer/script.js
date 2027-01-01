const timeElem = document.getElementById('time');
const progress = document.getElementById('progress');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const countElem = document.getElementById('count');
const message = document.getElementById('message');
const settings = document.getElementById('settings');
const modeButtons = document.querySelectorAll('.modes button');

const SESSIONS_BEFORE_LONG_BREAK = 4;
const pageTitle = document.title;

// Load the saved minutes, or use the classic 25 / 5 / 15
const minutes = {
    focus: 25,
    short: 5,
    long: 15,
    ...JSON.parse(localStorage.getItem('pomodoro-minutes') || '{}')
};

let mode = 'focus';
let completed = 0;
let remaining = 0; // milliseconds left
let endTime = 0;
let timer = null;
let audio = null;

function render() {
    const seconds = Math.ceil(remaining / 1000);
    const text = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    timeElem.textContent = text;
    document.title = timer ? `${text} - ${pageTitle}` : pageTitle;
    progress.style.strokeDashoffset = 100 - (remaining / (minutes[mode] * 60000)) * 100;
    startBtn.textContent = timer ? 'Pause' : 'Start';
}

function stop() {
    clearInterval(timer);
    timer = null;
}

function setMode(newMode) {
    stop();
    mode = newMode;
    remaining = minutes[mode] * 60000;
    document.body.dataset.mode = mode;
    modeButtons.forEach(button => {
        button.classList.toggle('active', button.dataset.mode === mode);
        button.setAttribute('aria-pressed', button.dataset.mode === mode);
    });
    render();
}

function start() {
    // Browsers only allow sound after a click, so prepare it here
    audio = audio || new AudioContext();
    audio.resume();

    message.textContent = '';
    // Count down to a fixed end time, because intervals slow down in background tabs
    endTime = Date.now() + remaining;
    timer = setInterval(tick, 250);
    render();
}

function pause() {
    remaining = Math.max(0, endTime - Date.now());
    stop();
    render();
}

function tick() {
    remaining = Math.max(0, endTime - Date.now());
    if (remaining === 0) {
        finish();
    } else {
        render();
    }
}

function finish() {
    beep();
    if (mode === 'focus') {
        completed++;
        countElem.textContent = completed;
        setMode(completed % SESSIONS_BEFORE_LONG_BREAK === 0 ? 'long' : 'short');
        message.textContent = 'Well done! Time for a break.';
    } else {
        setMode('focus');
        message.textContent = 'Break is over. Ready to focus?';
    }
}

// Play three short beeps with the Web Audio API
function beep() {
    for (let i = 0; i < 3; i++) {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        const from = audio.currentTime + i * 0.3;
        oscillator.frequency.value = 880;
        gain.gain.setValueAtTime(0.2, from);
        gain.gain.exponentialRampToValueAtTime(0.001, from + 0.2);
        oscillator.connect(gain).connect(audio.destination);
        oscillator.start(from);
        oscillator.stop(from + 0.2);
    }
}

startBtn.addEventListener('click', () => timer ? pause() : start());

resetBtn.addEventListener('click', () => {
    message.textContent = '';
    setMode(mode);
});

modeButtons.forEach(button => {
    button.addEventListener('click', () => {
        message.textContent = '';
        setMode(button.dataset.mode);
    });
});

settings.addEventListener('submit', event => {
    event.preventDefault();
    Object.keys(minutes).forEach(key => {
        minutes[key] = Number(document.getElementById(key).value);
    });
    localStorage.setItem('pomodoro-minutes', JSON.stringify(minutes));
    setMode(mode);
    message.textContent = 'Saved!';
});

Object.keys(minutes).forEach(key => {
    document.getElementById(key).value = minutes[key];
});
setMode('focus');
