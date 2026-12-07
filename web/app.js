/**
 * Whatsit UI Controller
 * Connects the botanical field-notebook & desk-robot interface to PlannerEngine (dsa.js).
 * Everyday views stay 100% intuitive and jargon-free; an optional Presenter
 * View (Ctrl+Shift+D or Profile Menu) remains tucked away for demos.
 */

let engine = null;
let appState = null;
let currentView = "overview";

// Focus Timer (25-minute Pomodoro study control)
let timerSecondsLeft = 25 * 60;
let timerInterval = null;

// Interactive Mascot State Override (cycles on click)
let mascotManualIndex = -1;
let mascotRecentWinUntil = 0;

const MASCOT_STATES = [
  { src: "./assets/whatsit-wave.png",  alt: "Whatsit waving",     caption: "Ready when you are" },
  { src: "./assets/whatsit-wink.png",  alt: "Whatsit winking",    caption: "Making steady progress" },
  { src: "./assets/whatsit-think.png", alt: "Whatsit focusing",   caption: "Thinking things through" }
];

const FRIENDLY_URGENCY = {
  CRITICAL: "Top priority",
  HIGH:     "Due soon",
  MEDIUM:   "Upcoming",
  LOW:      "Light"
};

const SVG_ICONS = {
  sun:   `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
  moon:  `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
  check: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
  close: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  clock: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  arrow: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`
};

const ANIMAL_FIGURES = [
  {
    id: "fox",
    label: "Fox",
    svg: `<svg class="avatar-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M12 12 L24 22 L40 22 L52 12 L50 34 C50 45 42 52 32 52 C22 52 14 45 14 34 Z" fill="#E37A3E" stroke="#3B2316" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M16 17 L22 23 L17 27 Z M48 17 L42 23 L47 27 Z" fill="#2B1C16"/>
      <path d="M14 35 C20 35 26 40 32 51 C38 40 44 35 50 35 C49 45 41 52 32 52 C23 52 15 45 14 35 Z" fill="#FAF4EA"/>
      <circle cx="24" cy="32" r="2.6" fill="#231915"/>
      <circle cx="40" cy="32" r="2.6" fill="#231915"/>
      <polygon points="29,40 35,40 32,44" fill="#231915"/>
    </svg>`
  },
  {
    id: "owl",
    label: "Owl",
    svg: `<svg class="avatar-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M16 14 L23 20 C26 18 38 18 41 20 L48 14 L49 34 C49 46 42 53 32 53 C22 53 15 46 15 34 Z" fill="#8C735B" stroke="#2D241C" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="24" cy="30" r="8" fill="#F6EFE2" stroke="#2D241C" stroke-width="1.8"/>
      <circle cx="40" cy="30" r="8" fill="#F6EFE2" stroke="#2D241C" stroke-width="1.8"/>
      <circle cx="24.5" cy="30" r="3.2" fill="#231B15"/>
      <circle cx="39.5" cy="30" r="3.2" fill="#231B15"/>
      <polygon points="29,34 35,34 32,40" fill="#E2A43B" stroke="#2D241C" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M23 45 C27 42 37 42 41 45" stroke="#F6EFE2" stroke-width="2" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: "cat",
    label: "Cat",
    svg: `<svg class="avatar-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M15 13 L24 22 C28 20 36 20 40 22 L49 13 L49 35 C49 46 42 52 32 52 C22 52 15 46 15 35 Z" fill="#F1C78C" stroke="#34261B" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M18 18 L22 23 L18 26 Z M46 18 L42 23 L46 26 Z" fill="#E7938C"/>
      <circle cx="24.5" cy="32" r="2.5" fill="#271E17"/>
      <circle cx="39.5" cy="32" r="2.5" fill="#271E17"/>
      <polygon points="30,36 34,36 32,39" fill="#D97272"/>
      <path d="M28 41 Q32 44 36 41" stroke="#34261B" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M10 34 L19 35 M10 38 L19 38 M45 35 L54 34 M45 38 L54 38" stroke="#34261B" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: "bear",
    label: "Bear",
    svg: `<svg class="avatar-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="17" cy="20" r="7" fill="#9D6B49" stroke="#2D1D14" stroke-width="2.2"/>
      <circle cx="47" cy="20" r="7" fill="#9D6B49" stroke="#2D1D14" stroke-width="2.2"/>
      <circle cx="17" cy="20" r="3.4" fill="#D9B08C"/>
      <circle cx="47" cy="20" r="3.4" fill="#D9B08C"/>
      <rect x="14" y="18" width="36" height="34" rx="17" fill="#9D6B49" stroke="#2D1D14" stroke-width="2.2"/>
      <ellipse cx="32" cy="39" rx="10" ry="7.5" fill="#EED9C4"/>
      <circle cx="24" cy="31" r="2.5" fill="#241811"/>
      <circle cx="40" cy="31" r="2.5" fill="#241811"/>
      <ellipse cx="32" cy="36.5" rx="3.4" ry="2.4" fill="#2D1D14"/>
      <path d="M29 41 Q32 44 35 41" stroke="#2D1D14" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: "rabbit",
    label: "Rabbit",
    svg: `<svg class="avatar-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <ellipse cx="23" cy="18" rx="5.5" ry="13" fill="#EAE6E1" stroke="#332E2B" stroke-width="2"/>
      <ellipse cx="41" cy="18" rx="5.5" ry="13" fill="#EAE6E1" stroke="#332E2B" stroke-width="2"/>
      <ellipse cx="23" cy="18" rx="2.5" ry="8" fill="#EFA8B2"/>
      <ellipse cx="41" cy="18" rx="2.5" ry="8" fill="#EFA8B2"/>
      <circle cx="32" cy="38" r="16" fill="#EAE6E1" stroke="#332E2B" stroke-width="2.2"/>
      <circle cx="26" cy="36" r="2.4" fill="#2B2523"/>
      <circle cx="38" cy="36" r="2.4" fill="#2B2523"/>
      <circle cx="22" cy="40" r="2.6" fill="#F2B4BC" opacity="0.7"/>
      <circle cx="42" cy="40" r="2.6" fill="#F2B4BC" opacity="0.7"/>
      <polygon points="30,40 34,40 32,42.5" fill="#DE7685"/>
      <path d="M29 44 Q32 46.5 35 44" stroke="#332E2B" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: "frog",
    label: "Frog",
    svg: `<svg class="avatar-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="21" cy="22" r="7.5" fill="#77B87B" stroke="#1E3821" stroke-width="2.2"/>
      <circle cx="43" cy="22" r="7.5" fill="#77B87B" stroke="#1E3821" stroke-width="2.2"/>
      <ellipse cx="32" cy="37" rx="19" ry="14" fill="#77B87B" stroke="#1E3821" stroke-width="2.2"/>
      <circle cx="21" cy="22" r="4.2" fill="#FFFFFF"/>
      <circle cx="43" cy="22" r="4.2" fill="#FFFFFF"/>
      <circle cx="21.5" cy="22" r="2.2" fill="#182419"/>
      <circle cx="42.5" cy="22" r="2.2" fill="#182419"/>
      <circle cx="19" cy="38" r="3" fill="#EFA29D" opacity="0.75"/>
      <circle cx="45" cy="38" r="3" fill="#EFA29D" opacity="0.75"/>
      <path d="M23 39 Q32 46 41 39" stroke="#1E3821" stroke-width="2" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: "dog",
    label: "Dog",
    svg: `<svg class="avatar-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M14 22 C10 26 9 36 14 39 L19 30 Z" fill="#A66D3F" stroke="#2F1E12" stroke-width="2" stroke-linejoin="round"/>
      <path d="M50 22 C54 26 55 36 50 39 L45 30 Z" fill="#A66D3F" stroke="#2F1E12" stroke-width="2" stroke-linejoin="round"/>
      <rect x="15" y="17" width="34" height="35" rx="16" fill="#E1A86B" stroke="#2F1E12" stroke-width="2.2"/>
      <ellipse cx="32" cy="40" rx="10.5" ry="8" fill="#FAF0E2"/>
      <circle cx="25" cy="31" r="2.5" fill="#261A12"/>
      <circle cx="39" cy="31" r="2.5" fill="#261A12"/>
      <ellipse cx="32" cy="37" rx="3.4" ry="2.4" fill="#261A12"/>
      <path d="M28 42 Q32 46 36 42" stroke="#2F1E12" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: "panda",
    label: "Panda",
    svg: `<svg class="avatar-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="17" cy="19" r="6.5" fill="#252826" stroke="#151716" stroke-width="2"/>
      <circle cx="47" cy="19" r="6.5" fill="#252826" stroke="#151716" stroke-width="2"/>
      <circle cx="32" cy="35" r="17" fill="#F5F7F4" stroke="#252826" stroke-width="2.2"/>
      <ellipse cx="24" cy="33" rx="5" ry="6.2" transform="rotate(-14 24 33)" fill="#252826"/>
      <ellipse cx="40" cy="33" rx="5" ry="6.2" transform="rotate(14 40 33)" fill="#252826"/>
      <circle cx="24.5" cy="32.5" r="2" fill="#FFFFFF"/>
      <circle cx="39.5" cy="32.5" r="2" fill="#FFFFFF"/>
      <ellipse cx="32" cy="39.5" rx="3" ry="2" fill="#252826"/>
      <path d="M29 43 Q32 45.5 35 43" stroke="#252826" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`
  }
];

let signinAvatarCtrl = null;
let editAvatarCtrl = null;

// ==================== ENGINE BRIDGE ====================

async function api(path, method = "GET", body = {}) {
  if (!engine) engine = new PlannerEngine();

  if (path === "/api/state") return engine.buildSnapshot();
  if (path === "/api/auth/login") return engine.signIn(body);
  if (path === "/api/auth/profile") return engine.updateProfile(body);
  if (path === "/api/auth/schedule-step") return engine.saveScheduleStep(body.semester, body.skipped);
  if (path === "/api/auth/complete-onboarding") return engine.completeOnboarding();
  if (path === "/api/auth/semester") return engine.updateSemester(body.semester);
  if (path === "/api/auth/logout") return engine.logout();
  if (path === "/api/reset-demo") return engine.resetDemoData();

  if (path === "/api/assignments/add") return engine.addAssignment(body);
  if (path === "/api/assignments/remove") return engine.removeAssignment(body.code, body.actionType);
  if (path === "/api/assignments/extract-top") return engine.extractMostUrgent();
  if (path === "/api/assignments/undo") return engine.undoLastAssignmentAction();

  if (path.startsWith("/api/assignments/lookup")) {
    const query = path.split("?")[1] || "";
    const params = new URLSearchParams(query);
    return engine.lookupAssignmentByCode(params.get("code") || "");
  }

  if (path === "/api/schedule/add") return engine.addScheduleBlock(body);
  if (path === "/api/schedule/remove") return engine.removeScheduleBlock(body.id);
  if (path === "/api/schedule/load-samples") return engine.loadSampleClasses();

  if (path === "/api/curriculum/add-course") return engine.addCourse(body.code, body.name, body.passed);
  if (path === "/api/curriculum/add-edge") return engine.addPrerequisite(body.from, body.to);
  if (path === "/api/curriculum/toggle-passed") return engine.toggleCoursePassed(body.code);
  if (path === "/api/curriculum/run-topo") return engine.runTopologicalSortTrace();

  if (path === "/api/backlog/enqueue") return engine.enqueueBacklog(body.title, body.category);
  if (path === "/api/backlog/dequeue") return engine.dequeueBacklog();

  throw new Error(`Unknown action: ${method} ${path}`);
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function toast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(6px)";
    setTimeout(() => el.remove(), 220);
  }, 3000);
}

// ==================== SUBTLE COMPLETION FEEDBACK ====================

function initFireflies() {
  // Intentionally quiet surface — no ambient looping particles
}

function spawnCelebrationParticles() {
  // Kept clean so the winking Whatsit mascot carries the launch screen
}

const MASCOT_DOODLES = {
  wave:  `<svg viewBox="0 0 44 44" fill="none"><path class="draw-stroke" d="M10 28 C 14 14, 24 10, 34 14 M 18 34 C 22 24, 30 22, 36 24"/></svg>`,
  wink:  `<svg viewBox="0 0 44 44" fill="none"><path class="draw-stroke" d="M22 6 24 17 34 11 27 20 38 24 27 26 31 37 22 29 14 37 17 26 6 24 17 20 10 11 20 17Z"/></svg>`,
  think: `<svg viewBox="0 0 44 44" fill="none"><path class="draw-stroke" d="M12 32 C 16 20, 28 20, 26 28 C 24 34, 16 30, 19 22 C 22 14, 34 12, 34 20 C 34 26, 26 26, 28 18"/></svg>`
};

const POP_DOODLE_PATHS = [
  `<path d="M12 3 13.5 9.5 19.5 6.5 15 11.5 21 14 14.5 15 17 21 12 16 7 21 9.5 15 3 14 9 11.5 4.5 6.5 10.5 9.5Z"/>`,
  `<path d="M4 13 C 8 17, 10 19, 11 19 C 14 13, 17 8, 21 5"/>`,
  `<path d="M5 17 C 7 8, 14 7, 13 13 C 12 18, 8 15, 11 11 C 14 7, 20 9, 19 15"/>`,
  `<path d="M5 5 L 19 19 M 19 5 L 5 19"/>`,
  `<path d="M4 14 C 8 8, 12 18, 16 10 C 18 7, 20 11, 21 12"/>`,
  `<path d="M12 5 C 18 5, 20 10, 19 15 C 17 20, 9 20, 6 15 C 3 10, 7 5, 13 6"/>`
];

function triggerSparkleBurst(clientX, clientY) {
  const layer = document.getElementById("burst-layer");
  if (!layer) return;
  const x = clientX || window.innerWidth / 2;
  const y = clientY || window.innerHeight / 2;

  for (let i = 0; i < 6; i++) {
    const el = document.createElement("div");
    el.className = `doodle-pop${i % 2 === 1 ? " alt" : ""}`;
    const angle = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.45;
    const dist = 34 + Math.random() * 26;
    const rot = Math.round((Math.random() - 0.5) * 52);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
    el.style.setProperty("--ty", `${Math.sin(angle) * dist}px`);
    el.style.setProperty("--rot", `${rot}deg`);
    el.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${POP_DOODLE_PATHS[i % POP_DOODLE_PATHS.length]}</svg>`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 600);
  }
}

