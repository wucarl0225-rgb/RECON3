/* ═══════════════════════════════════════════════
   CARL ATHLETE — APP LOGIC
   ═══════════════════════════════════════════════ */

'use strict';

// ── Constants ────────────────────────────────────────────
const INJURY_DATE   = new Date('2025-12-23');
const FROGMAN_DATE  = new Date('2028-11-01');
const VARSITY_DATE  = new Date('2026-08-01');

const FROGMAN_STANDARDS = {
  run3k:   { label: '3km Run',        target: '14:45', targetSec: 885,  unit: 'min',  lowerBetter: true },
  run10k:  { label: '10km Run',       target: '48:00', targetSec: 2880, unit: 'min',  lowerBetter: true },
  pullups: { label: 'Pull-ups',       target: '12',    targetNum: 12,   unit: 'reps', lowerBetter: false },
  situps:  { label: 'Sit-ups (2min)', target: '55–68', targetNum: 55,   unit: 'reps', lowerBetter: false, note: 'Min 55, optimal 68' },
  swim:    { label: 'Swim (3–5km)',   target: '3–5km', targetNum: 3,    unit: 'km',   lowerBetter: false },
  plank:   { label: 'Plank',          target: '1:50',  targetSec: 110,  unit: 'min',  lowerBetter: false },
};

const SPORTS_LIST = [
  { id: 'swimming',         label: 'Swimming',      icon: '🏊', color: 'cyan'  },
  { id: 'rugby',            label: 'Rugby',         icon: '🏉', color: 'gold'  },
  { id: 'boxing',           label: 'Boxing',        icon: '🥊', color: 'red'   },
  { id: 'martialart',       label: 'Martial Art',   icon: '🥋', color: 'gold'  },
  { id: 'basketball',       label: 'Basketball',    icon: '🏀', color: 'gold'  },
  { id: 'gym',              label: 'Workout / Gym', icon: '🏋️', color: 'gold'  },
  { id: 'running',          label: 'Running',       icon: '🏃', color: 'green' },
  { id: 'americanfootball', label: 'Am. Football',  icon: '🏈', color: 'gold'  },
  { id: 'soccer',           label: 'Football',      icon: '⚽', color: 'green' },
  { id: 'cycling',          label: 'Cycling',       icon: '🚴', color: 'cyan'  },
  { id: 'volleyball',       label: 'Volleyball',    icon: '🏐', color: 'gold'  },
  { id: 'tennis',           label: 'Tennis',        icon: '🎾', color: 'gold'  },
  { id: 'crossfit',         label: 'CrossFit',      icon: '⚡', color: 'red'   },
  { id: 'yoga',             label: 'Yoga / Flex',   icon: '🧘', color: 'cyan'  },
];

// Hidden — only unlocked via secret tap sequence
const FROGMAN_SPORT = { id: 'frogman', label: '海龍蛙兵', icon: '⚓', color: 'gold' };

const WEEK_PLAN = [
  { day: 'MON', items: [
    { color: 'cyan',  text: 'Swimming 45min (FR/BK)' },
    { color: 'gold',  text: 'Core circuit 20min' },
    { color: 'gold',  text: 'Ankle rehab bands' },
  ]},
  { day: 'TUE', items: [
    { color: 'gold',  text: 'Strength — Lower (squat/DL/lunge)' },
    { color: 'gold',  text: 'SL calf raises 3×15 eccentric' },
    { color: 'gold',  text: 'Balance board 3×60s' },
  ]},
  { day: 'WED', items: [
    { color: 'cyan',  text: 'Swimming 60min aerobic' },
    { color: 'green', text: 'Pool jogging 20min' },
    { color: 'gold',  text: 'Boxing upper — stationary' },
  ]},
  { day: 'THU', items: [
    { color: 'gold',  text: 'Strength — Upper + pull-ups' },
    { color: 'green', text: 'Flat track jog 20min easy' },
    { color: 'gold',  text: 'Ankle rehab + stretching' },
  ]},
  { day: 'FRI', items: [
    { color: 'cyan',  text: 'Swimming 45min drills + speed' },
    { color: 'green', text: 'Core / hollow body / planks' },
    { color: 'gold',  text: 'Band lateral walks 3×20' },
  ]},
  { day: 'SAT', items: [
    { color: 'cyan',  text: 'Longer swim or brick session' },
    { color: 'green', text: 'Jog 25–30min easy pace' },
    { color: 'gold',  text: 'Foam roll + mobility work' },
  ]},
  { day: 'SUN', items: [
    { color: 'gold',  text: 'Active recovery' },
    { color: 'gold',  text: 'Stretching + ankle rehab' },
    { color: 'gold',  text: 'Easy walk 30min' },
  ]},
];

// ── State ────────────────────────────────────────────────
const DB = {
  get: (key, def = null) => {
    try { const v = localStorage.getItem('carl_' + key); return v ? JSON.parse(v) : def; } catch { return def; }
  },
  set: (key, val) => {
    try { localStorage.setItem('carl_' + key, JSON.stringify(val)); } catch {}
  },
};

