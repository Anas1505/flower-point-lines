
const canvas = document.getElementById("flowerCanvas");
const ctx = canvas.getContext("2d");

const replayButton = document.getElementById("replay");

const VW = 900;
const VH = 1400;

let width = 0;
let height = 0;
let scale = 1;
let offsetX = 0;
let offsetY = 0;

let startTime = performance.now();
let paused = false;
let pauseTime = 0;

const TAU = Math.PI * 2;

// ----------------------------------
// RANDOM NUMBER GENERATOR
// ----------------------------------

function random(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
}

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function smooth(a, b, t) {
    t = clamp((t - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
}

// ----------------------------------
// CANVAS RESIZE
// ----------------------------------

function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    scale = Math.min(width / VW, height / VH);

    offsetX = (width - VW * scale) / 2;
    offsetY = (height - VH * scale) / 2;

    ctx.setTransform(
        dpr * scale,
        0,
        0,
        dpr * scale,
        dpr * offsetX,
        dpr * offsetY
    );
}

window.addEventListener("resize", resize);
resize();

// ----------------------------------
// PETAL SHAPE
// ----------------------------------

function petalPath(length, width) {
    ctx.beginPath();

    ctx.moveTo(0, 0);

    ctx.bezierCurveTo(
        -width * 0.8,
        -length * 0.22,
        -width * 1.05,
        -length * 0.77,
        0,
        -length
    );

    ctx.bezierCurveTo(
        width * 1.05,
        -length * 0.77,
        width * 0.8,
        -length * 0.22,
        0,
        0
    );

    ctx.closePath();
}

// ----------------------------------
// DRAW PETAL
// ----------------------------------

function drawPetal(length, width, angle, seed, progress, time) {
    if (progress <= 0) return;

    ctx.save();

    ctx.rotate(angle);

    // Petal gradually opens
    const opening = smooth(0, 1, progress);

    ctx.scale(
        0.15 + opening * 0.85,
        0.15 + opening * 0.85
    );

    ctx.globalAlpha = opening;

    // Petal outline
    petalPath(length, width);

    // Main gradient
    const gradient = ctx.createLinearGradient(
        -width,
        -length * 0.5,
        width,
        -length * 0.5
    );

    gradient.addColorStop(0, "#69051f");
    gradient.addColorStop(0.17, "#a50935");
    gradient.addColorStop(0.38, "#e21c50");
    gradient.addColorStop(0.55, "#fa5272");
    gradient.addColorStop(0.75, "#bd0d3b");
    gradient.addColorStop(1, "#560419");

    ctx.fillStyle = gradient;

    ctx.shadowColor = "#f12759";
    ctx.shadowBlur = 15;

    ctx.fill();

    ctx.shadowBlur = 0;

    // Texture inside petal
    ctx.save();
    petalPath(length, width);
    ctx.clip();

    // Dark shading
    const shading = ctx.createRadialGradient(
        0,
        -length * 0.4,
        5,
        0,
        -length * 0.4,
        width * 1.5
    );

    shading.addColorStop(0, "rgba(30,0,10,0.65)");
    shading.addColorStop(0.5, "rgba(100,0,25,0.1)");
    shading.addColorStop(1, "rgba(0,0,0,0.3)");

    ctx.fillStyle = shading;
    ctx.fillRect(-width * 2, -length, width * 4, length);

    // Dark spots
    for (let i = 0; i < 260; i++) {
        const r1 = random(seed + i * 1.71);
        const r2 = random(seed + i * 2.31);

        const y = -length * (0.08 + r1 * 0.78);

        const maxWidth = width * Math.sin(
            Math.PI * Math.abs(y) / length
        );

        const x = (r2 * 2 - 1) * maxWidth;

        ctx.fillStyle = `rgba(48,0,13,${0.12 + r1 * 0.4})`;

        ctx.beginPath();

        ctx.ellipse(
            x,
            y,
            0.6 + r1 * 1.7,
            1 + r2 * 2.5,
            r1,
            0,
            TAU
        );

        ctx.fill();
    }

    // Fine white horizontal point-lines
    for (let i = 0; i < 340; i++) {
        const r = random(seed + i * 3.17);

        const y = -length * (0.04 + i / 370);

        const petalWidth = width * Math.sin(
            Math.PI * Math.abs(y) / length
        );

        const x = (r * 2 - 1) * petalWidth;

        const lineLength = 3 + random(seed + i * 8) * 22;

        const alpha = 0.07 + random(seed + i * 9) * 0.24;

        ctx.strokeStyle = `rgba(255,225,235,${alpha})`;
        ctx.lineWidth = 0.45 + r * 0.45;

        ctx.beginPath();

        ctx.moveTo(x - lineLength / 2, y);
        ctx.lineTo(x + lineLength / 2, y - 1.5);

        ctx.stroke();
    }

    // Pink veins
    for (let i = 0; i < 13; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const spread = (i + 1) / 14;

        ctx.beginPath();

        ctx.moveTo(0, -length * 0.12);

        ctx.quadraticCurveTo(
            side * width * spread * 0.3,
            -length * 0.5,
            side * width * spread,
            -length * 0.88
        );

        ctx.strokeStyle = "rgba(255,145,175,0.15)";
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    ctx.restore();

    // ----------------------------------
    // FUZZY WHITE EDGES
    // ----------------------------------

    for (let i = 0; i < 360; i++) {
        const t = random(seed + i * 4.13);

        const side = i % 2 === 0 ? -1 : 1;

        const y = -length * (0.025 + t * 0.95);

        const edge = width * Math.sin(
            Math.PI * Math.abs(y) / length
        ) * side;

        const hairLength = 3 + random(seed + i * 5.2) * 14;

        const drift = Math.sin(time * 0.001 + i) * 1.5;

        ctx.beginPath();

        ctx.moveTo(edge, y);

        ctx.lineTo(
            edge + side * hairLength + drift,
            y - hairLength * 0.35
        );

        ctx.strokeStyle =
            `rgba(255,235,242,${0.12 + random(seed+i)*0.48})`;

        ctx.lineWidth = 0.5 + random(seed + i) * 0.8;

        ctx.stroke();
    }

    // Petal outer edge
    petalPath(length, width);

    ctx.strokeStyle = "rgba(255,215,230,0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Central vein
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(
        4,
        -length * 0.5,
        0,
        -length * 0.97
    );

    ctx.strokeStyle = "rgba(255,170,195,0.4)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
}

// ----------------------------------
// FLOWER STAMENS
// ----------------------------------

function drawStamens(size, progress, time, seed) {
    if (progress < 0.7) return;

    const reveal = smooth(0.7, 1, progress);

    ctx.save();
    ctx.scale(reveal, reveal);
    ctx.globalAlpha = reveal;

    for (let i = 0; i < 6; i++) {
        const angle = i * TAU / 6 + 0.2;

        const length = size * (
            0.55 + random(seed + i) * 0.3
        );

        const x = Math.cos(angle) * length;
        const y = Math.sin(angle) * length;

        // Filament
        ctx.beginPath();

        ctx.moveTo(0, 0);

        ctx.quadraticCurveTo(
            x * 0.45 + Math.sin(time * 0.001 + i) * 3,
            y * 0.55,
            x,
            y
        );

        ctx.strokeStyle = "#e6d22a";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.stroke();

        // Filament highlight
        ctx.strokeStyle = "rgba(255,244,105,0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Orange anther
        ctx.save();

        ctx.translate(x, y);
        ctx.rotate(angle);

        ctx.beginPath();

        ctx.ellipse(
            0,
            0,
            13,
            5,
            0,
            0,
            TAU
        );

        ctx.fillStyle = "#ed8c08";
        ctx.fill();

        ctx.strokeStyle = "#ffbc34";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();
    }

    // Flower center
    const center = ctx.createRadialGradient(
        0, 0, 2,
        0, 0, size * 0.13
    );

    center.addColorStop(0, "#fff27b");
    center.addColorStop(0.5, "#e3b51b");
    center.addColorStop(1, "#a66c0c");

    ctx.beginPath();
    ctx.arc(0, 0, size * 0.13, 0, TAU);
    ctx.fillStyle = center;
    ctx.fill();

    ctx.restore();
}

// ----------------------------------
// COMPLETE LILY
// ----------------------------------

function drawFlower(flower, time) {
    const age = time - flower.delay;

    const bloom = smooth(0, flower.duration, age);

    if (age < 0) return;

    ctx.save();

    ctx.translate(flower.x, flower.y);

    const wind = Math.sin(time * 0.0006 + flower.seed) * 0.012;

    ctx.rotate(flower.rotation + wind);

    const size = flower.size;

    ctx.scale(size / 200, size / 200);

    // Six overlapping petals
    const petals = [
        {angle: -90, length: 205, width: 65},
        {angle: -27, length: 185, width: 68},
        {angle: 34, length: 195, width: 68},
        {angle: 92, length: 210, width: 70},
        {angle: 151, length: 190, width: 67},
        {angle: 210, length: 180, width: 68}
    ];

    petals.forEach((p, i) => {
        const petalProgress = smooth(
            i * 0.09,
            0.55 + i * 0.09,
            bloom
        );

        drawPetal(
            p.length,
            p.width,
            p.angle * Math.PI / 180,
            flower.seed + i * 100,
            petalProgress,
            time
        );
    });

    drawStamens(
        115,
        bloom,
        time,
        flower.seed
    );

    ctx.restore();
}

// ----------------------------------
// LEAVES
// ----------------------------------

function drawLeaf(x, y, length, rotation, seed, time) {
    ctx.save();

    ctx.translate(x, y);

    ctx.rotate(
        rotation + Math.sin(time * 0.0005 + seed) * 0.015
    );

    ctx.beginPath();

    ctx.moveTo(0, 0);

    ctx.bezierCurveTo(
        -length * 0.55,
        -length * 0.35,
        -length * 0.42,
        -length * 0.85,
        0,
        -length
    );

    ctx.bezierCurveTo(
        length * 0.42,
        -length * 0.85,
        length * 0.55,
        -length * 0.35,
        0,
        0
    );

    const gradient = ctx.createLinearGradient(
        -length * 0.3,
        0,
        length * 0.3,
        -length
    );

    gradient.addColorStop(0, "#102411");
    gradient.addColorStop(0.4, "#315c1c");
    gradient.addColorStop(0.75, "#79912a");
    gradient.addColorStop(1, "#b0a83a");

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.strokeStyle = "rgba(180,190,90,0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Leaf central vein
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -length);

    ctx.strokeStyle = "rgba(205,200,100,0.6)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Side veins
    for (let i = 1; i < 9; i++) {
        const t = i / 10;
        const yy = -length * t;

        const leafWidth = length * 0.3 * Math.sin(t * Math.PI);

        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(0, yy);
            ctx.lineTo(side * leafWidth, yy - 25);

            ctx.strokeStyle = "rgba(200,205,100,0.2)";
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    ctx.restore();
}

// ----------------------------------
// STEMS
// ----------------------------------

function drawStem(x, y, length) {
    const gradient = ctx.createLinearGradient(
        x, y, x + 20, y + length
    );

    gradient.addColorStop(0, "#6c842b");
    gradient.addColorStop(0.5, "#28481d");
    gradient.addColorStop(1, "#111d12");

    ctx.beginPath();

    ctx.moveTo(x, y);

    ctx.bezierCurveTo(
        x + 30,
        y + length * 0.3,
        x - 35,
        y + length * 0.7,
        x + 10,
        y + length
    );

    ctx.strokeStyle = gradient;
    ctx.lineWidth = 12;
    ctx.stroke();
}

// ----------------------------------
// FLOWER ARRANGEMENT
// ----------------------------------

const flowers = [
    {
        x: 570,
        y: 570,
        size: 330,
        rotation: 0.08,
        delay: 500,
        duration: 4000,
        seed: 21
    },
    {
        x: 310,
        y: 330,
        size: 245,
        rotation: -0.2,
        delay: 1800,
        duration: 3800,
        seed: 54
    },
    {
        x: 320,
        y: 1130,
        size: 265,
        rotation: 0.3,
        delay: 3000,
        duration: 4000,
        seed: 87
    }
];

// ----------------------------------
// BACKGROUND PARTICLE LINES
// ----------------------------------

function drawBackground(time) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, VW, VH);

    for (let i = 0; i < 240; i++) {
        const x = random(i + 10) * VW;
        const y = random(i + 500) * VH;

        const length = 15 + random(i + 900) * 90;

        const alpha = 0.025 + random(i + 400) * 0.035;

        ctx.strokeStyle = `rgba(220,220,220,${alpha})`;
        ctx.lineWidth = 0.5;

        ctx.beginPath();

        ctx.moveTo(x, y);

        ctx.lineTo(
            x + length,
            y + Math.sin(time * 0.001 + i) * 2
        );

        ctx.stroke();
    }
}

