// Slime Mold Simulation
// Agent-based trail following model inspired by Physarum

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Simulation parameters
const config = {
    numAgents: 25000,
    sensorAngle: 30,      // degrees
    sensorDist: 9,
    rotationAngle: 45,    // degrees
    stepSize: 1,
    depositAmount: 5,
    diffuseRate: 0.5,
    decayRate: 0.98,
    preset: 'circle',
    colorTheme: 'plasma'
};

// Color themes
const colorThemes = {
    plasma: (v) => {
        const t = v / 255;
        const r = Math.floor(255 * (0.5 + 0.5 * Math.sin(Math.PI * (t * 2 - 0.5))));
        const g = Math.floor(255 * (0.5 + 0.5 * Math.sin(Math.PI * (t * 2 - 1.0))));
        const b = Math.floor(255 * (0.5 + 0.5 * Math.sin(Math.PI * (t * 2 + 0.5))));
        return [r, g, b];
    },
    green: (v) => {
        const t = v / 255;
        return [
            Math.floor(20 * t),
            Math.floor(255 * t),
            Math.floor(100 * t)
        ];
    },
    ocean: (v) => {
        const t = v / 255;
        return [
            Math.floor(30 * t),
            Math.floor(150 * t),
            Math.floor(255 * t)
        ];
    },
    fire: (v) => {
        const t = v / 255;
        return [
            Math.floor(255 * Math.min(1, t * 2)),
            Math.floor(255 * Math.max(0, t * 2 - 0.5)),
            Math.floor(50 * t)
        ];
    }
};

let width, height;
let trailMap;
let trailMapNext;
let agents = [];
let imageData;
let lastTime = 0;
let frameCount = 0;
let fps = 0;

// Initialize canvas size
function initCanvas() {
    const container = canvas.parentElement;
    const maxWidth = Math.min(container.clientWidth - 20, 600);
    const aspectRatio = 4 / 3;

    width = Math.floor(maxWidth);
    height = Math.floor(width / aspectRatio);

    canvas.width = width;
    canvas.height = height;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    trailMap = new Float32Array(width * height);
    trailMapNext = new Float32Array(width * height);
    imageData = ctx.createImageData(width, height);
}

// Agent class
class Agent {
    constructor(x, y, angle) {
        this.x = x;
        this.y = y;
        this.angle = angle;
    }
}

// Initialize agents based on preset
function initAgents() {
    agents = [];
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * 0.35;

    for (let i = 0; i < config.numAgents; i++) {
        let x, y, angle;

        switch (config.preset) {
            case 'circle':
                const theta = Math.random() * Math.PI * 2;
                const r = radius * (0.8 + Math.random() * 0.2);
                x = centerX + Math.cos(theta) * r;
                y = centerY + Math.sin(theta) * r;
                // Point towards center with some randomness
                angle = Math.atan2(centerY - y, centerX - x) + (Math.random() - 0.5) * 0.5;
                break;

            case 'random':
                x = Math.random() * width;
                y = Math.random() * height;
                angle = Math.random() * Math.PI * 2;
                break;

            case 'grid':
                const cols = Math.ceil(Math.sqrt(config.numAgents * (width / height)));
                const rows = Math.ceil(config.numAgents / cols);
                const col = i % cols;
                const row = Math.floor(i / cols);
                x = (col + 0.5) * (width / cols);
                y = (row + 0.5) * (height / rows);
                angle = Math.random() * Math.PI * 2;
                break;
        }

        agents.push(new Agent(x, y, angle));
    }
}

// Clear trail map
function clearTrailMap() {
    trailMap.fill(0);
    trailMapNext.fill(0);
}

// Sense chemical concentration at sensor position
function sense(agent, sensorAngleOffset) {
    const sensorAngleRad = (config.sensorAngle * Math.PI) / 180;
    const angle = agent.angle + sensorAngleOffset * sensorAngleRad;

    const sensorX = Math.floor(agent.x + Math.cos(angle) * config.sensorDist);
    const sensorY = Math.floor(agent.y + Math.sin(angle) * config.sensorDist);

    // Boundary check
    if (sensorX < 0 || sensorX >= width || sensorY < 0 || sensorY >= height) {
        return 0;
    }

    return trailMap[sensorY * width + sensorX];
}

// Update single agent
function updateAgent(agent) {
    const rotAngleRad = (config.rotationAngle * Math.PI) / 180;

    // Sense forward, left, and right
    const weightForward = sense(agent, 0);
    const weightLeft = sense(agent, -1);
    const weightRight = sense(agent, 1);

    // Decide rotation
    if (weightForward > weightLeft && weightForward > weightRight) {
        // Keep going forward
    } else if (weightForward < weightLeft && weightForward < weightRight) {
        // Random turn
        agent.angle += (Math.random() - 0.5) * 2 * rotAngleRad;
    } else if (weightRight > weightLeft) {
        // Turn right
        agent.angle += rotAngleRad * (0.5 + Math.random() * 0.5);
    } else if (weightLeft > weightRight) {
        // Turn left
        agent.angle -= rotAngleRad * (0.5 + Math.random() * 0.5);
    }

    // Move forward
    agent.x += Math.cos(agent.angle) * config.stepSize;
    agent.y += Math.sin(agent.angle) * config.stepSize;

    // Boundary handling - wrap around
    if (agent.x < 0) agent.x += width;
    if (agent.x >= width) agent.x -= width;
    if (agent.y < 0) agent.y += height;
    if (agent.y >= height) agent.y -= height;

    // Deposit trail
    const ix = Math.floor(agent.x);
    const iy = Math.floor(agent.y);
    if (ix >= 0 && ix < width && iy >= 0 && iy < height) {
        const idx = iy * width + ix;
        trailMap[idx] = Math.min(255, trailMap[idx] + config.depositAmount);
    }
}