let state = {
  sports:          DB.get('sports', []),
  injured:         DB.get('injured', false),
  frogmanUnlocked: DB.get('frogmanUnlocked', false),
  logs:            DB.get('logs', []),
  pb:              DB.get('pb', {}),
  status:          DB.get('status', []),
  sleep:           DB.get('sleep', []),
  nutrition:       DB.get('nutrition', []),
  hydration:       DB.get('hydration', []),
  photos:          DB.get('photos', []),
  painSel:         null,
  swellSel:        null,
  stabSel:         null,
  todayWater:      DB.get('todayWater', 0),
};

function save(key) { DB.set(key, state[key]); try { refreshDataStatus(); } catch {} }

// ── Boot ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (state.sports.length === 0) {
    showOnboarding();
  } else {
    bootApp();
  }
});

// ══════════════════════════════════════
// SECRET FROGMAN UNLOCK
// ══════════════════════════════════════

let _tapCount = 0;
let _tapTimer = null;

function setupFrogmanUnlock() {
  const logo = document.getElementById('topbar-logo');
  if (!logo) return;
  logo.style.cursor = 'pointer';
  logo.addEventListener('click', () => {
    _tapCount++;
    clearTimeout(_tapTimer);
    _tapTimer = setTimeout(() => { _tapCount = 0; }, 2000);
    if (_tapCount >= 5) {
      _tapCount = 0;
      state.frogmanUnlocked = !state.frogmanUnlocked;
      DB.set('frogmanUnlocked', state.frogmanUnlocked);
      if (state.frogmanUnlocked) {
        showToast('⚓ 海龍蛙兵 UNLOCKED');
        if (!state.sports.includes('frogman')) {
          state.sports.push('frogman');
          save('sports');
        }
      } else {
        showToast('⚓ 海龍蛙兵 HIDDEN');
      }
      renderSportPickerSettings();
    }
  });
}

function getVisibleSports() {
  const unlocked = state.frogmanUnlocked || DB.get('frogmanUnlocked', false);
  return unlocked ? [...SPORTS_LIST, FROGMAN_SPORT] : SPORTS_LIST;
}

// ══════════════════════════════════════
// ONBOARDING
// ══════════════════════════════════════

function showOnboarding() {
  document.getElementById('onboarding').style.display = 'flex';
  renderSportPicker();
}

function renderSportPicker() {
  const grid = document.getElementById('sport-picker-grid');
  if (!grid) return;
  const customSports = DB.get('customSports', []);
  const allSports = [...getVisibleSports(), ...customSports];
  grid.innerHTML = allSports.map(s => `
    <div class="sport-card ${state.sports.includes(s.id) ? 'selected' : ''}"
         onclick="toggleSportById('${s.id}', this)">
      <div class="sport-icon">${s.icon}</div>
      <div class="sport-name">${s.label}</div>
    </div>
  `).join('');
}

function toggleSportById(id, el) {
  const idx = state.sports.indexOf(id);
  if (idx > -1) state.sports.splice(idx, 1);
  else state.sports.push(id);
  const isSettings = el.closest('#sport-settings-grid');
  if (isSettings) renderSportPickerSettings();
  else renderSportPicker();
}

function addCustomSport() {
  const nameEl = document.getElementById('custom-sport-name');
  const iconEl = document.getElementById('custom-sport-icon');
  const name = nameEl?.value?.trim();
  const icon = iconEl?.value?.trim() || '🏅';
  if (!name) { showToast('Enter a sport name.'); return; }
  const id = 'custom_' + name.toLowerCase().replace(/\s+/g, '_') + '_' + Date.now();
  const custom = { id, label: name, icon, color: 'gold' };
  const existing = DB.get('customSports', []);
  existing.push(custom);
  DB.set('customSports', existing);
  state.sports.push(id);
  if (nameEl) nameEl.value = '';
  if (iconEl) iconEl.value = '';
  renderSportPicker();
  renderSportPickerSettings();
  showToast(`"${name}" added ✓`);
}

function confirmSports() {
  if (state.sports.length < 1) { alert('Select at least one sport.'); return; }
  if (state.sports.length < 2) { alert('Select at least one sport.'); return; }
  save('sports');
  document.getElementById('onboarding').style.display = 'none';
  bootApp();
}

// ══════════════════════════════════════
// APP BOOT
// ══════════════════════════════════════