// ----------------------------------
// COMPLETE SCENE
// ----------------------------------

function drawScene(time) {
    ctx.clearRect(0, 0, VW, VH);

    drawBackground(time);

    // Leaves and stems behind the flowers
    drawStem(460, 600, 750);
    drawStem(270, 500, 850);

    drawLeaf(460, 960, 340, 0.75, 10, time);
    drawLeaf(300, 1050, 330, -0.7, 20, time);
    drawLeaf(490, 780, 290, 0.85, 30, time);
    drawLeaf(190, 800, 300, -0.85, 40, time);

    // Draw flowers
    flowers.forEach(flower => {
        drawFlower(flower, time);
    });

    // Soft dark edges
    const vignette = ctx.createRadialGradient(
        VW / 2,
        VH / 2,
        250,
        VW / 2,
        VH / 2,
        950
    );

    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,0.48)");

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VW, VH);
}

// ----------------------------------
// ANIMATION LOOP
// ----------------------------------

function animate(now) {
    if (paused) return;

    const elapsed = now - startTime;

    drawScene(elapsed);

    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

// ----------------------------------
// REPLAY BUTTON
// ----------------------------------

replayButton.addEventListener("click", () => {
    startTime = performance.now();
    paused = false;
    requestAnimationFrame(animate);
});

// ----------------------------------
// SPACEBAR PAUSE / RESUME
// ----------------------------------

document.addEventListener("keydown", event => {
    if (event.code !== "Space") return;

    event.preventDefault();

    if (!paused) {
        paused = true;
    } else {
        paused = false;
        requestAnimationFrame(animate);
    }
});
