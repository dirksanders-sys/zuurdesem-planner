import { calculateDough, getClimateAdvice } from './calculator.js';
import { buildSchedule, estimateBulkHours } from './scheduler.js';
import { startCountdown, stopCountdown } from './notifications.js';

const STORAGE_KEYS = {
  STATE: 'zd_planner_state_v3',
  CUSTOM_PRESETS: 'zd_planner_custom_presets_v1',
  LOGS: 'zd_planner_logs_v1'
};

let presets = [];
let state = {
  loaves: 1,
  targetWeight: 850,
  hydration: 74,
  starter: 20,
  salt: 2.0,
  flours: [
    { name: 'Gaia T65', pct: 75 },
    { name: 'Kollenberg Spelt volkoren', pct: 20 },
    { name: 'Rogge (Collse Watermolen)', pct: 5 }
  ],
  temp: 21,
  humidity: 45,
  coldProofHours: 14,
  starterState: 'fridge'
};

const presetSelect = document.getElementById('presetSelect');
const loavesInput = document.getElementById('loavesInput');
const weightInput = document.getElementById('weightInput');
const flourList = document.getElementById('flourList');
const flourPctBadge = document.getElementById('flourPctBadge');
const hydrationInput = document.getElementById('hydrationInput');
const starterInput = document.getElementById('starterInput');
const saltInput = document.getElementById('saltInput');

const tempInputDough = document.getElementById('tempInputDough');
const humidityInput = document.getElementById('humidityInput');

const starterStateSelect = document.getElementById('starterState');
const anchorMode = document.getElementById('anchorMode');
const anchorTime = document.getElementById('anchorTime');
const tempInput = document.getElementById('tempInput');
const coldProofHours = document.getElementById('coldProofHours');
const timelineList = document.getElementById('timelineList');

function loadSavedState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.STATE));
    if (saved) state = { ...state, ...saved };
  } catch (e) {}
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(state));
}

async function initPresets() {
  try {
    const res = await fetch('data/presets.json');
    const builtIn = await res.json();
    const custom = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_PRESETS) || '[]');
    presets = [...builtIn, ...custom];
  } catch (e) {
    presets = [];
  }

  presetSelect.innerHTML = '<option value="">RECEPT KIEZEN...</option>';
  presets.forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.name;
    presetSelect.appendChild(opt);
  });
}

function renderDoughUI() {
  loavesInput.value = state.loaves;
  weightInput.value = state.targetWeight;
  hydrationInput.value = state.hydration;
  starterInput.value = state.starter;
  saltInput.value = state.salt;
  tempInputDough.value = state.temp;
  tempInput.value = state.temp;
  humidityInput.value = state.humidity;

  const calc = calculateDough(state);

  document.getElementById('hydrationPctVal').textContent = state.hydration;
  document.getElementById('waterGrams').textContent = calc.waterGrams;
  document.getElementById('starterPctVal').textContent = state.starter;
  document.getElementById('starterGrams').textContent = calc.starterGrams;
  document.getElementById('saltPctVal').textContent = Number(state.salt).toFixed(1);
  document.getElementById('saltGrams').textContent = calc.saltGrams;

  document.getElementById('tempValDough').textContent = state.temp;
  document.getElementById('humidityVal').textContent = state.humidity;
  document.getElementById('climateAdvice').textContent = getClimateAdvice(state.temp, state.humidity);

  document.getElementById('totalFlourGrams').textContent = `${calc.totalFlourGrams} g`;
  document.getElementById('totalDoughGrams').textContent = `${calc.totalDoughGrams} g`;
  document.getElementById('effectiveHydration').textContent = `${calc.effectiveHydration}%`;

  flourPctBadge.textContent = `${calc.flourSumPct}%`;
  flourPctBadge.className = `status-pill ${Math.abs(calc.flourSumPct - 100) < 0.1 ? 'pill-ok' : 'pill-warn'}`;

  flourList.innerHTML = '';
  state.flours.forEach((flour, idx) => {
    const row = document.createElement('div');
    row.className = 'flour-row';
    const grams = calc.flours[idx]?.grams ?? 0;

    row.innerHTML = `
      <input type="text" value="${flour.name}" data-idx="${idx}" class="flour-name" placeholder="Meelsoort" />
      <input type="number" value="${flour.pct}" min="0" max="100" step="1" data-idx="${idx}" class="flour-pct" />
      <span class="flour-grams">${grams} g</span>
      <button type="button" class="btn-remove" data-idx="${idx}" title="Verwijder">×</button>
    `;
    flourList.appendChild(row);
  });

  saveState();
}