function animateTaskScratchOut(evt) {
  if (!evt || !evt.target) return Promise.resolve();
  const card = evt.target.closest(".task-card");
  if (!card) return Promise.resolve();
  card.classList.add("is-completing");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "scratch-out-svg");
  svg.setAttribute("viewBox", "0 0 400 80");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.innerHTML = `<path d="M12 42 C 96 34, 210 48, 386 38 M 28 48 C 130 40, 260 44, 372 44"/>`;
  card.appendChild(svg);
  return new Promise(resolve => setTimeout(resolve, 260));
}

function replayDrawStrokes(container) {
  if (!container) return;
  container.querySelectorAll(".draw-stroke").forEach(path => {
    path.style.animation = "none";
    // Force reflow so the SVG pen-draw replays cleanly once
    void path.getBoundingClientRect();
    path.style.animation = "";
  });
}

// ==================== THEME TOGGLE ====================

function initTheme() {
  const saved = localStorage.getItem("whatsit-theme") || localStorage.getItem("classmate-theme") || "dark";
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("whatsit-theme", theme);
  document.querySelectorAll(".theme-icon").forEach(el => {
    el.innerHTML = theme === "dark" ? SVG_ICONS.sun : SVG_ICONS.moon;
  });
}

function toggleTheme() {
  const curr = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(curr === "dark" ? "light" : "dark");
}

// ==================== WHATSIT MASCOT MOOD SYNC ====================

let lastMascotMoodKey = "";

function syncDashboardMascot(forceDoodle = false) {
  const img = document.getElementById("dashboard-mascot-img");
  const cap = document.getElementById("dashboard-mascot-caption");
  const doodleBox = document.getElementById("mascot-mood-doodle");
  if (!img || !cap) return;

  let chosen;
  let moodKey = "wave";
  if (mascotManualIndex >= 0) {
    const idx = mascotManualIndex % MASCOT_STATES.length;
    chosen = MASCOT_STATES[idx];
    moodKey = idx === 0 ? "wave" : (idx === 1 ? "wink" : "think");
  } else if (timerInterval) {
    chosen = { src: "./assets/whatsit-think.png", alt: "Whatsit focusing", caption: "Focus session active" };
    moodKey = "think";
  } else if (Date.now() < mascotRecentWinUntil) {
    chosen = { src: "./assets/whatsit-wink.png", alt: "Whatsit winking", caption: "Task checked off" };
    moodKey = "wink";
  } else if (appState && appState.deadlineHeap && appState.deadlineHeap.size === 0) {
    chosen = { src: "./assets/whatsit-wink.png", alt: "Whatsit winking", caption: "All caught up" };
    moodKey = "wink";
  } else {
    chosen = { src: "./assets/whatsit-wave.png", alt: "Whatsit waving", caption: "Ready when you are" };
    moodKey = "wave";
  }

  if (img.getAttribute("src") !== chosen.src) {
    img.setAttribute("src", chosen.src);
    img.setAttribute("alt", chosen.alt);
  }
  cap.textContent = chosen.caption;

  if (doodleBox && (forceDoodle || moodKey !== lastMascotMoodKey)) {
    lastMascotMoodKey = moodKey;
    doodleBox.innerHTML = MASCOT_DOODLES[moodKey] || MASCOT_DOODLES.wave;
  }
}

