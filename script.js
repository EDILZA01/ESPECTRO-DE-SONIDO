const fileInput = document.getElementById("fileInput");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const mainContent = document.querySelector('.main-content');
const modeSelector = document.getElementById("visualMode");
const musicListContainer = document.getElementById("musicList");

// Controls
const playBtn = document.getElementById("playBtn");
const stopBtn = document.getElementById("stopBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const progressBar = document.getElementById("progressBar");
const currentSongTitle = document.getElementById("currentSongTitle");

let audioContext;
let analyser;
let source;
let dataArray;
let isDrawing = false;
let currentMode = 'bars';

// Playlist State
let playlist = [];
let currentIndex = -1;

function resizeCanvas() {
    canvas.width = mainContent.clientWidth;
    canvas.height = mainContent.clientHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

modeSelector.addEventListener('change', (e) => {
    currentMode = e.target.value;
});

// Fetch Music List
fetch('/api/music')
    .then(response => response.json())
    .then(songs => {
        playlist = songs; // Store in playlist
        musicListContainer.innerHTML = '';
        if (songs.length === 0) {
            musicListContainer.innerHTML = '<li>No hay canciones</li>';
            return;
        }

        songs.forEach((song, index) => {
            const li = document.createElement('li');
            li.textContent = song.replace('.mp3', '');
            li.title = song;
            li.addEventListener('click', () => {
                playSongAtIndex(index);
            });
            musicListContainer.appendChild(li);
        });
    })
    .catch(err => { console.error("Error fetching music:", err); });

// --- Media Controls Logic ---

function playSongAtIndex(index) {
    if (index < 0 || index >= playlist.length) return;
    currentIndex = index;
    playFromServer(playlist[currentIndex]);
    updateActiveSongUI();
    updatePlayButtonIcon(true);
}

function updateActiveSongUI() {
    const items = musicListContainer.querySelectorAll('li');
    items.forEach((item, idx) => {
        if (idx === currentIndex) {
            item.style.color = '#d4af37';
            item.style.fontWeight = 'bold';
            item.style.background = 'rgba(212, 175, 55, 0.1)';
            // Update Bottom Bar Title
            if (currentSongTitle) currentSongTitle.textContent = item.textContent;
        } else {
            item.style.color = '';
            item.style.fontWeight = '';
            item.style.background = '';
        }
    });
}

function updatePlayButtonIcon(isPlaying) {
    playBtn.innerHTML = isPlaying ? '&#10074;&#10074;' : '&#9658;'; // Pause || or Play >
}

// Button Events
playBtn.addEventListener('click', () => {
    if (audio.paused) {
        if (audio.src) {
            audio.play();
            updatePlayButtonIcon(true);
            setupAudioNodes();
            if (!isDrawing) draw();
        } else if (playlist.length > 0) {
            // First play if nothing selected
            playSongAtIndex(0);
        }
    } else {
        audio.pause();
        updatePlayButtonIcon(false);
    }
});

stopBtn.addEventListener('click', () => {
    audio.pause();
    audio.currentTime = 0;
    updatePlayButtonIcon(false);
});

nextBtn.addEventListener('click', () => {
    if (playlist.length === 0) return;
    let nextIndex = currentIndex + 1;
    if (nextIndex >= playlist.length) nextIndex = 0; // Loop
    playSongAtIndex(nextIndex);
});

prevBtn.addEventListener('click', () => {
    if (playlist.length === 0) return;
    let prevIndex = currentIndex - 1;
    if (prevIndex < 0) prevIndex = playlist.length - 1; // Loop back
    playSongAtIndex(prevIndex);
});

// Progress Bar
audio.addEventListener('timeupdate', () => {
    if (audio.duration) {
        const percent = (audio.currentTime / audio.duration) * 100;
        progressBar.value = percent;
    }
});

progressBar.addEventListener('input', () => {
    if (audio.duration) {
        const seekTime = (progressBar.value / 100) * audio.duration;
        audio.currentTime = seekTime;
    }
});

// Auto-play next
audio.addEventListener('ended', () => {
    nextBtn.click();
});

function getAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioContext;
}

function setupAudioNodes() {
    const actx = getAudioContext();
    if (actx.state === 'suspended') actx.resume();

    if (!source) {
        source = actx.createMediaElementSource(audio);
        analyser = actx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);
        analyser.connect(actx.destination);

        const bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);
    }
}

function playFromServer(filename) {
    // Encoded URL for filenames with spaces
    const url = `/musica/${encodeURIComponent(filename)}`;
    audio.src = url;
    audio.load();
    setupAudioNodes();

    // Ensure button updates
    updatePlayButtonIcon(true);

    audio.play().then(() => {
        if (!isDrawing) draw();
    }).catch(console.error);
}

