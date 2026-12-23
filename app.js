const timerDisplay = document.getElementById("timer-display");
const startPauseBtn = document.getElementById("start-pause-btn");
const resetBtn = document.getElementById("reset-btn");
const modeButtons = document.querySelectorAll(".mode-btn");

const sessionCountEl = document.getElementById("session-count");
const resetStatsBtn = document.getElementById("reset-stats-btn");

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");

const MODE_LABELS = {
    focus: "Focus",
    short: "Short Break",
    long: "Long Break",
};

let currentMode = "focus";
let defaultTime = 1500;
let timeLeft = defaultTime;
let isRunning = false;
let timerInterval = null;

let completedSessions = Number(localStorage.getItem("completedSessions")) || 0;
let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

function playBeep() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain()
        osc.type = "sine";
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
    } catch {

    }
}

function formatTime(seconds) {
    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    return `${mins}:${secs}`;
}

function updateTimerUI() {
    const formatted = formatTime(timeLeft);
    timerDisplay.textContent = formatted;
    document.title = `${formatted} - ${MODE_LABELS[currentMode]}`;
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    isRunning = false;
    startPauseBtn.textContent = "Start";
}

function toggleTimer() {
    if (isRunning) {
        stopTimer();
        return;
    }

    isRunning = true;
    startPauseBtn.textContent = "Pause";

    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerUI();

        if (timeLeft <= 0) {
            stopTimer();
            playBeep();

            if (currentMode === "focus") {
                completedSessions++;
                localStorage.setItem("completedSessions", completedSessions);
                sessionCountEl.textContent = completedSessions;
            }

            alert('${MODE_LABELS[currentMode]} session complete!');
            timeLeft = defaultTime;
            updateTimerUI();
        }
    }, 1000);
}

function switchMode(btn) {
    stopTimer();

    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    currentMode = btn.dataset.mode;
    defaultTime = Number(btn.dataset.time);
    timeLeft = defaultTime;

    document.body.classList.remove("mode-short", "mode-long");
    if (currentMode === "short") document.body.classList.add("mode-short");
    if (currentMode === "long") document.body.classList.add("mode-long");

    updateTimerUI();
}

function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
}

function renderTasks() {
    taskList.innerHTML = "";

    if (tasks.length === 0) {
        const empty = document.createElement("li");
        empty.className = "empty-state";
        empty.textContent = "No study tasks yet. Add one above!";
        taskList.appendChild(empty);
        return;
    }

    tasks.forEach((task) => {
        const li = document.createElement("li");
        li.className = `task-item${task.completed ? " completed" : ""}`;

        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;
        checkbox.addEventListener("change", () => {
            task.completed = checkbox.checked;
            saveTasks();
            renderTasks();
        });

        const span = document.createElement("span");
        span.textContent = task.text;

        label.appendChild(checkbox);
        label.appendChild(span);

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.setAttribute("aria-label", "Delete task");
        deleteBtn.textContent = "x";
        deleteBtn.addEventListener("click", () => {
            tasks = tasks.filter((t) => t.id !== task.id);
            saveTasks();
            renderTasks();
        });

        li.appendChild(label);
        li.appendChild(deleteBtn);
        taskList.appendChild(li);
    });
}

    startPauseBtn.addEventListener("click", toggleTimer);

    resetBtn.addEventListener("click", () => {
        stopTimer();
        timeLeft = defaultTime;
        updateTimerUI();
    });

    modeButtons.forEach((btn) => {
        btn.addEventListener("click", () => switchMode(btn));
    });

    resetStatsBtn.addEventListener("click", () => {
        completedSessions = 0;
        localStorage.setItem("completedSessions", 0);
        sessionCountEl.textContent = 0;
    });

    taskForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = taskInput.value.trim();
        if (!text) return;

        tasks.unshift({
            id: Date.now(),
            text,
            completed: false,
        });

        saveTasks();
        renderTasks();
        taskInput.value = "";
        taskInput.focus();
    });

    sessionCountEl.textContent = completedSessions;
    updateTimerUI();
    renderTasks();
