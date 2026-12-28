const player = document.getElementById("audio-player");
const statusBar = document.getElementById("status-bar");
const miniPlayerEl = document.getElementById("mini-player");
const nowPlayingLabelEl = document.getElementById("now-playing-label");
const todayDateEl = document.getElementById("today-date");
const todayNamesEl = document.getElementById("today-names");
const saintsBoxesEl = document.getElementById("saints-boxes");
const toggleMoreSaintsBtn = document.getElementById("btn-toggle-more-saints");
const stationsListEl = document.getElementById("stations-list");
const volumeSlider = document.getElementById("volume-slider");
const playSaintAudioBtn = document.getElementById("btn-play-saint-audio");
const detailBgImgEl = document.getElementById("detail-bg-img");
const familyBadgeCountEl = document.getElementById("family-badge-count");
const familyBackdropEl = document.getElementById("family-backdrop");
const familyDrawerEl = document.getElementById("panel-family");
const familyUpcomingBoxEl = document.getElementById("family-upcoming-box");
const familyFormEl = document.getElementById("family-form");
const familyTypeEl = document.getElementById("family-type");
const familyDayEl = document.getElementById("family-day");
const familyMonthEl = document.getElementById("family-month");
const familyYearEl = document.getElementById("family-year");
const yearRowEl = document.getElementById("year-row");
const familyFormMsgEl = document.getElementById("family-form-msg");
const familyListEl = document.getElementById("family-list");
const currentThemeLabelEl = document.getElementById("current-theme-label");

const STORAGE_KEY = "orthodox_radio_custom_events_v1";
const MAX_VISIBLE_SAINTS = 4;

const THEMES = [
  { id: "byzantine", label: "01. Βυζαντινό Παραδοσιακό" },
  { id: "parchment", label: "02. Μοναστηριακό / Περγαμηνή" },
  { id: "dark-gold", label: "03. Σύγχρονο Σκούρο & Χρυσό" },
  { id: "purple-gold", label: "04. Βαθύ Πορφυρό & Χρυσό" },
  { id: "light-liturgical", label: "05. Φωτεινό Λειτουργικό" },
  { id: "athos", label: "08. Αγιορείτικο / Πέτρα & Ξύλο" },
  { id: "blue-gold", label: "09. Βαθύ Μπλε & Χρυσό" },
  { id: "olive-gold", label: "11. Ελαιώνας & Χρυσό" },
  { id: "marble-gold", label: "12. Μάρμαρο & Χρυσό" },
  { id: "amber-honey", label: "13. Κεχριμπάρι & Μέλι" },
  { id: "sky-gold", label: "14. Ουράνιο & Χρυσό" },
  { id: "emerald-gold", label: "15. Σμαράγδι & Χρυσό" }
];

const GREEK_MONTHS = [
  "Ιανουάριος",
  "Φεβρουάριος",
  "Μάρτιος",
  "Απρίλιος",
  "Μάιος",
  "Ιούνιος",
  "Ιούλιος",
  "Αύγουστος",
  "Σεπτέμβριος",
  "Οκτώβριος",
  "Νοέμβριος",
  "Δεκέμβριος"
];

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

let saintsData = {};
let stationsData = [];
let fixedFamilyEvents = [];
let customFamilyEvents = [];
let currentDateKey = "";
let selectedSaint = null;
let showAllSaints = false;
let currentThemeIndex = 0;

const ALIASES = {
  "μανωλησ": "εμμανουηλ",
  "μανολησ": "εμμανουηλ",
  "μανοσ": "εμμανουηλ",
  "θεμησ": "θεμιστοκλησ",
  "τζενη": "ευγενια",
  "νατασα": "αναστασια",
  "νικοσ": "νικολαοσ",
  "γιωργοσ": "γεωργιοσ",
  "κωστασ": "κωνσταντινοσ"
};

function normalizeGreek(text) {
  const clean = text
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ς/g, "σ");
  return ALIASES[clean] || clean;
}

