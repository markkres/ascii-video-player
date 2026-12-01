const video = document.getElementById('video');
const canvas = document.getElementById('asciiCanvas');
const ctx = canvas.getContext('2d');
const fileInput = document.getElementById('videoFile');
const playBtn = document.getElementById('playBtn');
const pauseBtn = document.getElementById('pauseBtn');

// ── настройки ─────────────────────────────
const CELL_H = 12;
const CELL_W = 7;
const MAX_COLS = 200;
const FONT = '"Courier New", monospace';
// ──────────────────────────────────────────

const charset = ' .:!/r(l1Z4H9W8$@';

const sample = document.createElement('canvas');
const sctx = sample.getContext('2d', { willReadFrequently: true });

let cols = 0;
let rows = 0;
let animationId = 0;
let useVFC = typeof video.requestVideoFrameCallback === 'function';

// ── загрузка файла ────────────────────────
fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (video.src) URL.revokeObjectURL(video.src);
    video.src = URL.createObjectURL(file);
});

// ── пересчёт сетки под размер панели ──────
video.addEventListener('loadedmetadata', recomputeGrid);
window.addEventListener('resize', recomputeGrid);
if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(recomputeGrid).observe(document.body);
}

function recomputeGrid() {
    if (!video.videoWidth || !video.videoHeight) return;

    const availW = Math.max(200, document.documentElement.clientWidth - 16);
    cols = Math.min(MAX_COLS, Math.max(20, Math.floor(availW / CELL_W)));

    const vAspect = video.videoWidth / video.videoHeight;
    rows = Math.max(1, Math.round(cols / vAspect * (CELL_W / CELL_H)));

    canvas.width = cols * CELL_W;
    canvas.height = rows * CELL_H;

    sample.width = cols;
    sample.height = rows;

    ctx.font = `bold ${CELL_H}px ${FONT}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    renderOnce();
}

// ── управление ────────────────────────────
playBtn.addEventListener('click', () => video.play().catch(err => console.error('Play failed:', err)));
pauseBtn.addEventListener('click', () => video.pause());

video.addEventListener('play', start);
video.addEventListener('pause', stop);
video.addEventListener('ended', stop);

function start() {
    if (animationId) return;
    if (useVFC) {
        animationId = 1; // маркер «идёт»
        video.requestVideoFrameCallback(vfcLoop);
    } else {
        animationId = requestAnimationFrame(rafLoop);
    }
}

function stop() {
    if (useVFC) {
        animationId = 0;
        if (video.cancelVideoFrameCallback && vfcHandle) {
            video.cancelVideoFrameCallback(vfcHandle);
            vfcHandle = 0;
        }
    } else if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = 0;
    }
}

let vfcHandle = 0;

function vfcLoop() {
    if (video.paused || video.ended) { animationId = 0; return; }
    renderOnce();
    vfcHandle = video.requestVideoFrameCallback(vfcLoop);
}

function rafLoop() {
    if (video.paused || video.ended) { animationId = 0; return; }
    renderOnce();
    animationId = requestAnimationFrame(rafLoop);
}

// ── рендер ────────────────────────────────
function renderOnce() {
    if (!video.videoWidth || !video.videoHeight) return;
    if (!cols || !rows) return;

    sctx.drawImage(video, 0, 0, cols, rows);
    const data = sctx.getImageData(0, 0, cols, rows).data;

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';

    const len = charset.length;
    for (let y = 0; y < rows; y++) {
        const yPix = y * CELL_H;
        const rowOff = y * cols;
        for (let x = 0; x < cols; x++) {
            const i = (rowOff + x) * 4;
            const b = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
            const ch = charset[Math.min(len - 1, (b * len) | 0)];
            if (ch === ' ') continue;
            ctx.fillText(ch, x * CELL_W, yPix);
        }
    }

    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
}