function bootApp() {
  // Pre-load known numbers on first run (only if not already set)
  const defaults = {
    pushup:  { value: '65',    date: '2026-05-28', note: 'Max push-ups' },
    swim:    { value: '2.75',  date: '2026-05-28', note: '2750m in 90min' },
    situps:  { value: '50',    date: '2026-05-28', note: 'Estimated' },
    swim100: { value: '80',    date: '2026-05-28', note: '~1min 20sec' },
  };
  let pbChanged = false;
  for (const [key, val] of Object.entries(defaults)) {
    if (!state.pb[key]) { state.pb[key] = val; pbChanged = true; }
  }
  if (pbChanged) save('pb');

  // Set default date fields
  const today = new Date().toISOString().slice(0, 10);
  ['log-date', 'pb-date'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = today;
  });

  // Restore injury state
  if (state.injured) {
    const painCard = document.getElementById('pain-stat-card');
    const noInj    = document.getElementById('no-injury-card');
    if (painCard) painCard.style.display = 'block';
    if (noInj)    noInj.style.display    = 'none';
    const injSec = document.getElementById('injury-section');
    if (injSec) injSec.style.display = 'block';
  }

  buildSidebar();
  buildMobileNav();
  buildLogSportDropdown();
  buildPainScale();
  updateClock();
  setInterval(updateClock, 1000);
  buildCountdowns();
  buildWeekGrid();
  updateOverview();
  renderLogs();
  renderStatusHistory();
  renderSleepHistory();
  renderNutritionHistory();
  updatePBDisplay();
  updateInjuryBadge();
  setupPhotoUpload();
  updateWaterDisplay();
  setupFrogmanUnlock();
  refreshDataStatus();
  navigateTo('overview');
  setupPWA();
}

// ══════════════════════════════════════
// NAVIGATION
// ══════════════════════════════════════

const NAV_ITEMS = [
  { id: 'overview',   label: 'Home',     icon: iconHome()    },
  { id: 'recovery',   label: 'Recovery', icon: iconHeart()   },
  { id: 'weekly',     label: 'Weekly',   icon: iconCal()     },
  { id: 'log',        label: 'Log',      icon: iconPen()     },
  { id: 'targets',    label: 'Targets',  icon: iconTarget()  },
  { id: 'daily',      label: 'Daily',    icon: iconCheck()   },
  { id: 'settings',   label: 'Settings', icon: iconGear()    },
];

function buildLogSportDropdown() {
  const sel = document.getElementById('log-sport');
  const filterSel = document.getElementById('log-filter-sport');
  if (!sel) return;
  const customSports = DB.get('customSports', []);
  const allSports = [...SPORTS_LIST.filter(s => s.id !== 'frogman'), ...customSports,
    { id: 'frogman', label: '海龍蛙兵', icon: '⚓' },
    { id: 'gym', label: 'Gym / Strength', icon: '🏋️' },
  ];
  const opts = allSports.map(s => `<option value="${s.id}">${s.icon} ${s.label}</option>`).join('');
  sel.innerHTML = '<option value="">Any</option>' + opts;
  if (filterSel) filterSel.innerHTML = '<option value="all">All Sports</option>' + opts;
}

function buildSidebar() {
  const sb = document.getElementById('sidebar');
  sb.innerHTML = '';
  NAV_ITEMS.forEach((item, i) => {
    if (i === 5) { const d = document.createElement('div'); d.className = 'nav-divider'; sb.appendChild(d); }
    const el = document.createElement('div');
    el.className = 'nav-item';
    el.id = 'nav-' + item.id;
    el.setAttribute('onclick', `navigateTo('${item.id}')`);
    el.innerHTML = item.icon + `<span>${item.label}</span>`;
    sb.appendChild(el);
  });
}

function buildMobileNav() {
  const mn = document.getElementById('mobile-nav');
  const mobileItems = NAV_ITEMS.slice(0, 5); // first 5
  mn.innerHTML = mobileItems.map(item => `
    <div class="mob-nav-item" id="mob-nav-${item.id}" onclick="navigateTo('${item.id}')">
      ${item.icon}
      <span>${item.label}</span>
    </div>
  `).join('');
}

function navigateTo(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item, .mob-nav-item').forEach(n => n.classList.remove('active'));
  const sec = document.getElementById('sec-' + id);
  if (sec) sec.classList.add('active');
  const nav = document.getElementById('nav-' + id);
  if (nav) nav.classList.add('active');
  const mob = document.getElementById('mob-nav-' + id);
  if (mob) mob.classList.add('active');
}

// ══════════════════════════════════════
// CLOCK
// ══════════════════════════════════════

function updateClock() {
  const now = new Date();
  const el = document.getElementById('topbar-clock');
  if (el) el.textContent = now.toLocaleTimeString('en-AU', { hour12: false }) + ' AEST';
}

// ══════════════════════════════════════
// INJURY MODE
// ══════════════════════════════════════

function toggleInjury(val) {
  state.injured = val;
  save('injured');
  updateInjuryBadge();
  updateOverview();
  const injSec = document.getElementById('injury-section');
  if (injSec) injSec.style.display = val ? 'block' : 'none';
}

function updateInjuryBadge() {
  const badge = document.getElementById('injury-badge');
  if (badge) badge.classList.toggle('visible', state.injured);
}

// ══════════════════════════════════════
// COUNTDOWNS
// ══════════════════════════════════════

function buildCountdowns() {
  renderCountdown('cd-frogman', FROGMAN_DATE);
  renderCountdown('cd-varsity', VARSITY_DATE);
  setInterval(() => {
    renderCountdown('cd-frogman', FROGMAN_DATE);
    renderCountdown('cd-varsity', VARSITY_DATE);
  }, 60000);
}