function applyThemeByIndex(index) {
  currentThemeIndex = index % THEMES.length;
  const theme = THEMES[currentThemeIndex];
  document.body.dataset.theme = theme.id;
  currentThemeLabelEl.textContent = `Ενεργό θέμα: ${theme.label}`;
}

function applyDailyTheme() {
  const now = new Date();
  const dayNumber = Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000
  );
  applyThemeByIndex(dayNumber % THEMES.length);
}

function getTodayKey() {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${mm}-${dd}`;
}

function formatShortDate(dateKey) {
  const [mm, dd] = dateKey.split("-");
  return `${dd}/${mm}`;
}

function getDaysUntil(dateKey) {
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const [mm, dd] = dateKey.split("-").map(Number);
  let targetUtc = Date.UTC(now.getFullYear(), mm - 1, dd);
  if (targetUtc < todayUtc) {
    targetUtc = Date.UTC(now.getFullYear() + 1, mm - 1, dd);
  }
  return Math.round((targetUtc - todayUtc) / 86400000);
}

function getTurningAge(dateKey, birthYear) {
  if (!birthYear) return "";
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const [mm, dd] = dateKey.split("-").map(Number);
  const thisYearUtc = Date.UTC(now.getFullYear(), mm - 1, dd);
  const targetYear = thisYearUtc < todayUtc ? now.getFullYear() + 1 : now.getFullYear();
  const age = targetYear - Number(birthYear);
  return age > 0 ? `κλείνει τα ${age}` : "";
}

function loadCustomEvents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function saveCustomEvents() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customFamilyEvents));
  } catch (err) {
    familyFormMsgEl.textContent = "Δεν ήταν δυνατή η αποθήκευση στη συσκευή.";
  }
}

function getAllFamilyEvents() {
  const fixed = fixedFamilyEvents.map((ev) => ({ ...ev, isFixed: true }));
  const custom = customFamilyEvents.map((ev) => ({ ...ev, isFixed: false }));
  return [...fixed, ...custom].sort((a, b) => getDaysUntil(a.date) - getDaysUntil(b.date));
}

function setStatus(message, type = "") {
  statusBar.textContent = message;
  statusBar.className = "status" + (type ? ` ${type}` : "");
}

function closeFamilyDrawer() {
  familyDrawerEl.classList.add("hidden");
  familyBackdropEl.classList.add("hidden");
}

function openFamilyDrawer() {
  closeAllPanels();
  renderFamilySideAndList();
  familyBackdropEl.classList.remove("hidden");
  familyDrawerEl.classList.remove("hidden");
}

function closeAllPanels() {
  document.querySelectorAll(".panel").forEach((el) => el.classList.add("hidden"));
}

function showPanel(id) {
  closeFamilyDrawer();
  closeAllPanels();
  const target = document.getElementById(id);
  target.classList.remove("hidden");
  target.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function togglePanel(id) {
  const target = document.getElementById(id);
  if (target.classList.contains("hidden")) {
    showPanel(id);
  } else {
    closeAllPanels();
  }
}

async function playAudio(url, label) {
  if (!url) {
    miniPlayerEl.classList.add("hidden");
    setStatus(`Δεν έχει προστεθεί link ήχου για: ${label}`, "error");
    return;
  }

  miniPlayerEl.classList.remove("hidden");
  nowPlayingLabelEl.textContent = `Φορτώνει: ${label}...`;
  setStatus(`Φορτώνει: ${label}...`, "loading");

  player.src = url;
  try {
    await player.play();
    nowPlayingLabelEl.textContent = `🔊 Παίζει: ${label}`;
    setStatus(`Παίζει: ${label}`, "playing");
  } catch (err) {
    if (err && err.name === "AbortError") return;
    miniPlayerEl.classList.add("hidden");
    setStatus("Αποτυχία αναπαραγωγής (έλεγξε το link ή το internet).", "error");
  }
}

function stopAudio() {
  player.pause();
  player.removeAttribute("src");
  player.load();
  miniPlayerEl.classList.add("hidden");
  setStatus("Έτοιμο");
}

player.addEventListener("ended", () => {
  stopAudio();
});

player.addEventListener("error", () => {
  if (!player.getAttribute("src")) return;
  miniPlayerEl.classList.add("hidden");
  setStatus("Πρόβλημα με τον ήχο / τη ροή του σταθμού.", "error");
});

detailBgImgEl.addEventListener("load", () => {
  if (
    selectedSaint &&
    selectedSaint.image &&
    detailBgImgEl.getAttribute("src") === selectedSaint.image
  ) {
    detailBgImgEl.classList.remove("hidden");
  }
});

detailBgImgEl.addEventListener("error", () => {
  if (!detailBgImgEl.getAttribute("src")) return;
  console.warn("Δεν βρέθηκε εικόνα φόντου Αγίου:", detailBgImgEl.getAttribute("src"));
  detailBgImgEl.classList.add("hidden");
});

volumeSlider.addEventListener("input", () => {
  player.volume = Number(volumeSlider.value);
});

player.volume = Number(volumeSlider.value);

function renderFamilySideAndList() {
  const allEvents = getAllFamilyEvents();
  const soonEvents = allEvents.filter((ev) => getDaysUntil(ev.date) <= 7);
  const hasToday = soonEvents.some((ev) => getDaysUntil(ev.date) === 0);

  if (soonEvents.length > 0) {
    familyBadgeCountEl.textContent = String(soonEvents.length);
    familyBadgeCountEl.classList.remove("hidden");
    familyBadgeCountEl.classList.toggle("is-today", hasToday);
  } else {
    familyBadgeCountEl.classList.add("hidden");
  }

  familyUpcomingBoxEl.textContent = "";
  if (soonEvents.length > 0) {
    familyUpcomingBoxEl.classList.remove("hidden");
    soonEvents.forEach((ev) => {
      const days = getDaysUntil(ev.date);
      const kind = ev.type === "birthday" ? "🎂 Γενέθλια" : "🌼 Γιορτή";
      const ageText = ev.type === "birthday" ? getTurningAge(ev.date, ev.year) : "";
      const when =
        days === 0
          ? "ΣΗΜΕΡΑ"
          : days === 1
          ? `Αύριο (${formatShortDate(ev.date)})`
          : `Σε ${days} μέρες (${formatShortDate(ev.date)})`;
      const line = document.createElement("p");
      line.className = days === 0 ? "reminder-line today" : "reminder-line";
      line.textContent = `${when} — ${kind}: ${ev.name}${ageText ? ` (${ageText})` : ""}`;
      familyUpcomingBoxEl.appendChild(line);
    });
  } else {
    familyUpcomingBoxEl.classList.add("hidden");
  }

  familyListEl.textContent = "";
  if (!allEvents.length) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "muted";
    emptyMsg.textContent = "Δεν υπάρχουν ακόμα αποθηκευμένες υπενθυμίσεις.";
    familyListEl.appendChild(emptyMsg);
    return;
  }

  allEvents.forEach((ev) => {
    const days = getDaysUntil(ev.date);
    const row = document.createElement("div");
    row.className = days === 0 ? "family-item is-today" : "family-item";

    const info = document.createElement("div");
    info.className = "family-item-info";

    const nameEl = document.createElement("div");
    nameEl.className = "family-item-name";
    const icon = ev.type === "birthday" ? "🎂" : "🌼";
    nameEl.textContent = `${icon} ${ev.name}`;

    const metaEl = document.createElement("div");
    metaEl.className = "muted";
    const typeWord = ev.type === "birthday" ? "Γενέθλια" : "Γιορτή";
    const ageText = ev.type === "birthday" ? getTurningAge(ev.date, ev.year) : "";
    const whenWord =
      days === 0 ? "Σήμερα!" : days === 1 ? "Αύριο" : `σε ${days} μέρες`;
    metaEl.textContent = `${formatShortDate(ev.date)} • ${typeWord}${
      ageText ? ` (${ageText})` : ""
    } • ${whenWord}`;

    info.append(nameEl, metaEl);
    row.appendChild(info);

    if (ev.isFixed) {
      const badge = document.createElement("span");
      badge.className = "family-badge";
      badge.textContent = "🔒 Σταθερό";
      row.appendChild(badge);
    } else {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-delete";
      delBtn.textContent = "Διαγραφή";
      delBtn.addEventListener("click", () => {
        customFamilyEvents = customFamilyEvents.filter((item) => item.id !== ev.id);
        saveCustomEvents();
        renderFamilySideAndList();
      });
      row.appendChild(delBtn);
    }

    familyListEl.appendChild(row);
  });
}

function populateDateDropdowns() {
  for (let d = 1; d <= 31; d++) {
    const opt = document.createElement("option");
    opt.value = String(d);
    opt.textContent = String(d);
    familyDayEl.appendChild(opt);
  }

  GREEK_MONTHS.forEach((monthName, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx + 1);
    opt.textContent = monthName;
    familyMonthEl.appendChild(opt);
  });

  familyYearEl.max = String(new Date().getFullYear());
}

function updateYearVisibility() {
  if (familyTypeEl.value === "birthday") {
    yearRowEl.classList.remove("hidden");
  } else {
    yearRowEl.classList.add("hidden");
    familyYearEl.value = "";
  }
}

function openSaintDetail(saint) {
  selectedSaint = saint;

  detailBgImgEl.classList.add("hidden");

  if (saint.image) {
    if (detailBgImgEl.getAttribute("src") === saint.image) {
      if (detailBgImgEl.complete && detailBgImgEl.naturalWidth > 0) {
        detailBgImgEl.classList.remove("hidden");
      }
    } else {
      detailBgImgEl.src = saint.image;
    }
  } else {
    detailBgImgEl.removeAttribute("src");
  }

  document.getElementById("detail-saint-name").textContent = saint.name;
  document.getElementById("detail-bio").textContent =
    saint.bio || "Δεν έχει προστεθεί ακόμα βίος για αυτόν τον Άγιο.";
  document.getElementById("detail-apolytikion").textContent =
    saint.apolytikion || "Δεν έχει προστεθεί ακόμα απολυτίκιο.";

  if (saint.audio) {
    playSaintAudioBtn.classList.remove("hidden");
    document.getElementById("detail-audio-note").textContent = "";
  } else {
    playSaintAudioBtn.classList.add("hidden");
    document.getElementById("detail-audio-note").textContent =
      "Δεν έχει προστεθεί ακόμα ηχητικό (.mp3) στον φάκελο audio/.";
  }

  showPanel("panel-saint-detail");
}

function createSaintBox(saint) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "saint-box";

  const avatarWrap = document.createElement("span");
  avatarWrap.className = "saint-avatar-wrap";

  const fallback = document.createElement("span");
  fallback.className = "saint-avatar-fallback";
  fallback.textContent = "☦";
  avatarWrap.appendChild(fallback);

  if (saint.image) {
    const img = document.createElement("img");
    img.className = "saint-avatar";
    img.src = saint.image;
    img.alt = "";
    img.loading = "lazy";
    img.addEventListener("load", () => {
      fallback.classList.add("hidden");
    });
    img.addEventListener("error", () => {
      console.warn("Δεν βρέθηκε εικόνα Αγίου:", saint.image);
      img.remove();
      fallback.classList.remove("hidden");
    });
    avatarWrap.appendChild(img);
  }

  const title = document.createElement("span");
  title.className = "saint-box-title";
  title.textContent = saint.name;

  const arrow = document.createElement("span");
  arrow.className = "saint-box-arrow";
  arrow.textContent = "›";

  btn.append(avatarWrap, title, arrow);

  btn.addEventListener("click", () => {
    openSaintDetail(saint);
  });

  return btn;
}

function renderToday() {
  currentDateKey = getTodayKey();

  const formatted = new Intl.DateTimeFormat("el-GR", {
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(new Date());
  todayDateEl.textContent = formatted;

  saintsBoxesEl.textContent = "";

  const entry = saintsData[currentDateKey];

  if (!entry || !entry.saints || !entry.saints.length) {
    todayNamesEl.textContent = "Δεν υπάρχει ακόμα καταχώριση για σήμερα στο saints.json.";
    toggleMoreSaintsBtn.classList.add("hidden");
    return;
  }

  todayNamesEl.textContent =
    entry.names && entry.names.length
      ? `Γιορτάζουν: ${entry.names.join(", ")}`
      : "";

  const visibleSaints = showAllSaints
    ? entry.saints
    : entry.saints.slice(0, MAX_VISIBLE_SAINTS);

  visibleSaints.forEach((saint) => {
    saintsBoxesEl.appendChild(createSaintBox(saint));
  });

  if (entry.saints.length > MAX_VISIBLE_SAINTS) {
    const remaining = entry.saints.length - MAX_VISIBLE_SAINTS;
    toggleMoreSaintsBtn.textContent = showAllSaints
      ? "Εμφάνιση λιγότερων ▲"
      : `Εμφάνιση περισσότερων (+${remaining}) ▼`;
    toggleMoreSaintsBtn.classList.remove("hidden");
  } else {
    toggleMoreSaintsBtn.classList.add("hidden");
  }
}

function renderStations() {
  stationsListEl.textContent = "";
  stationsData.forEach((station) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-station";
    btn.textContent = station.url
      ? `▶ ${station.name}`
      : `${station.name} (βάλε link στο stations.json)`;
    btn.addEventListener("click", () => {
      playAudio(station.url, station.name);
    });
    stationsListEl.appendChild(btn);
  });
}

function searchByName(query) {
  const resultsEl = document.getElementById("search-results");
  resultsEl.textContent = "";

  const normalizedQuery = normalizeGreek(query);

  if (!normalizedQuery) {
    resultsEl.textContent = "Γράψε ένα όνομα για αναζήτηση.";
    return;
  }

  const matches = [];

  Object.entries(saintsData).forEach(([dateKey, entry]) => {
    const saintTitles = (entry.saints || []).map((s) => s.name);
    const allTerms = [...(entry.names || []), ...saintTitles];
    const found = allTerms.some((term) =>
      normalizeGreek(term).includes(normalizedQuery)
    );
    if (found) matches.push({ dateKey, entry });
  });

  if (!matches.length) {
    const msg = document.createElement("p");
    msg.className = "muted";
    msg.textContent = "Δεν βρέθηκε στις τρέχουσες καταχωρίσεις του saints.json.";
    resultsEl.appendChild(msg);
    return;
  }

  matches.forEach(({ dateKey, entry }) => {
    const box = document.createElement("div");
    box.className = "result-item";

    const title = document.createElement("strong");
    title.textContent = formatShortDate(dateKey);

    const names = document.createElement("div");
    names.className = "muted";
    names.textContent = (entry.names || []).join(", ");

    const saintsContainer = document.createElement("div");
    saintsContainer.className = "result-saints";

    (entry.saints || []).forEach((saint) => {
      saintsContainer.appendChild(createSaintBox(saint));
    });

    box.append(title, names, saintsContainer);
    resultsEl.appendChild(box);
  });
}

async function loadJsonSafe(url, fallback) {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return fallback;
    return await res.json();
  } catch (err) {
    console.warn(`Αδυναμία φόρτωσης ${url}:`, err);
    return fallback;
  }
}

// === ΣΥΝΔΕΣΗ ΚΟΥΜΠΙΩΝ & ΦΟΡΜΩΝ ===

document.getElementById("btn-radio").addEventListener("click", () => {
  togglePanel("panel-stations");
});

document.getElementById("btn-stop").addEventListener("click", stopAudio);

toggleMoreSaintsBtn.addEventListener("click", () => {
  showAllSaints = !showAllSaints;
  renderToday();
});

playSaintAudioBtn.addEventListener("click", () => {
  if (selectedSaint && selectedSaint.audio) {
    playAudio(selectedSaint.audio, selectedSaint.name);
  }
});

document.getElementById("btn-family-side").addEventListener("click", openFamilyDrawer);
document.getElementById("btn-close-family").addEventListener("click", closeFamilyDrawer);
familyBackdropEl.addEventListener("click", closeFamilyDrawer);

document.getElementById("btn-open-calendar").addEventListener("click", () => {
  togglePanel("panel-calendar");
});

document.getElementById("btn-open-ai").addEventListener("click", () => {
  document.getElementById("ai-text").textContent =
    "Πάτα οποιονδήποτε Άγιο για Βίο, Απολυτίκιο και εικόνα στο φόντο. Για γιορτές και γενέθλια της οικογένειας πάτα το κουμπί «Γιορτές» πάνω-δεξιά.";
  togglePanel("panel-ai");
});

document.getElementById("btn-next-theme").addEventListener("click", () => {
  applyThemeByIndex(currentThemeIndex + 1);
});

document.querySelectorAll(".btn-close").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.dataset.close) {
      document.getElementById(btn.dataset.close).classList.add("hidden");
    }
  });
});

document.getElementById("search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  searchByName(document.getElementById("search-input").value);
});

familyTypeEl.addEventListener("change", updateYearVisibility);

familyFormEl.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("family-name").value.trim();
  const type = familyTypeEl.value;
  const day = Number(familyDayEl.value);
  const month = Number(familyMonthEl.value);

  if (!name) {
    familyFormMsgEl.textContent = "Γράψε πρώτα ένα όνομα.";
    return;
  }

  if (day > DAYS_IN_MONTH[month - 1]) {
    familyFormMsgEl.textContent = "Αυτή η ημερομηνία δεν υπάρχει. Έλεγξε ημέρα και μήνα.";
    return;
  }

  const dateKey = `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const newEvent = {
    id: Date.now(),
    name,
    type,
    date: dateKey
  };

  if (type === "birthday" && familyYearEl.value.trim()) {
    const yearNum = Number(familyYearEl.value.trim());
    const currentYear = new Date().getFullYear();
    if (yearNum < 1900 || yearNum > currentYear) {
      familyFormMsgEl.textContent = `Βάλε έτος ανάμεσα στο 1900 και το ${currentYear}.`;
      return;
    }
    newEvent.year = yearNum;
  }

  customFamilyEvents.push(newEvent);
  saveCustomEvents();
  familyFormEl.reset();
  updateYearVisibility();
  renderFamilySideAndList();
  familyFormMsgEl.textContent = `Αποθηκεύτηκε: ${name} (${formatShortDate(dateKey)}).`;
});

async function init() {
  applyDailyTheme();
  populateDateDropdowns();
  updateYearVisibility();
  customFamilyEvents = loadCustomEvents();

  const [loadedSaints, loadedStations, loadedFamily] = await Promise.all([
    loadJsonSafe("saints.json", {}),
    loadJsonSafe("stations.json", []),
    loadJsonSafe("family.json", [])
  ]);

  saintsData = loadedSaints && typeof loadedSaints === "object" ? loadedSaints : {};
  stationsData = Array.isArray(loadedStations) ? loadedStations : [];
  fixedFamilyEvents = Array.isArray(loadedFamily) ? loadedFamily : [];

  if (!Object.keys(saintsData).length && !stationsData.length) {
    setStatus("Σφάλμα φόρτωσης JSON. Άνοιξε τη σελίδα μέσω Live Server!", "error");
  }

  renderToday();
  renderStations();
  renderFamilySideAndList();

  setInterval(() => {
    if (getTodayKey() !== currentDateKey) {
      showAllSaints = false;
      applyDailyTheme();
      renderToday();
      renderFamilySideAndList();
    }
  }, 60000);
}

init();