// ==================== FOCUS STUDY TIMER ====================

function renderFocusTimer() {
  const mins = String(Math.floor(timerSecondsLeft / 60)).padStart(2, "0");
  const secs = String(timerSecondsLeft % 60).padStart(2, "0");
  document.getElementById("timer-display").textContent = `${mins}:${secs}`;
  const btn = document.getElementById("focus-timer-btn");
  const lbl = document.getElementById("timer-label");
  btn.classList.toggle("running", Boolean(timerInterval));
  lbl.textContent = timerInterval ? "Focusing" : "Focus";
  syncDashboardMascot();
}

function toggleFocusTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    renderFocusTimer();
    toast("Focus timer paused", "info");
    return;
  }
  mascotManualIndex = -1;
  timerInterval = setInterval(() => {
    timerSecondsLeft--;
    if (timerSecondsLeft <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerSecondsLeft = 25 * 60;
      mascotRecentWinUntil = Date.now() + 8000;
      triggerSparkleBurst(window.innerWidth / 2, 90);
      toast("25-minute focus session complete", "success");
    }
    renderFocusTimer();
  }, 1000);
  renderFocusTimer();
  toast("Focus timer started", "success");
}

function resetFocusTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerSecondsLeft = 25 * 60;
  renderFocusTimer();
  toast("Focus timer reset to 25:00", "info");
}

// ==================== ROUTING & ONBOARDING ====================

function getAnimalFigure(id) {
  return ANIMAL_FIGURES.find(a => a.id === id) || ANIMAL_FIGURES[0];
}

function renderAvatarHtml(prof = {}) {
  if (prof.avatarType === "photo" && prof.avatarPhoto) {
    return `<img src="${escapeHtml(prof.avatarPhoto)}" alt="${escapeHtml(prof.name || "Student")} photo" class="avatar-img" />`;
  }
  const animal = getAnimalFigure(prof.avatarAnimal);
  return animal.svg;
}

function formatProgramYear(prof = {}) {
  return [prof.program, prof.yearLevel].filter(Boolean).join(" · ");
}

function resizeImageToDataUrl(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith("image/")) {
      reject(new Error("Please choose a valid image file (JPG, PNG, or WebP)."));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error("Image is too large. Please pick a file under 10 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format."));
      img.onload = () => {
        const size = Math.min(maxSize, Math.max(img.width, img.height, 128));
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function createAvatarController(prefix, onChange) {
  const state = {
    avatarType: "animal",
    avatarAnimal: "fox",
    avatarPhoto: ""
  };

  const modeAnimalBtn = document.getElementById(`${prefix}-mode-animal`);
  const modePhotoBtn = document.getElementById(`${prefix}-mode-photo`);
  const animalPanel = document.getElementById(`${prefix}-animal-panel`);
  const photoPanel = document.getElementById(`${prefix}-photo-panel`);
  const animalGrid = document.getElementById(`${prefix}-animal-grid`);
  const photoInput = document.getElementById(`${prefix}-photo-input`);
  const photoThumb = document.getElementById(`${prefix}-photo-thumb`);
  const photoStatus = document.getElementById(`${prefix}-photo-status`);
  const photoClearBtn = document.getElementById(`${prefix}-photo-clear`);

  function render() {
    const isPhotoMode = state.avatarType === "photo";
    modeAnimalBtn.classList.toggle("active", !isPhotoMode);
    modePhotoBtn.classList.toggle("active", isPhotoMode);
    animalPanel.classList.toggle("hidden", isPhotoMode);
    photoPanel.classList.toggle("hidden", !isPhotoMode);

    animalGrid.innerHTML = ANIMAL_FIGURES.map(animal => `
      <button
        type="button"
        class="animal-option${!isPhotoMode && state.avatarAnimal === animal.id ? " selected" : ""}"
        data-animal-id="${animal.id}"
        aria-pressed="${!isPhotoMode && state.avatarAnimal === animal.id}"
      >
        <span class="animal-option-svg">${animal.svg}</span>
        <span>${escapeHtml(animal.label)}</span>
      </button>
    `).join("");

    animalGrid.querySelectorAll(".animal-option").forEach(btn => {
      btn.addEventListener("click", () => {
        state.avatarType = "animal";
        state.avatarAnimal = btn.dataset.animalId;
        render();
        if (onChange) onChange({ ...state });
      });
    });

    if (state.avatarPhoto) {
      photoThumb.innerHTML = `<img src="${escapeHtml(state.avatarPhoto)}" alt="Uploaded photo preview" class="avatar-img" />`;
      photoStatus.textContent = "Photo ready. You can replace it or switch back to an animal figure.";
      photoClearBtn.classList.remove("hidden");
    } else {
      photoThumb.innerHTML = getAnimalFigure(state.avatarAnimal).svg;
      photoStatus.textContent = "Choose a JPG, PNG, or WebP picture from your device.";
      photoClearBtn.classList.add("hidden");
    }
  }

  modeAnimalBtn.addEventListener("click", () => {
    state.avatarType = "animal";
    render();
    if (onChange) onChange({ ...state });
  });

  modePhotoBtn.addEventListener("click", () => {
    state.avatarType = "photo";
    render();
    if (onChange) onChange({ ...state });
  });

  photoInput.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      state.avatarPhoto = dataUrl;
      state.avatarType = "photo";
      render();
      if (onChange) onChange({ ...state });
      toast("Photo loaded into profile", "success");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      photoInput.value = "";
    }
  });

  photoClearBtn.addEventListener("click", () => {
    state.avatarPhoto = "";
    state.avatarType = "animal";
    render();
    if (onChange) onChange({ ...state });
    toast("Switched back to animal figure", "info");
  });

  render();

  return {
    getState: () => ({
      avatarType: state.avatarType === "photo" && state.avatarPhoto ? "photo" : "animal",
      avatarAnimal: state.avatarAnimal,
      avatarPhoto: state.avatarPhoto
    }),
    setState: (next = {}) => {
      state.avatarPhoto = typeof next.avatarPhoto === "string" ? next.avatarPhoto : "";
      state.avatarAnimal = next.avatarAnimal || "fox";
      state.avatarType = next.avatarType === "photo" && state.avatarPhoto ? "photo" : "animal";
      render();
      if (onChange) onChange({ ...state });
    }
  };
}

function updateSigninPreview() {
  const avatarState = signinAvatarCtrl ? signinAvatarCtrl.getState() : { avatarType: "animal", avatarAnimal: "fox", avatarPhoto: "" };
  const name = document.getElementById("signin-name").value.trim();
  const studentNumber = document.getElementById("signin-student-number").value.trim();
  const program = document.getElementById("signin-program").value.trim();
  const yearLevel = document.getElementById("signin-year").value.trim();
  const email = document.getElementById("signin-email").value.trim();

  document.getElementById("preview-avatar").innerHTML = renderAvatarHtml({ ...avatarState, name });
  document.getElementById("preview-name").textContent = name || "Your Name";
  document.getElementById("preview-student-number").textContent = studentNumber ? `ID: ${studentNumber}` : "ID: —";
  document.getElementById("preview-program-year").textContent = formatProgramYear({ program, yearLevel }) || "Program & Year Level";
  document.getElementById("preview-email").textContent = email || "No email added";
}

function syncSigninFormFromProfile(prof = {}) {
  document.getElementById("signin-name").value = prof.name || "";
  document.getElementById("signin-student-number").value = prof.studentNumber || "";
  document.getElementById("signin-program").value = prof.program || "";
  document.getElementById("signin-year").value = prof.yearLevel || "";
  document.getElementById("signin-email").value = prof.email || "";
  document.getElementById("signin-bio").value = prof.bio || "";
  if (signinAvatarCtrl) {
    signinAvatarCtrl.setState(prof);
  }
  updateSigninPreview();
}

function syncEditPreview() {
  if (!editAvatarCtrl) return;
  const avatarState = editAvatarCtrl.getState();
  const name = document.getElementById("edit-name").value.trim();
  const studentNumber = document.getElementById("edit-student-number").value.trim();
  document.getElementById("edit-avatar-preview").innerHTML = renderAvatarHtml({ ...avatarState, name });
  document.getElementById("edit-preview-name").textContent = name || "Student";
  document.getElementById("edit-preview-id").textContent = studentNumber ? `ID: ${studentNumber}` : "ID: —";
}

window.openProfileModal = function openProfileModal() {
  const prof = appState?.profile || {};
  document.getElementById("edit-name").value = prof.name || "";
  document.getElementById("edit-student-number").value = prof.studentNumber || "";
  document.getElementById("edit-program").value = prof.program || "";
  document.getElementById("edit-year").value = prof.yearLevel || "";
  document.getElementById("edit-email").value = prof.email || "";
  document.getElementById("edit-bio").value = prof.bio || "";
  if (editAvatarCtrl) {
    editAvatarCtrl.setState(prof);
  }
  syncEditPreview();
  document.getElementById("profile-modal").classList.remove("hidden");
}