fileInput.addEventListener("click", () => {
    const actx = getAudioContext();
    if (actx.state === 'suspended') actx.resume();
});

fileInput.addEventListener("change", function () {
    const file = this.files[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    audio.src = url;
    audio.load();
    setupAudioNodes();

    audio.play().then(() => {
        if (!isDrawing) draw();
    }).catch(console.error);
});

audio.addEventListener('play', () => {
    setupAudioNodes();
    if (!isDrawing) draw();
});

function draw() {
    isDrawing = true;
    requestAnimationFrame(draw);

    if (!analyser) return;

    // Clear canvas - Very transparent for smooth trails, warm tint
    ctx.fillStyle = 'rgba(26, 16, 37, 0.25)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (currentMode === 'bars') {
        drawBars();
    } else if (currentMode === 'circular') {
        drawCircular();
    } else if (currentMode === 'wave') {
        drawWave();
    }
}

// Aesthetic Palette: Rose Gold -> Pink -> Lavender
function getVibrantColor(value) {
    const pct = value / 255;
    let h, s, l;

    if (pct < 0.5) {
        // Lavender (260) to Pink (330)
        h = 260 + (pct * 2 * 70);
        s = 80;
        l = 60;
    } else {
        // Pink (330) to Gold (45 -> 405)
        h = 330 + ((pct - 0.5) * 2 * 75);
        s = 90;
        l = 65 + (pct * 20); // Get brighter
    }

    return `hsl(${h}, ${s}%, ${l}%)`;
}

function drawBars() {
    analyser.getByteFrequencyData(dataArray);
    const bufferLength = analyser.frequencyBinCount;
    const barsToShow = bufferLength / 2.5;
    const barWidth = (canvas.width / barsToShow) * 2;
    let x = 0;

    for (let i = 0; i < barsToShow; i++) {
        const value = dataArray[i];
        const barHeight = (value / 255) * canvas.height * 0.85;

        ctx.fillStyle = getVibrantColor(value);
        ctx.shadowBlur = 15;
        ctx.shadowColor = ctx.fillStyle;

        const y = canvas.height - barHeight;

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, [10, 10, 0, 0]);
        ctx.fill();

        ctx.shadowBlur = 0;
        x += barWidth + 1;
    }
}

function drawCircular() {
    analyser.getByteFrequencyData(dataArray);
    const bufferLength = analyser.frequencyBinCount;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) * 0.25;

    // Core: Soft White/Rose Glow
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.fillStyle = '#110515';
    ctx.fill();
    ctx.strokeStyle = '#ffcad4';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 25;
    ctx.shadowColor = '#d4af37'; // Gold Glow
    ctx.stroke();
    ctx.shadowBlur = 0;

    const bars = 120;
    const step = (2 * Math.PI) / bars;
    const usefulDataCount = Math.floor(bufferLength * 0.6);

    for (let i = 0; i < bars; i++) {
        let dataIndex;
        if (i < bars / 2) {
            dataIndex = Math.floor((i / (bars / 2)) * usefulDataCount);
        } else {
            dataIndex = Math.floor(((bars - i) / (bars / 2)) * usefulDataCount);
        }

        let value = dataArray[dataIndex];
        // Reduced height: increased divisor from 2000 to 3500, reduced power from 1.6 to 1.5
        let boostedHeight = (Math.pow(value, 1.5) / 3500) * (Math.min(centerX, centerY));
        if (boostedHeight < 5) boostedHeight = 5;

        const angle = i * step - (Math.PI / 2);
        const xStart = centerX + Math.cos(angle) * (radius);
        const yStart = centerY + Math.sin(angle) * (radius);
        const xEnd = centerX + Math.cos(angle) * (radius + boostedHeight);
        const yEnd = centerY + Math.sin(angle) * (radius + boostedHeight);

        ctx.strokeStyle = getVibrantColor(value * 1.2);
        ctx.lineWidth = (Math.PI * 2 * radius / bars) - 1;
        ctx.lineCap = 'round';
        ctx.shadowBlur = 20;
        ctx.shadowColor = ctx.strokeStyle;

        ctx.beginPath();
        ctx.moveTo(xStart, yStart);
        ctx.lineTo(xEnd, yEnd);
        ctx.stroke();
        ctx.shadowBlur = 0;
    }
}

function drawWave() {
    analyser.getByteTimeDomainData(dataArray);
    const bufferLength = analyser.frequencyBinCount;

    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffcad4';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ff99c8';

    ctx.beginPath();

    const sliceWidth = canvas.width * 1.0 / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = v * canvas.height / 2;

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }

        x += sliceWidth;
    }

    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
}
