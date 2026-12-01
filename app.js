(function () {
  "use strict";

  const STORAGE_KEY = "haftaTaom_reja_v1";

  const DAYS = [
    { id: "dushanba", label: "Dushanba", num: 1, jsDay: 1 },
    { id: "seshanba", label: "Seshanba", num: 2, jsDay: 2 },
    { id: "chorshanba", label: "Chorshanba", num: 3, jsDay: 3 },
    { id: "payshanba", label: "Payshanba", num: 4, jsDay: 4 },
    { id: "juma", label: "Juma", num: 5, jsDay: 5 },
    { id: "shanba", label: "Shanba", num: 6, jsDay: 6 },
    { id: "yakshanba", label: "Yakshanba", num: 0, jsDay: 0 },
  ];

  const SAMPLE_PLAN = {
    dushanba: "Mastava",
    seshanba: "Lag‘mon",
    chorshanba: "Sho‘rva",
    payshanba: "Palov",
    juma: "Manti",
    shanba: "Dimlama",
    yakshanba: "Qozon kabob",
  };

  // DOM elements
  const daySelect = document.getElementById("daySelect");
  const mealInput = document.getElementById("mealInput");
  const mealForm = document.getElementById("mealForm");
  const saveMealBtn = document.getElementById("saveMealBtn");
  const removeMealBtn = document.getElementById("removeMealBtn");
  const inputError = document.getElementById("inputError");
  const daysGrid = document.getElementById("daysGrid");
  const plannedCount = document.getElementById("plannedCount");
  const saveStatusText = document.getElementById("saveStatusText");
  const quickChips = document.getElementById("quickChips");
  const loadSampleBtn = document.getElementById("loadSampleBtn");
  const clearAllBtn = document.getElementById("clearAllBtn");

  // Application state
  let plan = loadPlan();
  let selectedDayId = getTodayDayId();
  let clearConfirmTimer = null;
  let isConfirmingClear = false;
  let statusTimer = null;

  function getTodayDayId() {
    const todayJsDay = new Date().getDay();
    const match = DAYS.find((day) => day.jsDay === todayJsDay);
    return match ? match.id : DAYS[0].id;
  }

  function createEmptyPlan() {
    const empty = {};
    for (const day of DAYS) {
      empty[day.id] = "";
    }
    return empty;
  }

  function loadPlan() {
    const base = createEmptyPlan();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return base;
      for (const day of DAYS) {
        if (typeof parsed[day.id] === "string") {
          base[day.id] = parsed[day.id].trim();
        }
      }
      return base;
    } catch (err) {
      showStatus("Saqlash imkoni cheklangan", true);
      return base;
    }
  }

  function savePlan() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
      showStatus("Brauzerda saqlandi");
    } catch (err) {
      showStatus("Saqlashda xatolik yuz berdi", true);
    }
  }

  function showStatus(message, isError = false) {
    saveStatusText.textContent = message;
    const pill = document.getElementById("saveStatus");
    if (isError) {
      pill.style.background = "var(--danger-soft)";
      pill.style.color = "var(--danger)";
    } else {
      pill.style.background = "var(--success-soft)";
      pill.style.color = "var(--success)";
    }
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      saveStatusText.textContent = "Brauzerda saqlandi";
      pill.style.background = "var(--success-soft)";
      pill.style.color = "var(--success)";
    }, 2400);
  }

  function clearError() {
    inputError.hidden = true;
    inputError.textContent = "";
  }

  function showError(message) {
    inputError.textContent = message;
    inputError.hidden = false;
  }

  function selectDay(dayId, focusInput = false) {
    selectedDayId = dayId;
    daySelect.value = dayId;
    clearError();
    syncEditorWithSelectedDay();
    renderDays();

    if (focusInput) {
      mealInput.focus();
      mealInput.select();
      if (window.innerWidth <= 900) {
        mealInput.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }

  function syncEditorWithSelectedDay() {
    const currentMeal = plan[selectedDayId] || "";
    mealInput.value = currentMeal;

    if (currentMeal) {
      saveMealBtn.textContent = "Taomni almashtirish";
      removeMealBtn.hidden = false;
    } else {
      saveMealBtn.textContent = "Taomni saqlash";
      removeMealBtn.hidden = true;
    }
  }

  function updateSummary() {
    const count = DAYS.filter((day) => Boolean(plan[day.id])).length;
    plannedCount.textContent = `${count} / 7 kun belgilangan`;
    clearAllBtn.disabled = count === 0;
    clearAllBtn.style.opacity = count === 0 ? "0.5" : "1";
    clearAllBtn.style.cursor = count === 0 ? "not-allowed" : "pointer";
  }

  function createDayCard(day, todayId) {
    const meal = plan[day.id];
    const isSelected = day.id === selectedDayId;
    const isToday = day.id === todayId;

    const card = document.createElement("article");
    card.className = "day-card" + (isSelected ? " is-selected" : "");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-pressed", String(isSelected));
    card.setAttribute(
      "aria-label",
      `${day.label}: ${meal || "Taom belgilanmagan"}`
    );

    card.addEventListener("click", () => selectDay(day.id));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectDay(day.id, true);
      }
    });

    // Top header: day name and badges
    const top = document.createElement("div");
    top.className = "day-card-top";

    const title = document.createElement("h3");
    title.className = "day-name";
    title.textContent = day.label;

    const badges = document.createElement("div");
    badges.className = "day-badges";

    if (isToday) {
      const todayBadge = document.createElement("span");
      todayBadge.className = "badge badge-today";
      todayBadge.textContent = "Bugun";
      badges.appendChild(todayBadge);
    }

    const numBadge = document.createElement("span");
    numBadge.className = "badge badge-day-num";
    numBadge.textContent = `${day.num}-kun`;
    badges.appendChild(numBadge);

    top.appendChild(title);
    top.appendChild(badges);

    // Middle body: current dinner or empty state
    const body = document.createElement("div");
    body.className = "day-meal-body";

    const mealEl = document.createElement("p");
    if (meal) {
      mealEl.className = "meal-title";
      mealEl.textContent = meal;
    } else {
      mealEl.className = "meal-empty";
      mealEl.textContent = "Taom belgilanmagan";
    }
    body.appendChild(mealEl);

    // Bottom actions
    const actions = document.createElement("div");
    actions.className = "day-card-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "card-btn";
    editBtn.textContent = meal ? "Almashtirish" : "Taom yozish";
    editBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      selectDay(day.id, true);
    });
    actions.appendChild(editBtn);

    if (meal) {
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "card-btn card-btn-remove";
      removeBtn.textContent = "Olib tashlash";
      removeBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        removeMeal(day.id);
      });
      actions.appendChild(removeBtn);
    }

    card.appendChild(top);
    card.appendChild(body);
    card.appendChild(actions);

    return card;
  }

  function renderDays() {
    const todayId = getTodayDayId();
    daysGrid.innerHTML = "";
    for (const day of DAYS) {
      daysGrid.appendChild(createDayCard(day, todayId));
    }
    updateSummary();
  }

  function saveMealForSelectedDay(mealName) {
    const trimmed = mealName.trim();
    if (!trimmed) {
      showError("Iltimos, avval kechki taom nomini yozing.");
      mealInput.focus();
      return;
    }

    clearError();
    plan[selectedDayId] = trimmed;
    savePlan();
    syncEditorWithSelectedDay();
    renderDays();

    const dayLabel = DAYS.find((d) => d.id === selectedDayId)?.label || "";
    showStatus(`${dayLabel} saqlandi`);
  }

  function removeMeal(dayId) {
    if (!plan[dayId]) return;
    plan[dayId] = "";
    savePlan();
    if (dayId === selectedDayId) {
      syncEditorWithSelectedDay();
    }
    renderDays();
    const dayLabel = DAYS.find((d) => d.id === dayId)?.label || "";
    showStatus(`${dayLabel} taomi olib tashlandi`);
  }

  function resetClearConfirm() {
    isConfirmingClear = false;
    clearAllBtn.textContent = "Hammasini tozalash";
    clearTimeout(clearConfirmTimer);
  }

  // Event listeners
  daySelect.addEventListener("change", () => {
    selectDay(daySelect.value, false);
  });

  mealInput.addEventListener("input", () => {
    if (!inputError.hidden) {
      clearError();
    }
  });

  mealForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveMealForSelectedDay(mealInput.value);
  });

  removeMealBtn.addEventListener("click", () => {
    removeMeal(selectedDayId);
  });

  quickChips.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    const mealName = chip.getAttribute("data-meal") || "";
    mealInput.value = mealName;
    clearError();
    mealInput.focus();
  });

  loadSampleBtn.addEventListener("click", () => {
    resetClearConfirm();
    for (const day of DAYS) {
      plan[day.id] = SAMPLE_PLAN[day.id] || "";
    }
    savePlan();
    syncEditorWithSelectedDay();
    renderDays();
    showStatus("Namuna reja yuklandi");
  });

  clearAllBtn.addEventListener("click", () => {
    const hasAny = DAYS.some((day) => Boolean(plan[day.id]));
    if (!hasAny) return;

    if (!isConfirmingClear) {
      isConfirmingClear = true;
      clearAllBtn.textContent = "Tasdiqlash: tozalash";
      clearTimeout(clearConfirmTimer);
      clearConfirmTimer = setTimeout(resetClearConfirm, 3500);
      return;
    }

    resetClearConfirm();
    plan = createEmptyPlan();
    savePlan();
    syncEditorWithSelectedDay();
    renderDays();
    showStatus("Haftalik reja tozalandi");
  });

  // Initial render
  daySelect.value = selectedDayId;
  syncEditorWithSelectedDay();
  renderDays();
})();