function closeProfileModal() {
  document.getElementById("profile-modal").classList.add("hidden");
}

function syncShellVisibility() {
  const prof = appState.profile;
  const onboardShell = document.getElementById("onboarding-shell");
  const appShell = document.getElementById("app-shell");
  const stepSignIn = document.getElementById("step-signin");
  const stepSchedule = document.getElementById("step-schedule");
  const stepReady = document.getElementById("step-ready");

  stepSignIn.classList.add("hidden");
  stepSchedule.classList.add("hidden");
  stepReady.classList.add("hidden");

  if (!prof.loggedIn) {
    onboardShell.classList.remove("hidden");
    appShell.classList.add("hidden");
    stepSignIn.classList.remove("hidden");
    updateSigninPreview();
    const nameInput = document.getElementById("signin-name");
    if (nameInput) nameInput.focus();
    return;
  }

  if (!prof.scheduleStepCompleted) {
    onboardShell.classList.remove("hidden");
    appShell.classList.add("hidden");
    stepSchedule.classList.remove("hidden");
    document.getElementById("setup-student-name").textContent = prof.name;
    const setupPill = document.getElementById("setup-profile-pill");
    if (setupPill) {
      setupPill.innerHTML = `
        <span class="avatar">${renderAvatarHtml(prof)}</span>
        <span><strong>${escapeHtml(prof.studentNumber || "No ID")}</strong>${formatProgramYear(prof) ? ` · ${escapeHtml(formatProgramYear(prof))}` : ""}</span>
      `;
    }
    const semInput = document.getElementById("setup-semester");
    if (prof.semester && !semInput.value) semInput.value = prof.semester;
    renderSetupClassList();
    return;
  }

  if (!prof.onboardingCompleted) {
    onboardShell.classList.remove("hidden");
    appShell.classList.add("hidden");
    stepReady.classList.remove("hidden");
    document.getElementById("ready-student-name").textContent = prof.name;
    const readyBadge = document.getElementById("ready-profile-badge");
    if (readyBadge) {
      const meta = [prof.studentNumber ? `ID: ${prof.studentNumber}` : "", formatProgramYear(prof), prof.email].filter(Boolean).join(" · ");
      readyBadge.innerHTML = `
        <span class="avatar avatar-md">${renderAvatarHtml(prof)}</span>
        <span class="ready-profile-meta">
          <strong>${escapeHtml(prof.name)}</strong>
          <span>${escapeHtml(meta || "Student profile active")}</span>
        </span>
      `;
    }
    const classCount = appState.schedule.classCount || 0;
    document.getElementById("ready-subtext").textContent = classCount > 0
      ? `Saved ${classCount} class block${classCount === 1 ? "" : "s"} for ${prof.semester || "this semester"}. Your deadlines and roadmap are lined up.`
      : `Class setup was skipped for now. You can add subjects anytime from the Classes tab in the dock.`;
    spawnCelebrationParticles();
    return;
  }

  onboardShell.classList.add("hidden");
  appShell.classList.remove("hidden");
  renderDashboard();
}

function renderSetupClassList() {
  const classes = (appState.schedule.allBlocks || []).filter(b => b.type === "CLASS");
  document.getElementById("setup-class-count").textContent = classes.length;
  const list = document.getElementById("setup-class-list");
  if (!classes.length) {
    list.innerHTML = `<div class="empty-mini">No classes added yet. Add one on the left or skip for now.</div>`;
    return;
  }
  list.innerHTML = classes.map(b => `
    <div class="setup-class-pill">
      <div>
        <strong>${escapeHtml(b.title)}</strong> ${b.subject ? `<code>${escapeHtml(b.subject)}</code>` : ""}
        <div style="font-size:12px;color:var(--text-muted);margin-top:2px">${escapeHtml(b.dayOfWeek)} · ${escapeHtml(b.timeRangeLabel)}${b.roomOrNote ? ` · ${escapeHtml(b.roomOrNote)}` : ""}</div>
      </div>
      <button class="btn btn-danger-soft btn-xs" aria-label="Remove class" onclick="removeBlock('${escapeHtml(b.id)}')">${SVG_ICONS.close}</button>
    </div>
  `).join("");
}