function renderCountdown(elId, targetDate) {
  const el = document.getElementById(elId);
  if (!el) return;
  const diff = targetDate - new Date();
  if (diff < 0) { el.innerHTML = `<span style="font-family:var(--font-mono);color:var(--green);font-size:14px;letter-spacing:2px;">MISSION ACTIVE</span>`; return; }
  const totalDays = Math.floor(diff / 86400000);
  const years  = Math.floor(totalDays / 365);
  const months = Math.floor((totalDays % 365) / 30);
  const days   = totalDays % 30;
  el.innerHTML = `
    <div class="cd-row">
      <div class="cd-unit"><div class="cd-num">${years}</div><div class="cd-lbl">YRS</div></div>
      <div class="cd-sep">:</div>
      <div class="cd-unit"><div class="cd-num">${String(months).padStart(2,'0')}</div><div class="cd-lbl">MO</div></div>
      <div class="cd-sep">:</div>
      <div class="cd-unit"><div class="cd-num">${String(days).padStart(2,'0')}</div><div class="cd-lbl">DAYS</div></div>
    </div>
  `;
}

// ══════════════════════════════════════
// OVERVIEW
// ══════════════════════════════════════

function updateOverview() {
  const now = new Date();
  const daysSince = Math.floor((now - INJURY_DATE) / 86400000);
  const weeksSince = daysSince / 7;

  setEl('stat-days', daysSince);

  // Phase
  let phase, phaseSub;
  if (weeksSince < 2)       { phase = 'PHASE 1'; phaseSub = 'Acute / RICE'; }
  else if (weeksSince < 6)  { phase = 'PHASE 2'; phaseSub = 'Sub-Acute'; }
  else if (weeksSince < 16) { phase = 'PHASE 3'; phaseSub = 'Functional Rehab'; }
  else if (weeksSince < 36) { phase = 'PHASE 4'; phaseSub = 'Sport-Specific'; }
  else                       { phase = 'PHASE 5'; phaseSub = 'Elite Conditioning'; }
  setEl('stat-phase', phase);
  setEl('stat-phase-sub', phaseSub);

  // Workout count this month
  const thisMonth = now.toISOString().slice(0, 7);
  const monthCount = state.logs.filter(l => l.date && l.date.startsWith(thisMonth)).length;
  setEl('stat-workouts', monthCount);

  // Avg pain (last 7 injury entries)
  if (state.injured) {
    const painEntries = state.status.filter(s => s.pain != null).slice(0, 7);
    if (painEntries.length > 0) {
      const avg = (painEntries.reduce((a, b) => a + b.pain, 0) / painEntries.length).toFixed(1);
      setEl('stat-pain', avg + '/10');
      const painEl = document.getElementById('stat-pain');
      if (painEl) painEl.style.color = avg <= 2 ? 'var(--green)' : avg <= 5 ? 'var(--gold)' : 'var(--red)';
    }
  }

  // Progress bars
  const p3 = pct(daysSince, 7*7, 16*7);
  const p4 = pct(daysSince, 16*7, 36*7);
  const p5 = pct(daysSince, 36*7, 150*7);
  setBar('pbar-p3', p3);
  setBar('pbar-p4', p4);
  setBar('pbar-p5', p5);
  setEl('pbar-p3-lbl', Math.round(p3) + '%');
  setEl('pbar-p4-lbl', Math.round(p4) + '%');
  setEl('pbar-p5-lbl', Math.round(p5) + '%');
}