// Diffuse and decay trail map
function processTrailMap() {
    const diffuse = config.diffuseRate;
    const decay = config.decayRate;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = y * width + x;

            // 3x3 box blur for diffusion
            let sum = 0;
            let count = 0;

            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const nx = x + dx;
                    const ny = y + dy;

                    if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                        sum += trailMap[ny * width + nx];
                        count++;
                    }
                }
            }

            // Blend original with blurred
            const blurred = sum / count;
            const original = trailMap[idx];
            const mixed = original * (1 - diffuse) + blurred * diffuse;

            // Apply decay
            trailMapNext[idx] = mixed * decay;
        }
    }

    // Swap buffers
    const temp = trailMap;
    trailMap = trailMapNext;
    trailMapNext = temp;
}

// Render trail map to canvas
function render() {
    const colorFunc = colorThemes[config.colorTheme];
    const data = imageData.data;

    for (let i = 0; i < width * height; i++) {
        const value = Math.min(255, trailMap[i]);
        const [r, g, b] = colorFunc(value);

        const idx = i * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
    }

    ctx.putImageData(imageData, 0, 0);
}

// Main simulation loop
function simulate(timestamp) {
    // Update FPS
    frameCount++;
    if (timestamp - lastTime >= 1000) {
        fps = frameCount;
        frameCount = 0;
        lastTime = timestamp;
        document.getElementById('fps').textContent = `FPS: ${fps}`;
    }

    // Update all agents
    for (const agent of agents) {
        updateAgent(agent);
    }

    // Process trail diffusion and decay
    processTrailMap();

    // Render
    render();

    requestAnimationFrame(simulate);
}

// Reset simulation
function reset() {
    clearTrailMap();
    initAgents();
    document.getElementById('agentCount').textContent = `Agents: ${agents.length.toLocaleString()}`;
}

// Randomize parameters
function randomize() {
    config.sensorAngle = 10 + Math.random() * 80;
    config.sensorDist = 3 + Math.random() * 27;
    config.diffuseRate = Math.random();
    config.decayRate = 0.9 + Math.random() * 0.1;

    updateSliders();
    reset();
}

// Update slider displays
function updateSliders() {
    document.getElementById('sensorAngle').value = config.sensorAngle;
    document.getElementById('sensorAngleVal').textContent = `${Math.round(config.sensorAngle)}°`;

    document.getElementById('sensorDist').value = config.sensorDist;
    document.getElementById('sensorDistVal').textContent = Math.round(config.sensorDist);

    document.getElementById('diffuseRate').value = config.diffuseRate * 100;
    document.getElementById('diffuseRateVal').textContent = config.diffuseRate.toFixed(2);

    document.getElementById('decayRate').value = config.decayRate * 100;
    document.getElementById('decayRateVal').textContent = config.decayRate.toFixed(2);
}

// Setup event listeners
function setupControls() {
    // Sensor Angle
    document.getElementById('sensorAngle').addEventListener('input', (e) => {
        config.sensorAngle = parseFloat(e.target.value);
        document.getElementById('sensorAngleVal').textContent = `${Math.round(config.sensorAngle)}°`;
    });

    // Sensor Distance
    document.getElementById('sensorDist').addEventListener('input', (e) => {
        config.sensorDist = parseFloat(e.target.value);
        document.getElementById('sensorDistVal').textContent = Math.round(config.sensorDist);
    });

    // Diffuse Rate
    document.getElementById('diffuseRate').addEventListener('input', (e) => {
        config.diffuseRate = parseFloat(e.target.value) / 100;
        document.getElementById('diffuseRateVal').textContent = config.diffuseRate.toFixed(2);
    });

    // Decay Rate
    document.getElementById('decayRate').addEventListener('input', (e) => {
        config.decayRate = parseFloat(e.target.value) / 100;
        document.getElementById('decayRateVal').textContent = config.decayRate.toFixed(2);
    });

    // Preset selection
    document.getElementById('preset').addEventListener('change', (e) => {
        config.preset = e.target.value;
        reset();
    });

    // Color theme
    document.getElementById('colorTheme').addEventListener('change', (e) => {
        config.colorTheme = e.target.value;
    });

    // Randomize button
    document.getElementById('randomize').addEventListener('click', randomize);

    // Reset button
    document.getElementById('reset').addEventListener('click', reset);
}

// Initialize and start
function init() {
    initCanvas();
    setupControls();
    reset();
    requestAnimationFrame(simulate);
}

// Handle window resize
window.addEventListener('resize', () => {
    initCanvas();
    reset();
});

// Start when DOM is ready
document.addEventListener('DOMContentLoaded', init);