window.switchView = function (viewName) {
  currentView = viewName;
  document.querySelectorAll(".dock-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  document.querySelectorAll(".view-section").forEach(sec => {
    const active = sec.id === `view-${viewName}`;
    sec.classList.toggle("active", active);
    if (active) replayDrawStrokes(sec);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
};

// ==================== DASHBOARD RENDERING ====================

function renderEffortMeter(weight) {
  const filled = Math.max(1, Math.min(5, Math.round(weight / 2)));
  let pips = "";
  for (let i = 0; i < 5; i++) {
    pips += `<span class="effort-pip${i < filled ? " filled" : ""}"></span>`;
  }
  return `<span class="effort-meter" title="Effort ${weight}/10" aria-label="Effort ${weight} out of 10">${pips}</span>`;
}

function friendlyUrgencyLabel(level) {
  return FRIENDLY_URGENCY[level] || "Upcoming";
}

function renderDashboard() {
  const prof = appState.profile;
  const heap = appState.deadlineHeap;
  const undo = appState.undoStack;
  const sched = appState.schedule;
  const hash = appState.hashTable;
  const curr = appState.curriculum;
  const queue = appState.backlogQueue;

  // Profile & Header
  const avatarMarkup = renderAvatarHtml(prof);
  document.getElementById("topbar-name").textContent = prof.name;
  document.getElementById("topbar-avatar").innerHTML = avatarMarkup;
  document.getElementById("topbar-semester").textContent = prof.semester || "Student desk";
  document.getElementById("dropdown-avatar").innerHTML = avatarMarkup;
  document.getElementById("dropdown-name").textContent = prof.name;
  document.getElementById("dropdown-student-number").textContent = prof.studentNumber ? `ID: ${prof.studentNumber}` : "No student number";
  const personalMeta = formatProgramYear(prof) || prof.email || "Personal info not set";
  document.getElementById("dropdown-personal-meta").textContent = personalMeta;
  document.getElementById("dropdown-semester").textContent = prof.semester || "No semester set";

  document.getElementById("banner-name").textContent = prof.name;
  document.getElementById("banner-semester").textContent = prof.semester || "Current semester";

  const profileStrip = document.getElementById("overview-profile-strip");
  if (profileStrip) {
    const subParts = [formatProgramYear(prof), prof.email, prof.bio].filter(Boolean);
    profileStrip.innerHTML = `
      <div class="overview-profile-left">
        <span class="avatar avatar-md">${avatarMarkup}</span>
        <div class="overview-profile-meta">
          <span class="overview-profile-id tabular">Student No. ${escapeHtml(prof.studentNumber || "—")}</span>
          <span class="overview-profile-sub">${escapeHtml(subParts.join(" · ") || "Complete your personal info anytime")}</span>
        </div>
      </div>
      <button type="button" class="btn btn-ghost btn-xs" onclick="openProfileModal()">Edit profile</button>
    `;
  }

  // Dock badges & buttons
  document.getElementById("nav-heap-count").textContent = heap.size;
  document.getElementById("nav-queue-count").textContent = queue.size;
  document.getElementById("topbar-undo-count").textContent = undo.size;
  document.getElementById("topbar-undo-btn").disabled = undo.size === 0;
  document.getElementById("triage-undo-btn").disabled = undo.size === 0;
  document.getElementById("extract-top-btn").disabled = heap.size === 0;

  // Subtle prompt if user skipped class schedule
  const hasClasses = (sched.classCount || 0) > 0;
  document.getElementById("nav-classes-prompt").classList.toggle("hidden", hasClasses);
  document.getElementById("banner-add-classes-cta").classList.toggle("hidden", hasClasses);

  // KPI strip + Progress Ring
  document.getElementById("kpi-heap-size").textContent = heap.size;
  document.getElementById("kpi-undo-size").textContent = undo.size;
  document.getElementById("kpi-sched-size").textContent = sched.allBlocks.length;

  const totalCourses = curr.courses.length;
  const passedCount = curr.courses.filter(c => c.passed).length;
  document.getElementById("kpi-curr-progress").textContent = `${passedCount}/${totalCourses}`;

  const pct = totalCourses > 0 ? Math.round((passedCount / totalCourses) * 100) : 0;
  document.getElementById("ring-percent").textContent = `${pct}%`;
  const circumference = 251.2;
  document.getElementById("overview-progress-ring").style.strokeDashoffset =
    String(circumference - (pct / 100) * circumference);

  syncDashboardMascot();
  renderTopUrgentBanner(heap.topTask);
  renderTriageList("overview-triage-list", heap.sortedTasks.slice(0, 4));
  renderTriageList("triage-list", heap.sortedTasks);
  renderUndoHistory(undo.items);
  renderOverviewSchedule(sched.allBlocks);
  renderWeeklyTimeline(sched);
  renderClassesManager(sched.allBlocks, prof.semester);
  renderQuickSearchChips(heap.sortedTasks);
  renderCurriculumRoadmap(curr);
  renderBacklogQueue(queue.items);
  renderOptionalInspector(hash.occupiedBuckets);
}

function renderTopUrgentBanner(topTask) {
  const el = document.getElementById("overview-top-card");
  if (!topTask) {
    el.innerHTML = `<div class="empty-mini">No active assignments. Add one whenever you are ready.</div>`;
    return;
  }
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
      <span class="top-focus-pill">Focus first</span>
      <span class="urgency-badge urg-${topTask.urgencyLevel}">${friendlyUrgencyLabel(topTask.urgencyLevel)}</span>
    </div>
    <div style="font-weight:700;font-size:15px;line-height:20px;margin-bottom:6px">${escapeHtml(topTask.title)}</div>
    <div style="font-size:12px;color:var(--text-secondary);margin-bottom:12px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <code>${escapeHtml(topTask.code)}</code>
      <span>${escapeHtml(topTask.dueDateLabel)}</span>
      <span>Effort ${renderEffortMeter(topTask.weight)}</span>
    </div>
    <button class="btn btn-primary btn-xs" onclick="extractTopTask(event)">${SVG_ICONS.check}<span>Mark done</span></button>
  `;
}

function renderTriageList(containerId, tasks) {
  const el = document.getElementById(containerId);
  if (!tasks || !tasks.length) {
    el.innerHTML = `<div class="empty-mini">All caught up. No assignments waiting right now.</div>`;
    return;
  }
  el.innerHTML = tasks.map((t, idx) => `
    <div class="task-card ${idx === 0 ? "is-top" : ""}">
      <div class="task-main">
        <div class="task-top-row">
          ${idx === 0 ? `<span class="top-focus-pill">Next up</span>` : ""}
          <span class="code-tag" title="View full details" onclick="quickLookupCode('${escapeHtml(t.code)}')">${escapeHtml(t.code)}</span>
          <span class="urgency-badge urg-${t.urgencyLevel}">${friendlyUrgencyLabel(t.urgencyLevel)}</span>
          ${t.subject ? `<span class="task-subject-meta">${escapeHtml(t.subject)}</span>` : ""}
        </div>
        <div class="task-title">${escapeHtml(t.title)}</div>
        <div class="task-meta">
          <span style="display:inline-flex;align-items:center;gap:6px">${SVG_ICONS.clock} ${escapeHtml(t.dueDateLabel)}</span>
          <span>Effort ${renderEffortMeter(t.weight)}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="btn btn-secondary btn-xs" title="Mark completed" aria-label="Mark completed" onclick="removeAssignment('${escapeHtml(t.code)}','COMPLETED',event)">${SVG_ICONS.check}</button>
        <button class="btn btn-danger-soft btn-xs" title="Remove task" aria-label="Remove task" onclick="removeAssignment('${escapeHtml(t.code)}','DELETED',event)">${SVG_ICONS.close}</button>
      </div>
    </div>
  `).join("");
}

function renderUndoHistory(items) {
  const el = document.getElementById("undo-stack-visual");
  if (!items || !items.length) {
    el.innerHTML = `<div class="empty-mini">Nothing removed yet. Completed or deleted tasks appear here if you want them back.</div>`;
    return;
  }
  el.innerHTML = items.map((rec, idx) => `
    <div class="stack-frame ${idx === 0 ? "is-top" : ""}">
      <div>
        ${idx === 0 ? `<span class="top-pill">Most recent</span>` : ""}
        <strong>${escapeHtml(rec.assignment.title)}</strong>
        <div style="font-size:12px;color:var(--text-muted);margin-top:2px">${escapeHtml(rec.assignment.code)} · ${rec.actionType === "COMPLETED" ? "Completed" : "Removed"}</div>
      </div>
    </div>
  `).join("");
}

function renderOverviewSchedule(blocks) {
  const el = document.getElementById("overview-schedule-list");
  if (!blocks || !blocks.length) {
    el.innerHTML = `<div class="empty-mini">No classes or study blocks yet. <button class="btn btn-ghost btn-xs" onclick="switchView('classes')">Add classes</button></div>`;
    return;
  }
  el.innerHTML = blocks.slice(0, 5).map(b => `
    <div class="compact-row">
      <div>
        <strong>${escapeHtml(b.title)}</strong>
        <span style="font-size:12px;color:var(--text-muted)"> · ${escapeHtml(b.dayOfWeek)}</span>
      </div>
      <code class="tabular">${escapeHtml(b.timeRangeLabel)}</code>
    </div>
  `).join("");
}

function renderWeeklyTimeline(sched) {
  const el = document.getElementById("weekly-timeline");
  const days = sched.daysOrder || [];
  const hasAny = (sched.allBlocks || []).length > 0;
  if (!hasAny) {
    el.innerHTML = `<div class="empty-mini">Your week is open. Plan a study block on the right or load sample classes.</div>`;
    return;
  }
  el.innerHTML = days.map(day => {
    const blocks = sched.byDay[day] || [];
    if (!blocks.length) return "";
    return `
      <div class="day-group">
        <div class="day-header">
          <span>${escapeHtml(day)}</span>
          <span class="day-count tabular">${blocks.length} session${blocks.length === 1 ? "" : "s"}</span>
        </div>
        <div class="day-slots">
          ${blocks.map(b => `
            <div class="slot-card type-${b.type}">
              <div>
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap">
                  <span class="slot-type-badge">${b.type === "CLASS" ? "Class" : "Study"}</span>
                  <strong>${escapeHtml(b.title)}</strong>
                  ${b.subject ? `<code>${escapeHtml(b.subject)}</code>` : ""}
                </div>
                <div style="font-size:12px;color:var(--text-muted)" class="tabular">
                  ${escapeHtml(b.timeRangeLabel)}${b.roomOrNote ? ` · ${escapeHtml(b.roomOrNote)}` : ""}
                </div>
              </div>
              <button class="btn btn-danger-soft btn-xs" aria-label="Remove session" onclick="removeBlock('${escapeHtml(b.id)}')">${SVG_ICONS.close}</button>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }).join("");
}

function renderClassesManager(allBlocks, semester) {
  document.getElementById("manage-semester-input").value = semester || "";
  const classes = (allBlocks || []).filter(b => b.type === "CLASS");
  const el = document.getElementById("enrolled-classes-list");
  if (!classes.length) {
    el.innerHTML = `<div class="empty-mini" style="grid-column:1/-1">No classes added yet. Add subjects on the right or load sample classes.</div>`;
    return;
  }
  el.innerHTML = classes.map(b => `
    <div class="slot-card type-CLASS" style="flex-direction:column;align-items:stretch">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span class="slot-type-badge">${escapeHtml(b.dayOfWeek)}</span>
        <button class="btn btn-danger-soft btn-xs" aria-label="Remove class" onclick="removeBlock('${escapeHtml(b.id)}')">${SVG_ICONS.close}</button>
      </div>
      <div style="font-weight:700;margin-top:6px">${escapeHtml(b.title)}</div>
      <div style="font-size:12px;color:var(--text-secondary)" class="tabular">
        ${b.subject ? `<code>${escapeHtml(b.subject)}</code> · ` : ""}${escapeHtml(b.timeRangeLabel)}
      </div>
      ${b.roomOrNote ? `<div style="font-size:12px;color:var(--text-muted)">${escapeHtml(b.roomOrNote)}</div>` : ""}
    </div>
  `).join("");
}

function renderQuickSearchChips(tasks) {
  const chipsEl = document.getElementById("quick-code-chips");
  if (!tasks || !tasks.length) {
    chipsEl.innerHTML = `<span style="font-size:12px;color:var(--text-muted)">No assignments saved yet</span>`;
    return;
  }
  chipsEl.innerHTML = tasks.map(t => `
    <button type="button" class="code-tag" onclick="runHashLookup('${escapeHtml(t.code)}')">
      ${escapeHtml(t.code)}
    </button>
  `).join("");
}

function renderCurriculumRoadmap(curr) {
  const seqEl = document.getElementById("topo-sequence-chips");
  seqEl.innerHTML = (curr.orderedCodes || []).map((code, idx) =>
    `${idx > 0 ? `<span class="topo-arrow">→</span>` : ""}<span class="topo-chip">${escapeHtml(code)}</span>`
  ).join("");

  const fromSel = document.getElementById("edge-from");
  const toSel = document.getElementById("edge-to");
  const optionsHtml = (curr.courses || []).map(c =>
    `<option value="${escapeHtml(c.code)}">${escapeHtml(c.code)} — ${escapeHtml(c.name)}</option>`
  ).join("");
  fromSel.innerHTML = optionsHtml;
  toSel.innerHTML = optionsHtml;
  if (curr.courses.length > 1) toSel.selectedIndex = 1;

  const tiersMap = new Map();
  for (const c of (curr.courses || [])) {
    const t = c.tier || 1;
    if (!tiersMap.has(t)) tiersMap.set(t, []);
    tiersMap.get(t).push(c);
  }
  const sortedTiers = [...tiersMap.keys()].sort((a, b) => a - b);

  const container = document.getElementById("dag-roadmap-tiers");
  container.innerHTML = sortedTiers.map(tierNum => `
    <div class="tier-col">
      <div class="tier-title">Stage ${tierNum}</div>
      ${tiersMap.get(tierNum).map(c => {
        const statusClass = c.passed ? "passed" : (c.unlocked ? "unlocked" : "locked");
        const badgeClass = c.passed ? "st-passed" : (c.unlocked ? "st-unlocked" : "st-locked");
        const badgeText = c.passed ? "Passed" : (c.unlocked ? "Ready" : "Locked");
        return `
          <div class="course-card ${statusClass}" onclick="toggleCoursePassed('${escapeHtml(c.code)}', event)">
            <div class="course-head">
              <code>${escapeHtml(c.code)}</code>
              <span class="course-status ${badgeClass}">${badgeText}</span>
            </div>
            <div class="course-name">${escapeHtml(c.name)}</div>
            <div class="course-edges">
              ${c.prerequisites.length ? `<div>Needs: <strong>${c.prerequisites.map(escapeHtml).join(", ")}</strong></div>` : `<div>Foundation course</div>`}
              ${c.unlocks.length ? `<div>Unlocks: <strong>${c.unlocks.map(escapeHtml).join(", ")}</strong></div>` : `<div>Capstone subject</div>`}
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `).join("");
}

function renderBacklogQueue(items) {
  const overviewEl = document.getElementById("overview-backlog-list");
  const fullEl = document.getElementById("backlog-queue-visual");
  document.getElementById("backlog-dequeue-btn").disabled = !items.length;
  document.getElementById("overview-dequeue-btn").disabled = !items.length;

  if (!items.length) {
    const emptyMsg = `<div class="empty-mini">Your Someday list is clear. Save small errands here whenever they come up.</div>`;
    overviewEl.innerHTML = emptyMsg;
    fullEl.innerHTML = emptyMsg;
    return;
  }

  overviewEl.innerHTML = items.slice(0, 3).map((item, idx) => `
    <div class="compact-row">
      <span>${idx === 0 ? `<span class="queue-pos" style="margin-right:8px">Next</span>` : ""}${escapeHtml(item.title)}</span>
      <span style="font-size:12px;color:var(--text-muted)">${escapeHtml(item.category)}</span>
    </div>
  `).join("");

  fullEl.innerHTML = items.map((item, idx) => `
    <div class="queue-card ${idx === 0 ? "is-front" : ""}">
      <div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
          <span class="queue-pos">${idx === 0 ? "Up next" : `#${idx + 1} in line`}</span>
          <span style="font-size:12px;color:var(--text-muted)">${escapeHtml(item.category)}</span>
        </div>
        <div style="font-weight:700">${escapeHtml(item.title)}</div>
      </div>
      ${idx === 0 ? `<span style="font-size:12px;color:var(--accent-ink)">Next in line</span>` : ""}
    </div>
  `).join("");
}

// ==================== OPTIONAL PRESENTER VIEW (HIDDEN BY DEFAULT) ====================

function renderOptionalInspector(occupiedBuckets) {
  const feedEl = document.getElementById("defense-log-feed");
  const logs = appState.defenseLog || [];
  if (!logs.length) {
    feedEl.innerHTML = `<div class="empty-mini">Perform actions in Whatsit to inspect live internal traces here.</div>`;
  } else {
    feedEl.innerHTML = logs.map(ev => `
      <div class="trace-card">
        <div class="trace-head">
          <span class="trace-mod">${escapeHtml(ev.module)}</span>
          <code>${escapeHtml(ev.complexity)}</code>
        </div>
        <div class="trace-title">${escapeHtml(ev.title)}</div>
        <ul class="trace-steps">
          ${(ev.steps || []).map(s => `<li>${escapeHtml(s)}</li>`).join("")}
        </ul>
      </div>
    `).join("");
  }

  const bucketsEl = document.getElementById("hash-buckets-list");
  if (bucketsEl) {
    bucketsEl.innerHTML = (occupiedBuckets || []).length
      ? occupiedBuckets.map(b => `
          <div class="bucket-row">
            <span class="bucket-idx tabular">Index [${b.index}]</span>
            <div>${b.codes.map(c => `<span class="code-tag" onclick="quickLookupCode('${escapeHtml(c)}')">${escapeHtml(c)}</span>`).join(" → ")}</div>
          </div>
        `).join("")
      : `<div class="empty-mini">No entries indexed yet.</div>`;
  }

  renderHeapTreeSvg(appState.deadlineHeap.heapArray || []);
}

function renderHeapTreeSvg(heapArray) {
  const wrap = document.getElementById("heap-tree-svg-wrap");
  const arrBar = document.getElementById("heap-array-bar");
  if (!wrap || !arrBar) return;

  if (!heapArray.length) {
    wrap.innerHTML = `<div class="empty-mini">No tasks in priority tree.</div>`;
    arrBar.innerHTML = "";
    return;
  }

  const width = 360;
  const levelH = 68;
  const depth = Math.floor(Math.log2(heapArray.length)) + 1;
  const height = Math.max(96, depth * levelH + 28);

  const coords = heapArray.map((_, i) => {
    const level = Math.floor(Math.log2(i + 1));
    const levelStart = Math.pow(2, level) - 1;
    const posInLevel = i - levelStart;
    const slots = Math.pow(2, level);
    return { x: ((posInLevel + 0.5) / slots) * width, y: 32 + level * levelH };
  });

  let edgesSvg = "";
  for (let i = 1; i < heapArray.length; i++) {
    const p = Math.floor((i - 1) / 2);
    edgesSvg += `<line x1="${coords[p].x}" y1="${coords[p].y}" x2="${coords[i].x}" y2="${coords[i].y}" stroke="rgba(130,185,135,0.4)" stroke-width="1.5" />`;
  }

  let nodesSvg = "";
  heapArray.forEach((node, i) => {
    const { x, y } = coords[i];
    const fill = i === 0 ? "#2e5438" : "#18211c";
    const stroke = i === 0 ? "#d8b263" : "#82b987";
    nodesSvg += `
      <g>
        <circle cx="${x}" cy="${y}" r="22" fill="${fill}" stroke="${stroke}" stroke-width="1.8" />
        <text x="${x}" y="${y - 2}" text-anchor="middle" fill="#edf2eb" font-size="9" font-weight="700" font-family="'JMH Typewriter', monospace">${escapeHtml(node.code.slice(0, 7))}</text>
        <text x="${x}" y="${y + 10}" text-anchor="middle" fill="#d8b263" font-size="8.5" font-family="'JMH Typewriter', monospace">${node.priorityScore}</text>
        <text x="${x + 19}" y="${y - 16}" fill="#a5b2a7" font-size="8" font-family="'JMH Typewriter', monospace">[${i}]</text>
      </g>
    `;
  });

  wrap.innerHTML = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}">${edgesSvg}${nodesSvg}</svg>`;
  arrBar.innerHTML = heapArray.map((n, i) => `
    <div class="heap-cell tabular">[${i}] <strong>${escapeHtml(n.code)}</strong> (${n.priorityScore})</div>
  `).join("");
}

// ==================== USER ACTIONS ====================

window.extractTopTask = async function (evt) {
  try {
    const data = await api("/api/assignments/extract-top", "POST");
    appState = data;
    mascotManualIndex = -1;
    mascotRecentWinUntil = Date.now() + 6000;
    if (evt) triggerSparkleBurst(evt.clientX, evt.clientY);
    renderDashboard();
    toast(`Completed "${data.extracted.title}" — use Undo anytime to restore`, "success");
  } catch (e) { toast(e.message, "error"); }
};

window.removeAssignment = async function (code, actionType, evt) {
  try {
    if (actionType === "COMPLETED") {
      if (evt) triggerSparkleBurst(evt.clientX, evt.clientY);
      await animateTaskScratchOut(evt);
    }
    appState = await api("/api/assignments/remove", "POST", { code, actionType });
    if (actionType === "COMPLETED") {
      mascotManualIndex = -1;
      mascotRecentWinUntil = Date.now() + 6000;
    }
    renderDashboard();
    toast(
      actionType === "COMPLETED"
        ? `Checked off "${code}" — available in Undo`
        : `Removed "${code}" — available in Undo`,
      actionType === "COMPLETED" ? "success" : "info"
    );
  } catch (e) { toast(e.message, "error"); }
};

async function undoLastAction() {
  try {
    const data = await api("/api/assignments/undo", "POST");
    appState = data;
    renderDashboard();
    toast(`Restored "${data.restored.title}"`, "success");
  } catch (e) { toast(e.message, "error"); }
}

window.removeBlock = async function (id) {
  try {
    appState = await api("/api/schedule/remove", "POST", { id });
    if (appState.profile.onboardingCompleted) renderDashboard();
    else renderSetupClassList();
    toast("Session removed from schedule", "info");
  } catch (e) { toast(e.message, "error"); }
};

window.quickLookupCode = function (code) {
  switchView("lookup");
  document.getElementById("lookup-page-input").value = code;
  runHashLookup(code);
};

window.runHashLookup = async function (code) {
  try {
    const res = await api(`/api/assignments/lookup?code=${encodeURIComponent(code)}`);
    appState.defenseLog = res.defenseLog || appState.defenseLog;
    renderOptionalInspector(appState.hashTable.occupiedBuckets);

    const card = document.getElementById("lookup-result-card");
    if (res.found) {
      const a = res.assignment;
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
          <span class="code-tag">${escapeHtml(a.code)}</span>
          <span class="urgency-badge urg-${a.urgencyLevel}">${friendlyUrgencyLabel(a.urgencyLevel)}</span>
        </div>
        <h4 style="margin:0 0 8px;font-family:var(--font-display);font-weight:400;font-size:24px;line-height:1.15">${escapeHtml(a.title)}</h4>
        <div style="font-size:12px;color:var(--text-secondary);margin-bottom:16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <span>Subject: <strong>${escapeHtml(a.subject || "General")}</strong></span>
          <span>Due: <strong>${escapeHtml(a.dueDateLabel)}</strong></span>
          <span>Effort ${renderEffortMeter(a.weight)}</span>
        </div>
        <div style="padding:14px 16px;border-radius:var(--radius-control);background:var(--surface);border:1px solid var(--border);font-size:13px;line-height:20px">
          <strong style="display:block;margin-bottom:4px;color:var(--accent-ink)">Instructions and notes</strong>
          ${escapeHtml(a.instructions || "No additional instructions saved for this assignment.")}
        </div>
      `;
    } else {
      card.innerHTML = `
        <div style="color:var(--danger);font-weight:700;margin-bottom:4px">No assignment found for "${escapeHtml(code)}"</div>
        <div style="font-size:13px;color:var(--text-secondary)">Check the assignment code or select one of your saved codes above.</div>
      `;
    }
  } catch (e) { toast(e.message, "error"); }
};

window.toggleCoursePassed = async function (code, evt) {
  try {
    const wasPassed = appState.curriculum.courses.find(c => c.code === code)?.passed;
    appState = await api("/api/curriculum/toggle-passed", "POST", { code });
    if (!wasPassed) {
      mascotManualIndex = -1;
      mascotRecentWinUntil = Date.now() + 5000;
      if (evt) triggerSparkleBurst(evt.clientX, evt.clientY);
    }
    renderDashboard();
    toast(!wasPassed ? `Marked ${code} as passed` : `Marked ${code} as in progress`, "success");
  } catch (e) { toast(e.message, "error"); }
};

async function handleScheduleBook(payload, isOnboarding = false) {
  try {
    const res = await api("/api/schedule/add", "POST", payload);
    appState = res;
    if (res.conflict) {
      const cb = res.conflictingBlock;
      toast(`Overlaps with "${cb.title}" (${cb.timeRangeLabel})`, "error");
      if (!isOnboarding) {
        const banner = document.getElementById("conflict-alert-banner");
        document.getElementById("conflict-banner-msg").innerHTML =
          `Your requested session <strong>${escapeHtml(res.candidate.title)}</strong> (${escapeHtml(res.candidate.dayOfWeek)}, ${escapeHtml(res.candidate.timeRangeLabel)}) overlaps with <strong>${escapeHtml(cb.title)}</strong> (${escapeHtml(cb.timeRangeLabel)}). Choose a different time slot.`;
        banner.classList.remove("hidden");
        renderDashboard();
      }
      return false;
    } else {
      if (!isOnboarding) {
        document.getElementById("conflict-alert-banner").classList.add("hidden");
        renderDashboard();
      } else {
        renderSetupClassList();
      }
      toast(`Added "${res.addedBlock.title}" on ${res.addedBlock.dayOfWeek}`, "success");
      return true;
    }
  } catch (e) {
    toast(e.message, "error");
    return false;
  }
}

async function dequeueBacklog(evt) {
  try {
    const res = await api("/api/backlog/dequeue", "POST");
    appState = res;
    if (evt) triggerSparkleBurst(evt.clientX, evt.clientY);
    renderDashboard();
    toast(`Picked next task: "${res.dequeued.title}"`, "success");
  } catch (e) { toast(e.message, "error"); }
}

// ==================== EVENT WIRING ====================

function wireEvents() {
  document.getElementById("theme-toggle-btn").addEventListener("click", toggleTheme);
  document.getElementById("onboarding-theme-btn").addEventListener("click", toggleTheme);

  // Interactive Whatsit Mascot Mood Switch + Corner Doodle Replay
  const mascotWrap = document.getElementById("dashboard-mascot-wrap");
  if (mascotWrap) {
    mascotWrap.addEventListener("click", () => {
      mascotManualIndex = (mascotManualIndex + 1) % MASCOT_STATES.length;
      syncDashboardMascot(true);
    });
  }

  // Focus Timer
  const timerBtn = document.getElementById("focus-timer-btn");
  timerBtn.addEventListener("click", toggleFocusTimer);
  timerBtn.addEventListener("dblclick", resetFocusTimer);

  // Profile Dropdown
  const profBtn = document.getElementById("profile-menu-btn");
  const profDrop = document.getElementById("profile-dropdown");
  profBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = !profDrop.classList.toggle("hidden");
    profBtn.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", () => {
    profDrop.classList.add("hidden");
    profBtn.setAttribute("aria-expanded", "false");
  });
  document.getElementById("dropdown-profile-btn").addEventListener("click", () => openProfileModal());
  document.getElementById("dropdown-classes-btn").addEventListener("click", () => switchView("classes"));

  // Avatar Controllers (Sign-In Profiling & Edit Profile Modal)
  signinAvatarCtrl = createAvatarController("signin", updateSigninPreview);
  editAvatarCtrl = createAvatarController("edit", syncEditPreview);

  ["signin-name", "signin-student-number", "signin-program", "signin-year", "signin-email", "signin-bio"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", updateSigninPreview);
    if (el && el.tagName === "SELECT") el.addEventListener("change", updateSigninPreview);
  });

  ["edit-name", "edit-student-number"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", syncEditPreview);
  });

  // Edit Profile Modal Controls
  document.getElementById("profile-modal-close").addEventListener("click", closeProfileModal);
  document.getElementById("profile-modal-cancel").addEventListener("click", closeProfileModal);
  document.getElementById("profile-modal").addEventListener("click", (e) => {
    if (e.target.id === "profile-modal") closeProfileModal();
  });
  document.getElementById("edit-profile-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const avatar = editAvatarCtrl.getState();
    const payload = {
      name: document.getElementById("edit-name").value.trim(),
      studentNumber: document.getElementById("edit-student-number").value.trim(),
      program: document.getElementById("edit-program").value.trim(),
      yearLevel: document.getElementById("edit-year").value,
      email: document.getElementById("edit-email").value.trim(),
      bio: document.getElementById("edit-bio").value.trim(),
      ...avatar
    };
    try {
      appState = await api("/api/auth/profile", "POST", payload);
      closeProfileModal();
      renderDashboard();
      toast("Student profile updated", "success");
    } catch (err) { toast(err.message, "error"); }
  });

  // Onboarding Step 1 (Profiling Sign-In)
  document.getElementById("signin-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const avatar = signinAvatarCtrl.getState();
    if (avatar.avatarType === "photo" && !avatar.avatarPhoto) {
      toast("Upload a photo or switch to an animal figure.", "error");
      return;
    }
    const payload = {
      name: document.getElementById("signin-name").value.trim(),
      studentNumber: document.getElementById("signin-student-number").value.trim(),
      program: document.getElementById("signin-program").value.trim(),
      yearLevel: document.getElementById("signin-year").value,
      email: document.getElementById("signin-email").value.trim(),
      bio: document.getElementById("signin-bio").value.trim(),
      ...avatar
    };
    if (!payload.name || !payload.studentNumber) {
      toast("Please enter your full name and student number.", "error");
      return;
    }
    try {
      appState = await api("/api/auth/login", "POST", payload);
      syncShellVisibility();
    } catch (err) { toast(err.message, "error"); }
  });

  // Onboarding Step 2
  document.getElementById("setup-class-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await handleScheduleBook({
      title: document.getElementById("setup-class-title").value,
      subject: document.getElementById("setup-class-code").value,
      dayOfWeek: document.getElementById("setup-class-day").value,
      startTime: document.getElementById("setup-class-start").value,
      endTime: document.getElementById("setup-class-end").value,
      roomOrNote: document.getElementById("setup-class-room").value,
      type: "CLASS"
    }, true);
    if (ok) {
      document.getElementById("setup-class-title").value = "";
      document.getElementById("setup-class-code").value = "";
      document.getElementById("setup-class-room").value = "";
    }
  });

  document.getElementById("setup-load-samples").addEventListener("click", async () => {
    appState = await api("/api/schedule/load-samples", "POST");
    if (!document.getElementById("setup-semester").value) {
      document.getElementById("setup-semester").value = appState.profile.semester || "1st Semester 2026-2027";
    }
    renderSetupClassList();
    toast("Sample classes loaded", "success");
  });

  document.getElementById("setup-skip-btn").addEventListener("click", async () => {
    const semester = document.getElementById("setup-semester").value.trim();
    appState = await api("/api/auth/schedule-step", "POST", { semester, skipped: true });
    syncShellVisibility();
  });

  document.getElementById("setup-continue-btn").addEventListener("click", async () => {
    const semester = document.getElementById("setup-semester").value.trim();
    appState = await api("/api/auth/schedule-step", "POST", { semester, skipped: false });
    syncShellVisibility();
  });

  // Onboarding Step 3
  document.getElementById("begin-journey-btn").addEventListener("click", async (e) => {
    triggerSparkleBurst(e.clientX, e.clientY);
    appState = await api("/api/auth/complete-onboarding", "POST");
    syncShellVisibility();
    toast(`Desk ready for ${appState.profile.name}`, "success");
  });

  // Floating Dock & Jump Buttons (including keyboard activation)
  document.querySelectorAll(".dock-item").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });
  document.querySelectorAll("[data-jump]").forEach(el => {
    el.addEventListener("click", () => switchView(el.dataset.jump));
    if (el.getAttribute("role") === "button") {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          switchView(el.dataset.jump);
        }
      });
    }
  });

  // Logout & Reset
  document.getElementById("logout-btn").addEventListener("click", async () => {
    appState = await api("/api/auth/logout", "POST");
    syncSigninFormFromProfile({});
    document.getElementById("defense-drawer").classList.remove("open");
    syncShellVisibility();
    toast("Signed out", "info");
  });

  document.getElementById("reset-demo-btn").addEventListener("click", async () => {
    appState = await api("/api/reset-demo", "POST");
    renderDashboard();
    toast("Starter sample data restored", "success");
  });

  // Live Friendly Priority Preview
  const updatePriorityPreview = () => {
    const days = Math.max(0, parseInt(document.getElementById("asgn-days").value || "0", 10));
    const weight = Math.max(1, parseInt(document.getElementById("asgn-weight").value || "1", 10));
    document.getElementById("asgn-weight-val").textContent = weight;
    const eff = days === 0 ? 0.25 : days;
    const score = eff / weight;
    let level = "LOW";
    if (score <= 0.5) level = "CRITICAL";
    else if (score <= 1.0) level = "HIGH";
    else if (score <= 2.5) level = "MEDIUM";
    const badge = document.getElementById("asgn-urgency-preview");
    badge.className = `urgency-badge urg-${level}`;
    badge.textContent = friendlyUrgencyLabel(level);
  };
  document.getElementById("asgn-days").addEventListener("input", updatePriorityPreview);
  document.getElementById("asgn-weight").addEventListener("input", updatePriorityPreview);
  updatePriorityPreview();

  // Add Assignment
  document.getElementById("add-assignment-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      appState = await api("/api/assignments/add", "POST", {
        code: document.getElementById("asgn-code").value,
        subject: document.getElementById("asgn-subject").value,
        title: document.getElementById("asgn-title").value,
        instructions: document.getElementById("asgn-instructions").value,
        daysUntilDue: parseInt(document.getElementById("asgn-days").value, 10),
        weight: parseInt(document.getElementById("asgn-weight").value, 10)
      });
      e.target.reset();
      document.getElementById("asgn-days").value = 5;
      document.getElementById("asgn-weight").value = 7;
      updatePriorityPreview();
      renderDashboard();
      toast("Assignment added and prioritized", "success");
    } catch (err) { toast(err.message, "error"); }
  });

  document.getElementById("extract-top-btn").addEventListener("click", (e) => window.extractTopTask(e));
  document.getElementById("topbar-undo-btn").addEventListener("click", undoLastAction);
  document.getElementById("triage-undo-btn").addEventListener("click", undoLastAction);

  // Quick Search
  document.getElementById("global-hash-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const code = document.getElementById("global-hash-input").value.trim();
    if (!code) return;
    window.quickLookupCode(code);
  });

  document.getElementById("lookup-page-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const code = document.getElementById("lookup-page-input").value.trim();
    if (!code) return;
    window.runHashLookup(code);
  });

  // Study Planner & Class Schedule
  document.getElementById("add-study-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await handleScheduleBook({
      title: document.getElementById("study-title").value,
      subject: document.getElementById("study-subject").value,
      dayOfWeek: document.getElementById("study-day").value,
      startTime: document.getElementById("study-start").value,
      endTime: document.getElementById("study-end").value,
      roomOrNote: document.getElementById("study-note").value,
      type: "STUDY"
    }, false);
    if (ok) document.getElementById("study-title").value = "";
  });

  document.getElementById("close-conflict-banner").addEventListener("click", () => {
    document.getElementById("conflict-alert-banner").classList.add("hidden");
  });

  document.getElementById("add-class-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await handleScheduleBook({
      title: document.getElementById("cls-title").value,
      subject: document.getElementById("cls-code").value,
      dayOfWeek: document.getElementById("cls-day").value,
      startTime: document.getElementById("cls-start").value,
      endTime: document.getElementById("cls-end").value,
      roomOrNote: document.getElementById("cls-room").value,
      type: "CLASS"
    }, false);
    if (ok) {
      document.getElementById("cls-title").value = "";
      document.getElementById("cls-code").value = "";
      document.getElementById("cls-room").value = "";
    }
  });

  document.getElementById("semester-update-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    appState = await api("/api/auth/semester", "POST", {
      semester: document.getElementById("manage-semester-input").value
    });
    renderDashboard();
    toast("Semester updated", "success");
  });

  const loadSamples = async () => {
    appState = await api("/api/schedule/load-samples", "POST");
    renderDashboard();
    toast("Sample class schedule added", "success");
  };
  document.getElementById("sched-load-samples-btn").addEventListener("click", loadSamples);
  document.getElementById("classes-load-samples-btn").addEventListener("click", loadSamples);

  // Subject Roadmap
  document.getElementById("add-course-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      appState = await api("/api/curriculum/add-course", "POST", {
        code: document.getElementById("course-code").value,
        name: document.getElementById("course-name").value,
        passed: false
      });
      e.target.reset();
      renderDashboard();
      toast("Subject added to roadmap", "success");
    } catch (err) { toast(err.message, "error"); }
  });

  document.getElementById("add-edge-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      appState = await api("/api/curriculum/add-edge", "POST", {
        from: document.getElementById("edge-from").value,
        to: document.getElementById("edge-to").value
      });
      renderDashboard();
      toast("Prerequisite connected", "success");
    } catch (err) {
      toast("Subjects cannot depend on each other in a loop", "error");
    }
  });

  // Someday List
  document.getElementById("add-backlog-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      appState = await api("/api/backlog/enqueue", "POST", {
        title: document.getElementById("backlog-title").value,
        category: document.getElementById("backlog-cat").value
      });
      document.getElementById("backlog-title").value = "";
      renderDashboard();
      toast("Saved to Someday list", "success");
    } catch (err) { toast(err.message, "error"); }
  });

  document.getElementById("backlog-dequeue-btn").addEventListener("click", dequeueBacklog);
  document.getElementById("overview-dequeue-btn").addEventListener("click", dequeueBacklog);

  // Optional Presenter Drawer (Profile Menu OR Ctrl+Shift+D)
  const drawer = document.getElementById("defense-drawer");
  const toggleInspector = () => drawer.classList.toggle("open");
  document.getElementById("open-inspector-btn").addEventListener("click", toggleInspector);
  document.getElementById("defense-close-btn").addEventListener("click", () => drawer.classList.remove("open"));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeProfileModal();
    }
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") {
      e.preventDefault();
      toggleInspector();
    }
  });

  document.querySelectorAll(".def-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".def-tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".def-pane").forEach(p => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`deftab-${tab.dataset.deftab}`).classList.add("active");
    });
  });
}

// ==================== BOOTSTRAP ====================

async function init() {
  initTheme();
  initFireflies();
  renderFocusTimer();
  wireEvents();
  try {
    appState = await api("/api/state");
    syncShellVisibility();
  } catch (err) {
    toast("Could not load planner state: " + err.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", init);
