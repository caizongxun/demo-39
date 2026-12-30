/* Solis Breath Studio — Theme Persistence, Breath Pacer, Schedule Filter, Pass Recommender & Reservation */
(function () {
  "use strict";

  var THEME_KEY = "sb_theme_v1";
  var VALID_THEMES = ["sun-clay", "coastal-mist", "evening-stillness"];

  function applyTheme(theme) {
    if (VALID_THEMES.indexOf(theme) === -1) {
      theme = "sun-clay";
    }
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (err) {
      // Ignore storage restrictions in private browsing
    }
    var buttons = document.querySelectorAll("[data-theme-option]");
    buttons.forEach(function (btn) {
      var isMatch = btn.getAttribute("data-theme-option") === theme;
      btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });
  }

  function initThemes() {
    var saved = "sun-clay";
    try {
      saved = localStorage.getItem(THEME_KEY) || "sun-clay";
    } catch (err) {
      saved = "sun-clay";
    }
    applyTheme(saved);

    document.querySelectorAll("[data-theme-option]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.getAttribute("data-theme-option"));
      });
    });
  }

  function initMobileMenu() {
    var toggle = document.getElementById("mobile-menu-toggle");
    var drawer = document.getElementById("mobile-drawer");
    if (!toggle || !drawer) return;

    toggle.addEventListener("click", function () {
      var open = drawer.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        drawer.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* Guided Breath Pacer */
  function initBreathPacer() {
    var patterns = {
      box: {
        name: "Box Breath (4-4-4-4)",
        phases: [
          { label: "Inhale", cue: "Draw air softly through the nose into the lower ribs.", sec: 4, scale: "expand" },
          { label: "Hold", cue: "Rest gently at the top of the breath without tension.", sec: 4, scale: "hold" },
          { label: "Exhale", cue: "Release evenly and lengthen the spine.", sec: 4, scale: "contract" },
          { label: "Pause", cue: "Settle into stillness before the next cycle.", sec: 4, scale: "contract" }
        ]
      },
      calm: {
        name: "Restorative Calm (4-7-8)",
        phases: [
          { label: "Inhale", cue: "Breathe in quietly through the nose for four counts.", sec: 4, scale: "expand" },
          { label: "Hold", cue: "Soften the jaw and shoulders while holding.", sec: 7, scale: "hold" },
          { label: "Exhale", cue: "Slow, unhurried exhale for eight full counts.", sec: 8, scale: "contract" }
        ]
      }
    };

    var activeKey = "box";
    var running = false;
    var phaseIndex = 0;
    var remaining = patterns[activeKey].phases[0].sec;
    var completedCycles = 0;
    var timerId = null;

    var orb = document.getElementById("breath-orb");
    var countEl = document.getElementById("breath-count");
    var phaseEl = document.getElementById("breath-phase");
    var cueEl = document.getElementById("breath-cue");
    var metaEl = document.getElementById("breath-meta");
    var startBtn = document.getElementById("breath-start-btn");
    var resetBtn = document.getElementById("breath-reset-btn");

    function renderPacer() {
      var pat = patterns[activeKey];
      var ph = pat.phases[phaseIndex];
      if (countEl) countEl.textContent = String(remaining);
      if (phaseEl) phaseEl.textContent = running ? ph.label : "Ready — " + ph.label;
      if (cueEl) cueEl.textContent = ph.cue;
      if (metaEl) metaEl.textContent = pat.name + " · Cycles completed: " + completedCycles;
      if (orb) orb.setAttribute("data-scale", running ? ph.scale : "contract");
      if (startBtn) startBtn.textContent = running ? "Pause Pacer" : "Start Pacer";
    }

    function stopTimer() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      running = false;
    }

    function stepSecond() {
      remaining -= 1;
      if (remaining <= 0) {
        var pat = patterns[activeKey];
        phaseIndex += 1;
        if (phaseIndex >= pat.phases.length) {
          phaseIndex = 0;
          completedCycles += 1;
        }
        remaining = pat.phases[phaseIndex].sec;
      }
      renderPacer();
    }

    document.querySelectorAll("[data-breath-pattern]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-breath-pattern");
        if (!patterns[key]) return;
        stopTimer();
        activeKey = key;
        phaseIndex = 0;
        remaining = patterns[activeKey].phases[0].sec;
        completedCycles = 0;
        document.querySelectorAll("[data-breath-pattern]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        renderPacer();
      });
    });

    if (startBtn) {
      startBtn.addEventListener("click", function () {
        if (running) {
          stopTimer();
        } else {
          running = true;
          timerId = setInterval(stepSecond, 1000);
        }
        renderPacer();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        stopTimer();
        phaseIndex = 0;
        remaining = patterns[activeKey].phases[0].sec;
        completedCycles = 0;
        renderPacer();
      });
    }

    renderPacer();
  }

  /* Weekly Class Schedule Filter + Handoff to Reservation Form */
  function setReservationSelection(labelText) {
    var banner = document.getElementById("handoff-banner");
    var bannerText = document.getElementById("handoff-banner-text");
    var selectionInput = document.getElementById("res-selection");
    if (selectionInput) {
      selectionInput.value = labelText;
    }
    if (banner && bannerText) {
      bannerText.textContent = "Selected: " + labelText;
      banner.classList.add("is-visible");
    }
  }

  function initScheduleFilter() {
    var filterBtns = document.querySelectorAll("[data-schedule-filter]");
    var cards = document.querySelectorAll("[data-class-category]");

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-schedule-filter");
        filterBtns.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        cards.forEach(function (card) {
          var cardCat = card.getAttribute("data-class-category");
          var show = cat === "all" || cardCat === cat;
          card.classList.toggle("is-hidden", !show);
        });
      });
    });

    document.querySelectorAll("[data-select-class]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var chosen = btn.getAttribute("data-select-class");
        setReservationSelection(chosen);
        var target = document.getElementById("reserve");
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        }
      });
    });
  }

  /* Personal Practice Rhythm & Pass Recommender */
  function initPracticePlanner() {
    var state = {
      goal: "strength",
      freq: 3,
      time: "morning"
    };

    var goalSequences = {
      strength: {
        morning: ["Mon 07:00 — Morning Solar Vinyasa", "Wed 08:30 — Anacapa Slow Flow", "Fri 07:00 — Morning Solar Vinyasa"],
        midday: ["Tue 12:15 — Pranayama & Spine Reset", "Thu 13:00 — Courtyard Mobility Lab", "Sat 10:00 — Anacapa Slow Flow"],
        evening: ["Mon 17:45 — Anacapa Slow Flow", "Wed 18:30 — Courtyard Mobility Lab", "Fri 18:00 — Candlelit Yin Release"]
      },
      stress: {
        morning: ["Tue 08:30 — Anacapa Slow Flow", "Thu 07:30 — Pranayama & Spine Reset", "Sun 09:30 — Sound & Stillness Nidra"],
        midday: ["Mon 12:15 — Pranayama & Spine Reset", "Wed 12:15 — Pranayama & Spine Reset", "Fri 13:00 — Courtyard Mobility Lab"],
        evening: ["Tue 19:00 — Candlelit Yin Release", "Thu 19:00 — Candlelit Yin Release", "Sun 19:30 — Sound & Stillness Nidra"]
      },
      mobility: {
        morning: ["Mon 08:30 — Anacapa Slow Flow", "Wed 07:30 — Pranayama & Spine Reset", "Sat 09:00 — Courtyard Mobility Lab"],
        midday: ["Tue 13:00 — Courtyard Mobility Lab", "Thu 12:15 — Pranayama & Spine Reset", "Sat 13:00 — Courtyard Mobility Lab"],
        evening: ["Mon 18:30 — Courtyard Mobility Lab", "Wed 19:00 — Candlelit Yin Release", "Fri 17:45 — Anacapa Slow Flow"]
      },
      beginner: {
        morning: ["Tue 08:30 — Anacapa Slow Flow", "Thu 08:30 — Anacapa Slow Flow", "Sun 09:30 — Pranayama & Spine Reset"],
        midday: ["Mon 12:15 — Pranayama & Spine Reset", "Wed 13:00 — Courtyard Mobility Lab", "Fri 12:15 — Pranayama & Spine Reset"],
        evening: ["Tue 17:45 — Anacapa Slow Flow", "Thu 19:00 — Candlelit Yin Release", "Sun 19:30 — Sound & Stillness Nidra"]
      }
    };

    var freqValueEl = document.getElementById("freq-value");
    var passNameEl = document.getElementById("rec-pass-name");
    var passSummaryEl = document.getElementById("rec-pass-summary");
    var costPerClassEl = document.getElementById("rec-cost-per-class");
    var monthlySavingsEl = document.getElementById("rec-monthly-savings");
    var sequenceListEl = document.getElementById("rec-sequence-list");
    var handoffBtn = document.getElementById("planner-handoff-btn");

    var currentPlanLabel = "";

    function computeRecommendation() {
      var monthlyClasses = state.freq * 4;
      var dropInUnit = 28;
      var dropInMonthly = monthlyClasses * dropInUnit;

      var addonMonthly = 0;
      document.querySelectorAll("[data-addon-price]").forEach(function (box) {
        if (box.checked) {
          addonMonthly += Number(box.getAttribute("data-addon-price")) || 0;
        }
      });

      var passName = "";
      var passMonthlyCost = 0;
      var passNote = "";

      if (monthlyClasses <= 4) {
        passName = "5-Class Pack ($120)";
        passMonthlyCost = (120 / 5) * monthlyClasses;
        passNote = "Flexible 90-day validity — ideal for a steady once-a-week sanctuary habit.";
      } else if (monthlyClasses <= 8) {
        passName = "10-Class Pack ($215)";
        passMonthlyCost = (215 / 10) * monthlyClasses;
        passNote = "Best value for 2 classes per week without committing to a monthly auto-renew.";
      } else {
        passName = "Unlimited Sanctuary ($148/mo)";
        passMonthlyCost = 148;
        passNote = "Lowest per-class rate for 3+ sessions weekly, plus priority Courtyard B mat booking.";
      }

      var totalMonthly = passMonthlyCost + addonMonthly;
      var effectivePerClass = totalMonthly / monthlyClasses;
      var savingsVsDropIn = Math.max(0, Math.round(dropInMonthly - passMonthlyCost));

      if (freqValueEl) {
        freqValueEl.textContent = state.freq + (state.freq === 1 ? " class / week" : " classes / week");
      }
      if (passNameEl) passNameEl.textContent = passName;
      if (passSummaryEl) {
        passSummaryEl.textContent = passNote + (addonMonthly > 0 ? " Includes $" + addonMonthly + "/mo in selected studio amenities." : "");
      }
      if (costPerClassEl) costPerClassEl.textContent = "$" + effectivePerClass.toFixed(2);
      if (monthlySavingsEl) monthlySavingsEl.textContent = "$" + savingsVsDropIn + "/mo";

      if (sequenceListEl) {
        var seq = goalSequences[state.goal][state.time] || goalSequences.strength.morning;
        sequenceListEl.innerHTML = "";
        seq.forEach(function (item) {
          var li = document.createElement("li");
          li.textContent = item;
          sequenceListEl.appendChild(li);
        });
      }

      currentPlanLabel = passName + " · " + state.freq + "x/wk (" + state.time + ")";
    }

    document.querySelectorAll("[data-goal-option]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.goal = btn.getAttribute("data-goal-option");
        document.querySelectorAll("[data-goal-option]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        computeRecommendation();
      });
    });

    document.querySelectorAll("[data-time-option]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.time = btn.getAttribute("data-time-option");
        document.querySelectorAll("[data-time-option]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        computeRecommendation();
      });
    });

    var minusBtn = document.getElementById("freq-minus");
    var plusBtn = document.getElementById("freq-plus");
    if (minusBtn) {
      minusBtn.addEventListener("click", function () {
        if (state.freq > 1) {
          state.freq -= 1;
          computeRecommendation();
        }
      });
    }
    if (plusBtn) {
      plusBtn.addEventListener("click", function () {
        if (state.freq < 6) {
          state.freq += 1;
          computeRecommendation();
        }
      });
    }

    document.querySelectorAll("[data-addon-price]").forEach(function (box) {
      box.addEventListener("change", computeRecommendation);
    });

    if (handoffBtn) {
      handoffBtn.addEventListener("click", function () {
        setReservationSelection(currentPlanLabel);
        var target = document.getElementById("reserve");
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        }
      });
    }

    computeRecommendation();
  }

  /* Validated Mat Reservation Form */
  function initReservationForm() {
    var form = document.getElementById("reservation-form");
    var errorBox = document.getElementById("form-error");
    var confirmBox = document.getElementById("confirmation-box");
    var confirmCodeEl = document.getElementById("confirm-code");
    var confirmDetailsEl = document.getElementById("confirm-details");
    var resetBtn = document.getElementById("book-another-btn");
    var clearHandoffBtn = document.getElementById("clear-handoff-btn");

    if (!form) return;

    if (clearHandoffBtn) {
      clearHandoffBtn.addEventListener("click", function () {
        var banner = document.getElementById("handoff-banner");
        var selectionInput = document.getElementById("res-selection");
        if (banner) banner.classList.remove("is-visible");
        if (selectionInput) selectionInput.value = "First Visit — Morning Solar Vinyasa";
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (document.getElementById("res-name").value || "").trim();
      var email = (document.getElementById("res-email").value || "").trim();
      var date = (document.getElementById("res-date").value || "").trim();
      var level = document.getElementById("res-level").value;
      var selection = (document.getElementById("res-selection").value || "").trim();

      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (name.length < 2 || !emailOk || !date) {
        if (errorBox) {
          errorBox.textContent = "Please enter your full name, a valid email address, and your preferred practice date.";
          errorBox.classList.add("is-visible");
        }
        return;
      }

      if (errorBox) errorBox.classList.remove("is-visible");

      var codeNum = 1000 + Math.floor(Math.random() * 9000);
      var refCode = "SB-" + codeNum;

      if (confirmCodeEl) confirmCodeEl.textContent = "Confirmation Code: " + refCode;
      if (confirmDetailsEl) {
        confirmDetailsEl.textContent =
          "Reserved for " + name + " (" + email + ") on " + date + " · " +
          selection + " · Level: " + level + ". Cork mats and organic bolsters are waiting in Courtyard B.";
      }

      form.style.display = "none";
      if (confirmBox) confirmBox.classList.add("is-visible");
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        form.reset();
        form.style.display = "block";
        if (confirmBox) confirmBox.classList.remove("is-visible");
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initThemes();
    initMobileMenu();
    initBreathPacer();
    initScheduleFilter();
    initPracticePlanner();
    initReservationForm();
  });
})();