function formatDateTimeNL(date) {
  const days = ['ZO', 'MA', 'DI', 'WO', 'DO', 'VR', 'ZA'];
  const day = days[date.getDay()];
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day} | ${hh}:${mm}`;
}

function renderSchedule() {
  const temp = Number(tempInput.value) || 21;
  state.temp = temp;
  tempInputDough.value = temp;
  document.getElementById('tempValDough').textContent = temp;
  state.coldProofHours = Number(coldProofHours.value) || 14;
  state.starterState = starterStateSelect.value;
  saveState();

  const bulkH = estimateBulkHours(temp);
  document.getElementById('tempVal').textContent = temp;
  document.getElementById('bulkHint').textContent = `~${bulkH}u bulk`;

  const anchorDate = anchorTime.value ? new Date(anchorTime.value) : new Date();
  const doughSummary = calculateDough(state);

  const steps = buildSchedule({
    mode: anchorMode.value,
    anchorDate,
    tempCelsius: temp,
    humidityPct: state.humidity,
    coldProofHours: state.coldProofHours,
    starterState: state.starterState,
    doughSummary
  });

  timelineList.innerHTML = '';
  steps.forEach((step) => {
    const card = document.createElement('div');
    card.className = `step-card ${step.tag === 'fridge' ? 'step-fridge' : ''}`;
    card.innerHTML = `
      <div>
        <div class="step-time">${formatDateTimeNL(step.startTime)}</div>
        <div class="step-title">${step.stepNum}. ${step.title}</div>
        <p class="step-desc">${step.desc}</p>
      </div>
      ${
        step.timerMin
          ? `<button type="button" class="btn-timer" data-label="${step.title}" data-min="${step.timerMin}">TIMER · ${step.timerMin}M</button>`
          : ''
      }
    `;
    timelineList.appendChild(card);
  });
}

function renderLogs() {
  const logList = document.getElementById('logList');
  const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS) || '[]');
  if (!logs.length) {
    logList.innerHTML = '<div class="editorial-block"><p style="color:var(--ink-muted);font-size:0.88rem;">Nog geen baksels opgeslagen. Klik in het tabblad Schema op "Baksel opslaan in logboek".</p></div>';
    return;
  }

  logList.innerHTML = '';
  logs.forEach((entry, idx) => {
    const card = document.createElement('div');
    card.className = 'log-card';
    card.innerHTML = `
      <div class="block-title-row">
        <strong>${entry.title}</strong>
        <button type="button" class="btn-remove delete-log" data-idx="${idx}">×</button>
      </div>
      <div class="log-meta">${entry.date} | ${entry.temp}°C · ${entry.humidity ?? 45}% RV | EFF. HYDRATATIE ${entry.effectiveHydration}%</div>
      <p style="margin: 0 0 10px 0; font-size: 0.86rem;">${entry.flourSummary}</p>
      <textarea rows="2" class="log-note" data-idx="${idx}" placeholder="Notities over ovenrijs, kruim en korst...">${entry.note || ''}</textarea>
    `;
    logList.appendChild(card);
  });
}

document.querySelectorAll('.nav-link').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-link').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
    if (btn.dataset.tab === 'tab-schedule') renderSchedule();
    if (btn.dataset.tab === 'tab-log') renderLogs();
  });
});

document.querySelectorAll('.btn-step').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.target);
    const next = Math.max(1, (Number(input.value) || 1) + Number(btn.dataset.delta));
    state.loaves = next;
    renderDoughUI();
  });
});

loavesInput.addEventListener('input', () => { state.loaves = Number(loavesInput.value) || 1; renderDoughUI(); });
weightInput.addEventListener('input', () => { state.targetWeight = Number(weightInput.value) || 850; renderDoughUI(); });
hydrationInput.addEventListener('input', () => { state.hydration = Number(hydrationInput.value); renderDoughUI(); });
starterInput.addEventListener('input', () => { state.starter = Number(starterInput.value); renderDoughUI(); });
saltInput.addEventListener('input', () => { state.salt = Number(saltInput.value); renderDoughUI(); });
tempInputDough.addEventListener('input', () => { state.temp = Number(tempInputDough.value); renderDoughUI(); });
humidityInput.addEventListener('input', () => { state.humidity = Number(humidityInput.value); renderDoughUI(); });

flourList.addEventListener('input', (e) => {
  const idx = Number(e.target.dataset.idx);
  if (e.target.classList.contains('flour-name')) {
    state.flours[idx].name = e.target.value;
    saveState();
  } else if (e.target.classList.contains('flour-pct')) {
    state.flours[idx].pct = Number(e.target.value) || 0;
    renderDoughUI();
  }
});

flourList.addEventListener('click', (e) => {
  if (e.target.classList.contains('btn-remove') && state.flours.length > 1) {
    state.flours.splice(Number(e.target.dataset.idx), 1);
    renderDoughUI();
  }
});

document.getElementById('addFlourBtn').addEventListener('click', () => {
  state.flours.push({ name: 'Nieuw meel', pct: 0 });
  renderDoughUI();
});

presetSelect.addEventListener('change', () => {
  const found = presets.find((p) => p.id === presetSelect.value);
  if (!found) return;
  state.loaves = found.loaves;
  state.targetWeight = found.targetWeight;
  state.hydration = found.hydration;
  state.starter = found.starter;
  state.salt = found.salt;
  state.flours = found.flours.map((f) => ({ ...f }));
  renderDoughUI();
});

document.getElementById('savePresetBtn').addEventListener('click', () => {
  const name = prompt('Naam voor deze recept-preset:');
  if (!name) return;
  const custom = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_PRESETS) || '[]');
  custom.push({
    id: 'custom-' + Date.now(),
    name: name.toUpperCase(),
    loaves: state.loaves,
    targetWeight: state.targetWeight,
    hydration: state.hydration,
    starter: state.starter,
    salt: state.salt,
    flours: state.flours.map((f) => ({ ...f }))
  });
  localStorage.setItem(STORAGE_KEYS.CUSTOM_PRESETS, JSON.stringify(custom));
  initPresets();
});

document.getElementById('goToScheduleBtn').addEventListener('click', () => {
  document.querySelector('[data-tab="tab-schedule"]').click();
});

[starterStateSelect, anchorMode, anchorTime, tempInput, coldProofHours].forEach((el) => {
  el.addEventListener('input', renderSchedule);
  el.addEventListener('change', renderSchedule);
});

timelineList.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn-timer');
  if (!btn) return;
  const banner = document.getElementById('activeTimerBanner');
  banner.classList.remove('hidden');
  startCountdown(
    btn.dataset.label,
    Number(btn.dataset.min),
    (label, formatted) => {
      document.getElementById('timerLabel').textContent = label;
      document.getElementById('timerCountdown').textContent = formatted;
    },
    (label) => {
      alert(`Timer klaar: ${label}`);
      banner.classList.add('hidden');
    }
  );
});

document.getElementById('stopTimerBtn').addEventListener('click', () => {
  stopCountdown();
  document.getElementById('activeTimerBanner').classList.add('hidden');
});

document.getElementById('logThisBakeBtn').addEventListener('click', () => {
  const calc = calculateDough(state);
  const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS) || '[]');
  logs.unshift({
    date: new Date().toLocaleDateString('nl-NL', { day: '2-digit', month: 'short', year: 'numeric' }),
    title: `${state.loaves}x ${state.targetWeight}g Zuurdesem`,
    temp: state.temp,
    humidity: state.humidity,
    effectiveHydration: calc.effectiveHydration,
    flourSummary: calc.flours.map((f) => `${f.pct}% ${f.name} (${f.grams}g)`).join(', '),
    note: ''
  });
  localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  document.querySelector('[data-tab="tab-log"]').click();
});

document.getElementById('logList').addEventListener('input', (e) => {
  if (e.target.classList.contains('log-note')) {
    const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS) || '[]');
    logs[Number(e.target.dataset.idx)].note = e.target.value;
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  }
});

document.getElementById('logList').addEventListener('click', (e) => {
  if (e.target.classList.contains('delete-log')) {
    const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS) || '[]');
    logs.splice(Number(e.target.dataset.idx), 1);
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
    renderLogs();
  }
});

document.getElementById('exportLogBtn').addEventListener('click', () => {
  const logs = localStorage.getItem(STORAGE_KEYS.LOGS) || '[]';
  const blob = new Blob([logs], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `zuurdesem-logboek-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
});

function setDefaultAnchorTime() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  const offset = d.getTimezoneOffset() * 60000;
  anchorTime.value = new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

loadSavedState();
coldProofHours.value = state.coldProofHours;
starterStateSelect.value = state.starterState || 'fridge';
setDefaultAnchorTime();
initPresets();
renderDoughUI();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