function pct(val, start, end) {
  return Math.min(100, Math.max(0, (val - start) / (end - start) * 100));
}
function setEl(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
function setBar(id, val) {
  const el = document.getElementById(id);
  if (el) { setTimeout(() => el.style.width = val + '%', 100); }
}

// ══════════════════════════════════════
// WEEK GRID
// ══════════════════════════════════════

function buildWeekGrid() {
  const grid = document.getElementById('week-grid');
  if (!grid) return;
  const todayIdx = (new Date().getDay() + 6) % 7;
  grid.innerHTML = WEEK_PLAN.map((d, i) => `
    <div class="day-col ${i === todayIdx ? 'is-today' : ''}">
      <div class="day-label">${d.day}</div>
      <div class="day-items">
        ${d.items.map(it => `
          <div class="day-item">
            <div class="day-dot ${it.color}"></div>
            <span>${it.text}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

// ══════════════════════════════════════
// WORKOUT LOG
// ══════════════════════════════════════

function addLog() {
  const date    = document.getElementById('log-date')?.value;
  const title   = document.getElementById('log-title')?.value?.trim();
  const type    = document.getElementById('log-type')?.value;
  const sport   = document.getElementById('log-sport')?.value;
  const notes   = document.getElementById('log-notes')?.value?.trim();
  const duration = document.getElementById('log-duration')?.value?.trim();
  if (!date || !title) { showToast('Fill in date and session title.'); return; }
  state.logs.unshift({ id: Date.now(), date, title, type, sport, notes, duration });
  save('logs');
  document.getElementById('log-title').value = '';
  document.getElementById('log-notes').value = '';
  document.getElementById('log-duration').value = '';
  renderLogs();
  updateOverview();
  showToast('Session logged ✓');
}

function deleteLog(id) {
  state.logs = state.logs.filter(l => l.id !== id);
  save('logs');
  renderLogs();
  updateOverview();
}

function renderLogs() {
  const container = document.getElementById('log-list');
  if (!container) return;
  if (state.logs.length === 0) {
    container.innerHTML = `<div style="font-family:var(--font-mono);font-size:10px;color:var(--muted);padding:28px;text-align:center;letter-spacing:2px;">NO SESSIONS LOGGED YET</div>`;
    return;
  }
  const filterSport = document.getElementById('log-filter-sport')?.value || 'all';
  const filtered = filterSport === 'all' ? state.logs : state.logs.filter(l => l.sport === filterSport);
  container.innerHTML = filtered.slice(0, 50).map(l => `
    <div class="log-entry">
      <div class="log-date">${l.date}${l.duration ? '<br><span style="color:var(--gold)">'+l.duration+'min</span>' : ''}</div>
      <div>
        <div class="log-title">${l.title}</div>
        <div class="log-note">${[l.sport, l.type, l.notes].filter(Boolean).join(' · ')}</div>
      </div>
      <div class="log-actions">
        <span class="badge badge-${typeColor(l.type)}">${l.type || '—'}</span>
        <button class="btn btn-danger btn-sm" onclick="deleteLog(${l.id})">✕</button>
      </div>
    </div>
  `).join('');
}

function typeColor(t) {
  const map = { swim: 'cyan', strength: 'cyan', cardio: 'green', rehab: 'gold', recovery: 'muted', boxing: 'red', rugby: 'gold', martial: 'red', basketball: 'gold' };
  return map[t] || 'muted';
}

// ══════════════════════════════════════
// PB / TARGETS
// ══════════════════════════════════════

function updatePB() {
  const metric = document.getElementById('pb-metric')?.value;
  const value  = document.getElementById('pb-value')?.value?.trim();
  const date   = document.getElementById('pb-date')?.value;
  if (!value || !metric) return;
  state.pb[metric] = { value, date, ts: Date.now() };
  save('pb');
  document.getElementById('pb-value').value = '';
  updatePBDisplay();
  showToast('PB updated ✓');
}

function updatePBDisplay() {
  const calcs = {
    run3k:   v => { const s = parseTime(v); const t = 885;  const p = s ? Math.min(100, Math.max(0, (t/s)*100)) : 0; return { p, label: v, color: 'green' }; },
    run10k:  v => { const s = parseTime(v); const t = 2880; const p = s ? Math.min(100, Math.max(0, (t/s)*100)) : 0; return { p, label: v, color: 'green' }; },
    pullups: v => { const n = parseInt(v); const p = Math.min(100, Math.round(n/12*100)); return { p, label: v+' reps', color: 'gold' }; },
    situps:  v => { const n = parseInt(v); const p = Math.min(100, Math.round(n/68*100)); return { p, label: v+' reps', color: 'gold' }; },
    swim:    v => { const n = parseFloat(v); const p = Math.min(100, Math.round(n/5*100)); return { p, label: n+'km', color: 'cyan' }; },
    plank:   v => { const s = parseTime(v); const t = 110; const p = s ? Math.min(100, Math.round(s/t*100)) : 0; return { p, label: v, color: 'gold' }; },
    // 100m freestyle: current ~80s, target 58s. Baseline worst = 120s
    swim100: v => { const n = parseFloat(v); const p = Math.min(100, Math.max(0, Math.round((120-n)/(120-58)*100))); return { p, label: n+'s', color: 'cyan' }; },
    bench:   v => { const n = parseFloat(v); const p = Math.min(100, Math.round(n/70*100)); return { p, label: v+'kg', color: 'gold' }; },
    // Push-ups: target 60 reps (frogman standard commonly cited), great at 80+
    pushup:  v => { const n = parseInt(v); const p = Math.min(100, Math.round(n/80*100)); return { p, label: v+' reps', color: 'green' }; },
  };
  for (const [key, calc] of Object.entries(calcs)) {
    const pb = state.pb[key];
    if (!pb) continue;
    const res = calc(pb.value);
    setEl(`pb-${key}-val`, res.label);
    setEl(`pb-${key}-pct`, Math.round(res.p) + '%');
    const fill = document.getElementById(`pb-${key}-fill`);
    if (fill) { fill.className = `pbar-fill ${res.color}`; setTimeout(() => fill.style.width = res.p + '%', 100); }
    const valEl = document.getElementById(`pb-${key}-val`);
    if (valEl) {
      const colMap = { gold: 'var(--gold)', cyan: 'var(--cyan)', green: 'var(--green)' };
      valEl.style.color = colMap[res.color] || 'var(--bright)';
    }
  }
}

function parseTime(str) {
  // accepts "14:30" → 870 seconds, or plain "110" → 110
  if (!str) return 0;
  if (str.includes(':')) {
    const [m, s] = str.split(':').map(Number);
    return m * 60 + (s || 0);
  }
  return parseFloat(str) || 0;
}

// ══════════════════════════════════════
// DAILY STATUS (injury mode)
// ══════════════════════════════════════

function buildPainScale() {
  const row = document.getElementById('pain-row');
  if (!row) return;
  row.innerHTML = '';
  for (let i = 0; i <= 10; i++) {
    const btn = document.createElement('button');
    btn.className = 'pain-btn';
    btn.textContent = i;
    btn.onclick = () => {
      state.painSel = i;
      row.querySelectorAll('.pain-btn').forEach(b => b.className = 'pain-btn');
      btn.className = `pain-btn ${i <= 2 ? 'p-low' : i <= 5 ? 'p-mid' : 'p-high'}`;
    };
    row.appendChild(btn);
  }
}

function selectChip(groupClass, val, el) {
  document.querySelectorAll('.' + groupClass).forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  if (groupClass === 'swell-chip') state.swellSel = val;
  if (groupClass === 'stab-chip')  state.stabSel  = val;
}

function logStatus() {
  const notes = document.getElementById('status-notes')?.value?.trim();
  const entry = {
    id: Date.now(),
    date: new Date().toLocaleDateString('en-AU'),
    time: new Date().toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', hour12: false }),
    pain: state.painSel,
    swelling: state.swellSel,
    stability: state.stabSel,
    notes,
  };
  state.status.unshift(entry);
  if (state.status.length > 120) state.status = state.status.slice(0, 120);
  save('status');
  renderStatusHistory();
  updateOverview();
  // Reset
  state.painSel = null; state.swellSel = null; state.stabSel = null;
  document.querySelectorAll('.pain-btn').forEach(b => b.className = 'pain-btn');
  document.querySelectorAll('.swell-chip, .stab-chip').forEach(c => c.classList.remove('active'));
  if (document.getElementById('status-notes')) document.getElementById('status-notes').value = '';
  showToast('Status logged ✓');
}

function renderStatusHistory() {
  const container = document.getElementById('status-history');
  if (!container) return;
  if (state.status.length === 0) {
    container.innerHTML = `<div style="font-family:var(--font-mono);font-size:10px;color:var(--muted);text-align:center;padding:20px;letter-spacing:2px;">NO ENTRIES YET</div>`;
    return;
  }
  container.innerHTML = state.status.slice(0, 30).map(e => {
    const pc = e.pain == null ? 'var(--muted)' : e.pain <= 2 ? 'var(--green)' : e.pain <= 5 ? 'var(--gold)' : 'var(--red)';
    return `
      <div style="border-bottom:1px solid var(--line);padding:10px 0;margin-bottom:2px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:3px;">
          <span style="font-family:var(--font-mono);font-size:10px;color:var(--muted);">${e.date} ${e.time}</span>
          ${e.pain != null ? `<span style="font-family:var(--font-mono);font-size:11px;color:${pc};">PAIN ${e.pain}/10</span>` : ''}
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          ${e.swelling ? `<span style="font-family:var(--font-mono);font-size:9px;color:var(--muted);letter-spacing:1px;text-transform:uppercase;">SWELL: ${e.swelling}</span>` : ''}
          ${e.stability ? `<span style="font-family:var(--font-mono);font-size:9px;color:var(--muted);letter-spacing:1px;text-transform:uppercase;">STAB: ${e.stability}</span>` : ''}
        </div>
        ${e.notes ? `<div style="font-size:11px;color:var(--muted);margin-top:3px;font-weight:300;">${e.notes}</div>` : ''}
      </div>
    `;
  }).join('');
}

// ══════════════════════════════════════
// SLEEP TRACKING
// ══════════════════════════════════════

function updateSleepDisplay() {
  const slider = document.getElementById('sleep-slider');
  const disp   = document.getElementById('sleep-display');
  if (slider && disp) disp.textContent = slider.value + 'h';
}

function logSleep() {
  const h     = parseFloat(document.getElementById('sleep-slider')?.value) || 0;
  const qual  = document.querySelector('.qual-chip.active')?.dataset?.val || null;
  const notes = document.getElementById('sleep-notes')?.value?.trim();
  state.sleep.unshift({ id: Date.now(), date: new Date().toLocaleDateString('en-AU'), hours: h, quality: qual, notes });
  if (state.sleep.length > 90) state.sleep = state.sleep.slice(0, 90);
  save('sleep');
  renderSleepHistory();
  showToast('Sleep logged ✓');
}

function renderSleepHistory() {
  const container = document.getElementById('sleep-history');
  if (!container) return;
  if (state.sleep.length === 0) {
    container.innerHTML = `<div style="font-family:var(--font-mono);font-size:10px;color:var(--muted);text-align:center;padding:20px;letter-spacing:2px;">NO ENTRIES YET</div>`;
    return;
  }
  container.innerHTML = state.sleep.slice(0, 14).map(e => {
    const hColor = e.hours >= 8 ? 'var(--green)' : e.hours >= 7 ? 'var(--gold)' : 'var(--red)';
    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--line);">
      <span style="font-family:var(--font-mono);font-size:10px;color:var(--muted);">${e.date}</span>
      <span style="font-family:var(--font-display);font-size:20px;color:${hColor};">${e.hours}h</span>
      <span style="font-size:10px;color:var(--muted);">${e.quality || '—'}</span>
    </div>`;
  }).join('');
}

// ══════════════════════════════════════
// NUTRITION TRACKING
// ══════════════════════════════════════

function logNutrition() {
  const cals    = parseInt(document.getElementById('nut-cals')?.value) || 0;
  const protein = parseInt(document.getElementById('nut-protein')?.value) || 0;
  const carbs   = parseInt(document.getElementById('nut-carbs')?.value) || 0;
  const fat     = parseInt(document.getElementById('nut-fat')?.value) || 0;
  const notes   = document.getElementById('nut-notes')?.value?.trim();
  state.nutrition.unshift({ id: Date.now(), date: new Date().toLocaleDateString('en-AU'), cals, protein, carbs, fat, notes });
  if (state.nutrition.length > 90) state.nutrition = state.nutrition.slice(0, 90);
  save('nutrition');
  renderNutritionHistory();
  document.querySelectorAll('#nut-cals, #nut-protein, #nut-carbs, #nut-fat, #nut-notes').forEach(el => el && (el.value = ''));
  showToast('Nutrition logged ✓');
}

function renderNutritionHistory() {
  const container = document.getElementById('nut-history');
  if (!container) return;
  if (state.nutrition.length === 0) {
    container.innerHTML = `<div style="font-family:var(--font-mono);font-size:10px;color:var(--muted);text-align:center;padding:20px;letter-spacing:2px;">NO ENTRIES YET</div>`;
    return;
  }
  container.innerHTML = state.nutrition.slice(0, 10).map(e => `
    <div style="border-bottom:1px solid var(--line);padding:10px 0;">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
        <span style="font-family:var(--font-mono);font-size:10px;color:var(--muted);">${e.date}</span>
        <span style="font-family:var(--font-display);font-size:18px;color:var(--gold);">${e.cals} kcal</span>
      </div>
      <div style="display:flex;gap:16px;">
        <span style="font-size:11px;color:var(--body);">P <strong style="color:var(--cyan)">${e.protein}g</strong></span>
        <span style="font-size:11px;color:var(--body);">C <strong style="color:var(--gold)">${e.carbs}g</strong></span>
        <span style="font-size:11px;color:var(--body);">F <strong style="color:var(--muted)">${e.fat}g</strong></span>
      </div>
      ${e.notes ? `<div style="font-size:11px;color:var(--muted);margin-top:4px;">${e.notes}</div>` : ''}
    </div>
  `).join('');
}

// ══════════════════════════════════════
// HYDRATION
// ══════════════════════════════════════

function addWater() {
  const today = new Date().toLocaleDateString('en-AU');
  const last = state.hydration[0];
  if (!last || last.date !== today) {
    state.hydration.unshift({ id: Date.now(), date: today, glasses: 1 });
  } else {
    last.glasses++;
  }
  state.todayWater = (state.hydration[0]?.glasses || 0);
  save('hydration');
  save('todayWater');
  updateWaterDisplay();
}

function removeWater() {
  const today = new Date().toLocaleDateString('en-AU');
  const last = state.hydration[0];
  if (last && last.date === today && last.glasses > 0) {
    last.glasses--;
    state.todayWater = last.glasses;
    save('hydration');
    save('todayWater');
    updateWaterDisplay();
  }
}

function updateWaterDisplay() {
  const today = new Date().toLocaleDateString('en-AU');
  const last = state.hydration[0];
  const count = (last && last.date === today) ? last.glasses : 0;
  setEl('water-count', count);
  const pct = Math.min(100, Math.round(count / 8 * 100));
  setBar('water-bar', pct);
  setEl('water-pct', pct + '%');
}

// ══════════════════════════════════════
// PHOTO UPLOAD
// ══════════════════════════════════════

function setupPhotoUpload() {
  const input = document.getElementById('photo-input');
  if (!input) return;
  input.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        state.photos.unshift({ id: Date.now(), date: new Date().toLocaleDateString('en-AU'), data: ev.target.result, name: file.name });
        if (state.photos.length > 30) state.photos = state.photos.slice(0, 30);
        save('photos');
        renderPhotos();
      };
      reader.readAsDataURL(file);
    });
  });
  renderPhotos();
}

function renderPhotos() {
  const grid = document.getElementById('photo-grid');
  if (!grid) return;
  if (state.photos.length === 0) {
    grid.innerHTML = `<div style="font-family:var(--font-mono);font-size:10px;color:var(--muted);padding:16px;letter-spacing:2px;">NO PHOTOS YET</div>`;
    return;
  }
  grid.innerHTML = state.photos.map(p => `
    <div style="position:relative;">
      <img src="${p.data}" class="photo-thumb" title="${p.date}" alt="${p.name}">
      <div style="font-family:var(--font-mono);font-size:8px;color:var(--muted);margin-top:3px;text-align:center;">${p.date}</div>
    </div>
  `).join('');
}

// ══════════════════════════════════════
// SETTINGS
// ══════════════════════════════════════

function openSportSettings() {
  renderSportPickerSettings();
  document.getElementById('sport-settings-modal').style.display = 'flex';
}
function closeSportSettings() {
  document.getElementById('sport-settings-modal').style.display = 'none';
}
function renderSportPickerSettings() {
  const grid = document.getElementById('sport-settings-grid');
  if (!grid) return;
  const customSports = DB.get('customSports', []);
  const allSports = [...getVisibleSports(), ...customSports];
  grid.innerHTML = allSports.map(s => `
    <div class="sport-card ${state.sports.includes(s.id) ? 'selected' : ''}"
         onclick="toggleSportById('${s.id}', this)">
      <div class="sport-icon">${s.icon}</div>
      <div class="sport-name">${s.label}</div>
    </div>
  `).join('');
}

// ── Export / Import / Backup ─────────────────────────────

function exportData() {
  const payload = {
    app: 'RECON',
    version: 2,
    exportedAt: new Date().toISOString(),
    data: {
      sports:    state.sports,
      injured:   state.injured,
      logs:      state.logs,
      pb:        state.pb,
      status:    state.status,
      sleep:     state.sleep,
      nutrition: state.nutrition,
      hydration: state.hydration,
      photos:    state.photos,
    }
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `recon-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Backup downloaded ✓');
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const payload = JSON.parse(e.target.result);
      const d = payload.data || payload;
      if (!confirm('This will replace your current data with the backup. Continue?')) return;
      ['sports','injured','logs','pb','status','sleep','nutrition','hydration','photos'].forEach(k => {
        if (d[k] !== undefined) { state[k] = d[k]; save(k); }
      });
      showToast('Backup restored ✓');
      setTimeout(() => location.reload(), 800);
    } catch (err) {
      alert('Could not read backup file. Make sure it is a valid RECON backup (.json).');
    }
  };
  reader.readAsText(file);
}

function refreshDataStatus() {
  const el = document.getElementById('data-status');
  if (!el) return;
  const counts = {
    'Workout sessions': state.logs.length,
    'Personal bests':   Object.keys(state.pb).length,
    'Ankle entries':    state.status.length,
    'Sleep logs':       state.sleep.length,
    'Nutrition logs':   state.nutrition.length,
    'Progress photos':  state.photos.length,
  };
  // Calculate storage used
  let bytes = 0;
  try {
    for (let k in localStorage) {
      if (k.startsWith('carl_')) bytes += (localStorage[k] || '').length;
    }
  } catch {}
  const kb = (bytes / 1024).toFixed(1);
  el.innerHTML = `
    <table class="data-table" style="margin-bottom:12px;">
      ${Object.entries(counts).map(([k, v]) => `
        <tr><td style="color:var(--muted);">${k}</td><td style="text-align:right;color:var(--bright);font-family:var(--font-mono);">${v}</td></tr>
      `).join('')}
      <tr><td style="color:var(--muted);">Storage used</td><td style="text-align:right;color:var(--gold);font-family:var(--font-mono);">${kb} KB</td></tr>
    </table>
    <div style="font-size:11px;color:var(--green);font-family:var(--font-mono);letter-spacing:1px;">● DATA SAVED ON THIS DEVICE</div>
  `;
}

function clearAllData() {
  if (!confirm('Clear ALL data? This cannot be undone.')) return;
  localStorage.clear();
  location.reload();
}

// ══════════════════════════════════════
// TOAST
// ══════════════════════════════════════

function showToast(msg) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.style.cssText = `
      position:fixed; bottom:80px; left:50%; transform:translateX(-50%) translateY(20px);
      background:var(--ink2); border:1px solid var(--gold); color:var(--gold);
      font-family:var(--font-mono); font-size:11px; letter-spacing:2px; text-transform:uppercase;
      padding:10px 20px; z-index:9998; opacity:0; transition:all 0.2s; pointer-events:none;
      border-radius:var(--r); white-space:nowrap;
    `;
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  toast.style.transform = 'translateX(-50%) translateY(0)';
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(20px)';
  }, 2200);
}

// ══════════════════════════════════════
// PWA
// ══════════════════════════════════════

let deferredPrompt = null;

function setupPWA() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const banner = document.getElementById('pwa-banner');
    if (banner) banner.classList.add('show');
  });
}

function installPWA() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => {
      deferredPrompt = null;
      const banner = document.getElementById('pwa-banner');
      if (banner) banner.classList.remove('show');
    });
  }
}

function dismissPWA() {
  const banner = document.getElementById('pwa-banner');
  if (banner) banner.classList.remove('show');
}

// ══════════════════════════════════════
// SVG ICONS
// ══════════════════════════════════════

function iconHome()   { return `<svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`; }
function iconHeart()  { return `<svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`; }
function iconCal()    { return `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`; }
function iconPen()    { return `<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`; }
function iconTarget() { return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`; }
function iconCheck()  { return `<svg viewBox="0 0 24 24"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`; }
function iconGear()   { return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`; }
