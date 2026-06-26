const TOTAL_EXAM_QUESTIONS = 30;
const QUESTION_BANK_SIZE = 100;
const EXAM_SECONDS = 60 * 60;
const HISTORY_KEY = "gastronomy-admission-exam-history-v1";
const DEFAULT_PROFILE_KEY = "gastronomy";

const GASTRONOMY_CATEGORIES = [
  "Aritmetica",
  "Algebra basica",
  "Sistemas de ecuaciones",
  "Geometria analitica",
  "Porcentajes",
  "Fracciones",
  "Regla de tres",
  "Probabilidad basica",
  "Estadistica basica",
  "Interpretacion de graficas",
  "Razonamiento logico",
  "Negocios y gastronomia"
];

const ENGINEERING_CATEGORIES = [
  "Algebra avanzada",
  "Sistemas de ecuaciones",
  "Funciones y graficas",
  "Geometria analitica",
  "Trigonometria",
  "Geometria plana y espacial",
  "Probabilidad y estadistica",
  "Fisica basica",
  "Razonamiento logico-matematico",
  "Problemas tipo ingenieria"
];

const EXAM_PROFILES = {
  gastronomy: {
    label: "Administracion gastronomica",
    shortLabel: "Gastronomia",
    bankSize: QUESTION_BANK_SIZE,
    questionCount: TOTAL_EXAM_QUESTIONS,
    durationSeconds: EXAM_SECONDS,
    categories: GASTRONOMY_CATEGORIES
  },
  engineering: {
    label: "Ingenieria UP V2",
    shortLabel: "Ingenieria UP V2",
    bankSize: 120,
    questionCount: 40,
    durationSeconds: 90 * 60,
    categories: ENGINEERING_CATEGORIES
  }
};

const CATEGORIES = GASTRONOMY_CATEGORIES;

const state = {
  bank: [],
  questions: [],
  answers: [],
  revealed: [],
  currentIndex: 0,
  studentName: "",
  profileKey: DEFAULT_PROFILE_KEY,
  mode: "exam",
  startTime: null,
  timerId: null,
  lastResult: null,
  categoryChart: null
};

const dom = {};

document.addEventListener("DOMContentLoaded", init);

function init() {
  cacheDom();
  bindEvents();
  renderStoredResults();
}

function cacheDom() {
  dom.startScreen = document.querySelector("#startScreen");
  dom.examScreen = document.querySelector("#examScreen");
  dom.resultsScreen = document.querySelector("#resultsScreen");
  dom.startForm = document.querySelector("#startForm");
  dom.studentName = document.querySelector("#studentName");
  dom.profileInputs = document.querySelectorAll("input[name='examProfile']");
  dom.bankSizeValue = document.querySelector("#bankSizeValue");
  dom.introQuestionCount = document.querySelector("#introQuestionCount");
  dom.introBankSize = document.querySelector("#introBankSize");
  dom.clearHistoryBtn = document.querySelector("#clearHistoryBtn");
  dom.historyPreview = document.querySelector("#historyPreview");
  dom.rankingPreview = document.querySelector("#rankingPreview");
  dom.examModeLabel = document.querySelector("#examModeLabel");
  dom.currentQuestionNumber = document.querySelector("#currentQuestionNumber");
  dom.totalQuestions = document.querySelector("#totalQuestions");
  dom.timer = document.querySelector("#timer");
  dom.progressBar = document.querySelector("#progressBar");
  dom.questionCategory = document.querySelector("#questionCategory");
  dom.answeredCount = document.querySelector("#answeredCount");
  dom.questionText = document.querySelector("#questionText");
  dom.optionsList = document.querySelector("#optionsList");
  dom.revealAnswerBtn = document.querySelector("#revealAnswerBtn");
  dom.answerExplanation = document.querySelector("#answerExplanation");
  dom.questionNavigator = document.querySelector("#questionNavigator");
  dom.prevBtn = document.querySelector("#prevBtn");
  dom.nextBtn = document.querySelector("#nextBtn");
  dom.finishBtn = document.querySelector("#finishBtn");
  dom.newAttemptBtn = document.querySelector("#newAttemptBtn");
  dom.scoreValue = document.querySelector("#scoreValue");
  dom.correctValue = document.querySelector("#correctValue");
  dom.percentValue = document.querySelector("#percentValue");
  dom.timeUsedValue = document.querySelector("#timeUsedValue");
  dom.categoryChart = document.querySelector("#categoryChart");
  dom.chartFallback = document.querySelector("#chartFallback");
  dom.opportunityList = document.querySelector("#opportunityList");
  dom.reviewList = document.querySelector("#reviewList");
  dom.reviewFilters = document.querySelectorAll(".filter-button");
}

function bindEvents() {
  dom.startForm.addEventListener("submit", handleStart);
  dom.profileInputs.forEach((input) => {
    input.addEventListener("change", () => updateProfileCopy(input.value));
  });
  dom.prevBtn.addEventListener("click", () => goToQuestion(state.currentIndex - 1));
  dom.nextBtn.addEventListener("click", () => goToQuestion(state.currentIndex + 1));
  dom.revealAnswerBtn.addEventListener("click", revealCurrentAnswer);
  dom.finishBtn.addEventListener("click", () => finishAttempt(false));
  dom.newAttemptBtn.addEventListener("click", resetToStart);
  dom.clearHistoryBtn.addEventListener("click", clearHistory);

  dom.reviewFilters.forEach((button) => {
    button.addEventListener("click", () => {
      dom.reviewFilters.forEach((item) => item.classList.remove("is-active"));
      button.classList.add("is-active");
      renderReview(button.dataset.filter);
    });
  });

  updateProfileCopy(DEFAULT_PROFILE_KEY);
}

function handleStart(event) {
  event.preventDefault();

  const name = dom.studentName.value.trim();
  if (!name) {
    dom.studentName.focus();
    return;
  }

  const modeInput = document.querySelector("input[name='examMode']:checked");
  const profileInput = document.querySelector("input[name='examProfile']:checked");
  state.profileKey = profileInput ? profileInput.value : DEFAULT_PROFILE_KEY;
  const profile = getCurrentProfile();

  state.studentName = name;
  state.mode = modeInput ? modeInput.value : "exam";
  state.bank = createQuestionBank(state.profileKey);
  state.questions = selectRandomQuestions(state.bank, profile.questionCount);
  state.answers = Array(state.questions.length).fill(null);
  state.revealed = Array(state.questions.length).fill(false);
  state.currentIndex = 0;
  state.startTime = Date.now();
  state.lastResult = null;

  startTimer();
  showScreen("exam");
  renderQuestion();
}

function startTimer() {
  window.clearInterval(state.timerId);
  updateTimer();
  state.timerId = window.setInterval(updateTimer, 1000);
}

function updateTimer() {
  const elapsed = getElapsedSeconds();
  const examSeconds = getCurrentProfile().durationSeconds;
  dom.timer.classList.remove("is-warning", "is-danger");

  if (state.mode === "practice") {
    dom.timer.textContent = formatTime(elapsed);
    return;
  }

  const remaining = Math.max(examSeconds - elapsed, 0);
  dom.timer.textContent = formatTime(remaining);

  if (remaining <= 300) dom.timer.classList.add("is-danger");
  else if (remaining <= 900) dom.timer.classList.add("is-warning");

  if (remaining === 0) {
    finishAttempt(true);
  }
}

function getElapsedSeconds() {
  if (!state.startTime) return 0;
  return Math.floor((Date.now() - state.startTime) / 1000);
}

function getCurrentProfile() {
  return EXAM_PROFILES[state.profileKey] || EXAM_PROFILES[DEFAULT_PROFILE_KEY];
}

function updateProfileCopy(profileKey) {
  const profile = EXAM_PROFILES[profileKey] || EXAM_PROFILES[DEFAULT_PROFILE_KEY];
  state.profileKey = profileKey;
  dom.bankSizeValue.textContent = String(profile.bankSize);
  dom.introQuestionCount.textContent = String(profile.questionCount);
  dom.introBankSize.textContent = String(profile.bankSize);
}

function renderQuestion() {
  const question = state.questions[state.currentIndex];
  const profile = getCurrentProfile();
  const answered = state.answers.filter((answer) => answer !== null).length;
  const progress = ((state.currentIndex + 1) / state.questions.length) * 100;

  dom.examModeLabel.textContent = `${profile.shortLabel} · ${state.mode === "exam" ? "Modo examen cronometrado" : "Modo practica libre"}`;
  dom.currentQuestionNumber.textContent = String(state.currentIndex + 1);
  dom.totalQuestions.textContent = String(state.questions.length);
  dom.progressBar.style.width = `${progress}%`;
  dom.questionCategory.textContent = question.category;
  dom.answeredCount.textContent = `${answered} respondidas`;
  dom.questionText.textContent = question.prompt;
  dom.prevBtn.disabled = state.currentIndex === 0;
  dom.nextBtn.disabled = state.currentIndex === state.questions.length - 1;

  renderOptions(question);
  renderExplanation(question);
  renderNavigator();
}

function renderOptions(question) {
  dom.optionsList.innerHTML = "";

  question.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option-card";
    if (state.answers[state.currentIndex] === index) {
      button.classList.add("is-selected");
    }
    if (state.revealed[state.currentIndex] && index === question.correctIndex) {
      button.classList.add("is-correct");
    }
    if (
      state.revealed[state.currentIndex] &&
      state.answers[state.currentIndex] === index &&
      index !== question.correctIndex
    ) {
      button.classList.add("is-wrong");
    }

    const letter = document.createElement("span");
    letter.className = "option-letter";
    letter.textContent = String.fromCharCode(65 + index);

    const text = document.createElement("span");
    text.textContent = option;

    button.append(letter, text);
    button.addEventListener("click", () => selectAnswer(index));
    dom.optionsList.appendChild(button);
  });
}

function renderNavigator() {
  dom.questionNavigator.innerHTML = "";

  state.questions.forEach((_, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "question-dot";
    button.textContent = String(index + 1);
    button.setAttribute("aria-label", `Ir a pregunta ${index + 1}`);

    if (index === state.currentIndex) button.classList.add("is-current");
    if (state.answers[index] !== null) button.classList.add("is-answered");
    if (state.revealed[index]) button.classList.add("is-revealed");

    button.addEventListener("click", () => goToQuestion(index));
    dom.questionNavigator.appendChild(button);
  });
}

function renderExplanation(question) {
  const isRevealed = state.revealed[state.currentIndex];
  const correctAnswer = question.options[question.correctIndex];

  dom.revealAnswerBtn.textContent = isRevealed ? "Ocultar procedimiento" : "Ver respuesta y procedimiento";
  dom.answerExplanation.hidden = !isRevealed;

  if (!isRevealed) {
    dom.answerExplanation.innerHTML = "";
    return;
  }

  dom.answerExplanation.innerHTML = `
    <div>
      <strong>Respuesta correcta:</strong>
      <span>${escapeHtml(correctAnswer)}</span>
    </div>
    <p><strong>Como llegar a ella:</strong> ${escapeHtml(question.explanation)}</p>
  `;
}

function revealCurrentAnswer() {
  if (state.revealed[state.currentIndex]) {
    state.revealed[state.currentIndex] = false;
    renderQuestion();
    return;
  }

  if (state.mode === "exam") {
    const shouldReveal = window.confirm("Revelar la respuesta durante el modo examen puede afectar tu simulacro. ¿Deseas verla de todos modos?");
    if (!shouldReveal) return;
  }

  state.revealed[state.currentIndex] = true;
  renderQuestion();
}

function selectAnswer(optionIndex) {
  state.answers[state.currentIndex] = optionIndex;
  renderQuestion();
}

function goToQuestion(index) {
  if (index < 0 || index >= state.questions.length) return;
  state.currentIndex = index;
  renderQuestion();
}

function finishAttempt(autoFinish) {
  if (!state.questions.length) return;

  const unanswered = state.answers.filter((answer) => answer === null).length;
  if (!autoFinish && unanswered > 0) {
    const shouldFinish = window.confirm(`Te faltan ${unanswered} preguntas por responder. ¿Quieres finalizar el intento?`);
    if (!shouldFinish) return;
  }

  window.clearInterval(state.timerId);
  state.timerId = null;

  const result = calculateResult(autoFinish);
  state.lastResult = result;
  saveResult(result);
  renderResults(result);
  showScreen("results");
}

function calculateResult(autoFinish) {
  const elapsed = state.mode === "exam" ? Math.min(getElapsedSeconds(), getCurrentProfile().durationSeconds) : getElapsedSeconds();
  const details = state.questions.map((question, index) => {
    const selectedIndex = state.answers[index];
    const isCorrect = selectedIndex === question.correctIndex;

    return {
      question,
      selectedIndex,
      isCorrect,
      selectedAnswer: selectedIndex === null ? "Sin responder" : question.options[selectedIndex],
      correctAnswer: question.options[question.correctIndex]
    };
  });

  const correct = details.filter((detail) => detail.isCorrect).length;
  const percent = (correct / state.questions.length) * 100;
  const categoryStats = buildCategoryStats(details);

  return {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    studentName: state.studentName,
    mode: state.mode,
    date: new Date().toISOString(),
    total: state.questions.length,
    correct,
    score: Math.round(percent),
    percent,
    elapsed,
    autoFinish,
    categoryStats,
    details
  };
}

function buildCategoryStats(details) {
  const stats = {};

  details.forEach((detail) => {
    const category = detail.question.category;
    if (!stats[category]) {
      stats[category] = { total: 0, correct: 0, percent: 0 };
    }

    stats[category].total += 1;
    if (detail.isCorrect) stats[category].correct += 1;
  });

  Object.values(stats).forEach((item) => {
    item.percent = item.total ? (item.correct / item.total) * 100 : 0;
  });

  return stats;
}

function renderResults(result) {
  dom.scoreValue.textContent = String(result.score);
  dom.correctValue.textContent = `${result.correct}/${result.total}`;
  dom.percentValue.textContent = `${result.percent.toFixed(1)}%`;
  dom.timeUsedValue.textContent = formatTime(result.elapsed);

  renderCategoryChart(result.categoryStats);
  renderOpportunities(result.categoryStats);
  renderReview("all");
  renderStoredResults();
}

function renderCategoryChart(stats) {
  const labels = Object.keys(stats);
  const values = labels.map((label) => Math.round(stats[label].percent));

  if (state.categoryChart) {
    state.categoryChart.destroy();
    state.categoryChart = null;
  }

  renderFallbackBars(stats);

  if (!window.Chart) {
    dom.categoryChart.style.display = "none";
    dom.chartFallback.classList.add("is-visible");
    return;
  }

  dom.categoryChart.style.display = "block";
  dom.chartFallback.classList.remove("is-visible");

  state.categoryChart = new Chart(dom.categoryChart, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "% de aciertos",
        data: values,
        backgroundColor: values.map((value) => value >= 80 ? "#0f8a5f" : value >= 60 ? "#1d5d9b" : "#b7791f"),
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          ticks: {
            callback: (value) => `${value}%`
          }
        }
      },
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: (context) => `${context.parsed.y}% de aciertos`
          }
        }
      }
    }
  });
}

function renderFallbackBars(stats) {
  dom.chartFallback.innerHTML = "";

  Object.entries(stats).forEach(([category, item]) => {
    const row = document.createElement("div");
    row.className = "fallback-row";
    row.innerHTML = `
      <div class="fallback-label">
        <span>${escapeHtml(category)}</span>
        <span>${Math.round(item.percent)}%</span>
      </div>
      <div class="fallback-track">
        <div class="fallback-fill" style="width: ${Math.round(item.percent)}%"></div>
      </div>
    `;
    dom.chartFallback.appendChild(row);
  });
}

function renderOpportunities(stats) {
  const entries = Object.entries(stats)
    .map(([category, item]) => ({ category, ...item }))
    .sort((a, b) => a.percent - b.percent);

  const weakAreas = entries.filter((item) => item.percent < 70);
  dom.opportunityList.innerHTML = "";

  if (!weakAreas.length) {
    const item = document.createElement("div");
    item.className = "opportunity-item good";
    item.innerHTML = "<strong>Buen equilibrio general</strong>Tu desempeno fue solido en las categorias evaluadas. Mantente practicando con problemas aplicados para conservar el ritmo.";
    dom.opportunityList.appendChild(item);
    return;
  }

  weakAreas.forEach((area) => {
    const item = document.createElement("div");
    item.className = "opportunity-item warning";
    item.innerHTML = `
      <strong>${escapeHtml(area.category)}: ${Math.round(area.percent)}%</strong>
      Repasa ejercicios de esta categoria y revisa las explicaciones de tus reactivos incorrectos.
    `;
    dom.opportunityList.appendChild(item);
  });
}

function renderReview(filter) {
  if (!state.lastResult) return;

  const details = filter === "incorrect"
    ? state.lastResult.details.filter((detail) => !detail.isCorrect)
    : state.lastResult.details;

  dom.reviewList.innerHTML = "";

  if (!details.length) {
    dom.reviewList.innerHTML = '<div class="empty-state">No hay respuestas incorrectas en este intento.</div>';
    return;
  }

  details.forEach((detail, index) => {
    const originalIndex = state.lastResult.details.indexOf(detail) + 1;
    const item = document.createElement("article");
    item.className = `review-item ${detail.isCorrect ? "correct" : "incorrect"}`;
    item.innerHTML = `
      <p class="review-question">${originalIndex}. ${escapeHtml(detail.question.prompt)}</p>
      <div class="review-meta">
        <span><strong>Categoria:</strong> ${escapeHtml(detail.question.category)}</span>
        <span><strong>Tu respuesta:</strong> ${escapeHtml(detail.selectedAnswer)}</span>
        <span><strong>Respuesta correcta:</strong> ${escapeHtml(detail.correctAnswer)}</span>
      </div>
      <p class="review-explanation"><strong>Como llegar a ella:</strong> ${escapeHtml(detail.question.explanation)}</p>
    `;
    dom.reviewList.appendChild(item);
  });
}

function saveResult(result) {
  const history = getHistory();
  const compact = {
    id: result.id,
    studentName: result.studentName,
    mode: result.mode,
    date: result.date,
    total: result.total,
    correct: result.correct,
    score: result.score,
    percent: result.percent,
    elapsed: result.elapsed,
    categoryStats: result.categoryStats
  };

  history.unshift(compact);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 30)));
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function renderStoredResults() {
  const history = getHistory();
  renderHistory(history);
  renderRanking(history);
}

function renderHistory(history) {
  dom.historyPreview.innerHTML = "";

  if (!history.length) {
    dom.historyPreview.textContent = "Aun no hay intentos guardados. Inicia un simulacro para crear tu historial.";
    return;
  }

  history.slice(0, 5).forEach((attempt) => {
    const item = document.createElement("div");
    item.className = "history-item";
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(attempt.studentName)}</strong>
        <small>${formatDate(attempt.date)} · ${attempt.mode === "exam" ? "Examen" : "Practica"}</small>
      </div>
      <div>
        <strong>${attempt.score}</strong>
        <small>${formatTime(attempt.elapsed)}</small>
      </div>
    `;
    dom.historyPreview.appendChild(item);
  });
}

function renderRanking(history) {
  dom.rankingPreview.innerHTML = "";

  if (!history.length) {
    dom.rankingPreview.innerHTML = '<li class="empty-state">Sin resultados.</li>';
    return;
  }

  [...history]
    .sort((a, b) => b.score - a.score || a.elapsed - b.elapsed)
    .slice(0, 5)
    .forEach((attempt) => {
      const item = document.createElement("li");
      item.innerHTML = `<strong>${attempt.score} pts</strong> · ${escapeHtml(attempt.studentName)} <small>${formatTime(attempt.elapsed)}</small>`;
      dom.rankingPreview.appendChild(item);
    });
}

function clearHistory() {
  const shouldClear = window.confirm("¿Deseas eliminar el historial y ranking guardados en este navegador?");
  if (!shouldClear) return;
  localStorage.removeItem(HISTORY_KEY);
  renderStoredResults();
}

function resetToStart() {
  window.clearInterval(state.timerId);
  state.timerId = null;
  state.questions = [];
  state.answers = [];
  state.revealed = [];
  state.currentIndex = 0;
  state.startTime = null;
  showScreen("start");
}

function showScreen(screen) {
  dom.startScreen.classList.toggle("is-active", screen === "start");
  dom.examScreen.classList.toggle("is-active", screen === "exam");
  dom.resultsScreen.classList.toggle("is-active", screen === "results");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Banco de preguntas: distribuye los reactivos segun el perfil seleccionado.
function createQuestionBank(profileKey = state.profileKey) {
  const profile = EXAM_PROFILES[profileKey] || EXAM_PROFILES[DEFAULT_PROFILE_KEY];
  const factoriesByCategory = getFactoriesByProfile(profileKey);

  const bank = [];
  const baseQuestionsPerCategory = Math.floor(profile.bankSize / profile.categories.length);
  const extraQuestions = profile.bankSize % profile.categories.length;

  profile.categories.forEach((category, categoryIndex) => {
    const factories = factoriesByCategory[category];
    const questionsForCategory = baseQuestionsPerCategory + (categoryIndex < extraQuestions ? 1 : 0);

    for (let index = 0; index < questionsForCategory; index += 1) {
      const question = factories[index % factories.length]();
      question.id = `${profileKey}-${category}-${index + 1}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      question.category = category;
      bank.push(question);
    }
  });

  return shuffle(bank);
}

function getFactoriesByProfile(profileKey) {
  if (profileKey === "engineering") {
    return {
      "Algebra avanzada": [engQuadraticRoots, engInequality, engExponents, engRadicals, engPolynomialValue],
      "Sistemas de ecuaciones": [systemsTickets, systemsIngredients, systemsTwoProducts, systemsCosts, systemsAge],
      "Funciones y graficas": [engLinearZero, engFunctionComposition, engQuadraticVertex, engFunctionTable, engRateGraph],
      "Geometria analitica": [analyticSlope, analyticDistance, analyticMidpoint, analyticLineEquation, engCircleEquation],
      "Trigonometria": [engRightTriangle, engCosineValue, engAngleElevation, engTrigIdentity, engVectorMagnitude],
      "Geometria plana y espacial": [engTriangleArea, engSimilarTriangles, engCircleArea, engCylinderVolume, engPolygonInterior],
      "Probabilidad y estadistica": [engCombinations, engWeightedProbability, engExpectedValue, engMedianData, engCorrelation],
      "Fisica basica": [engUniformMotion, engOhmLaw, engDensity, engForce, engKineticEnergy],
      "Razonamiento logico-matematico": [logicArithmeticSequence, logicGeometricSequence, engLogicOrder, engTruthConditional, engGridPattern],
      "Problemas tipo ingenieria": [engUnitConversion, engScaleDrawing, engFlowRate, engTolerance, engResistorSeries]
    };
  }

  return {
    "Aritmetica": [arithmeticRevenue, arithmeticOperations, arithmeticInventory, arithmeticTickets, arithmeticPackages],
    "Algebra basica": [algebraLinear, algebraFraction, algebraBudget, algebraEvaluate, algebraPerimeter],
    "Sistemas de ecuaciones": [systemsTickets, systemsIngredients, systemsTwoProducts, systemsCosts, systemsAge],
    "Geometria analitica": [analyticSlope, analyticDistance, analyticMidpoint, analyticLineEquation, analyticIntercept],
    "Porcentajes": [percentDiscount, percentIncrease, percentPartOfTotal, percentTip, percentOriginalPrice],
    "Fracciones": [fractionAdd, fractionOfAmount, fractionRecipe, fractionRemaining, fractionCompare],
    "Regla de tres": [proportionPrice, proportionServings, proportionProduction, proportionInverseWork, proportionFuel],
    "Probabilidad basica": [probabilityBag, probabilityDie, probabilityMenu, probabilityStudents, probabilityCards],
    "Estadistica basica": [statsMean, statsMedian, statsMode, statsRange, statsWeighted],
    "Interpretacion de graficas": [chartHighest, chartDifference, chartTotal, chartGrowth, chartShare],
    "Razonamiento logico": [logicArithmeticSequence, logicGeometricSequence, logicSyllogism, logicConditional, logicOrder],
    "Negocios y gastronomia": [businessFoodCost, businessProfit, businessBreakEven, businessInventory, businessAverageTicket]
  };
}

function question(prompt, correctAnswer, distractors, explanation) {
  const options = uniqueOptions([String(correctAnswer), ...distractors.map(String)]);
  const shuffledOptions = shuffle(options).slice(0, 4);
  return {
    prompt,
    options: shuffledOptions,
    correctIndex: shuffledOptions.indexOf(String(correctAnswer)),
    explanation
  };
}

function uniqueOptions(values) {
  const clean = [];
  values.forEach((value) => {
    if (!clean.includes(value)) clean.push(value);
  });

  let attempt = 1;
  while (clean.length < 4) {
    const candidate = fallbackOption(clean[0], attempt);
    if (!clean.includes(candidate)) {
      clean.push(candidate);
    }
    attempt += 1;
  }

  return clean;
}

function fallbackOption(correctAnswer, attempt) {
  const moneyMatch = correctAnswer.match(/^\$([\d,.]+)/);
  if (moneyMatch) {
    const value = Number(moneyMatch[1].replaceAll(",", ""));
    return money(value + attempt * 17);
  }

  const probabilityMatch = correctAnswer.match(/^(\d+)\/(\d+) \(/);
  if (probabilityMatch) {
    const numerator = Number(probabilityMatch[1]);
    const denominator = Number(probabilityMatch[2]);
    const candidates = [numerator + attempt, Math.max(1, numerator - attempt), Math.max(1, denominator - numerator), denominator];
    const safeNumerator = Math.min(denominator, candidates[(attempt - 1) % candidates.length]);
    return probabilityText(safeNumerator, denominator);
  }

  const percentMatch = correctAnswer.match(/^(-?\d+(?:\.\d+)?)%$/);
  if (percentMatch) {
    return `${roundOne(Number(percentMatch[1]) + attempt * 5)}%`;
  }

  const fractionWithSuffixMatch = correctAnswer.match(/^(-?\d+)\/(\d+)(.*)$/);
  if (fractionWithSuffixMatch) {
    const numerator = Number(fractionWithSuffixMatch[1]);
    const denominator = Number(fractionWithSuffixMatch[2]);
    const suffix = fractionWithSuffixMatch[3] || "";
    return `${fractionText(numerator + attempt, denominator)}${suffix}`;
  }

  const numberWithSuffixMatch = correctAnswer.match(/^(-?\d+(?:\.\d+)?)\s(.+)$/);
  if (numberWithSuffixMatch) {
    const value = Number(numberWithSuffixMatch[1]);
    const suffix = numberWithSuffixMatch[2];
    return `${roundOne(value + attempt)} ${suffix}`;
  }

  const numberMatch = correctAnswer.match(/^(-?\d+(?:\.\d+)?)$/);
  if (numberMatch) {
    return String(roundOne(Number(numberMatch[1]) + attempt));
  }

  const textOptions = ["No se puede determinar", "Ninguna de las anteriores", "Falta informacion"];
  return textOptions[(attempt - 1) % textOptions.length];
}

function arithmeticRevenue() {
  const dishes = rand(18, 42);
  const drinks = rand(20, 55);
  const desserts = rand(10, 28);
  const dishPrice = rand(65, 95);
  const drinkPrice = rand(18, 32);
  const dessertPrice = rand(35, 55);
  const total = dishes * dishPrice + drinks * drinkPrice + desserts * dessertPrice;

  return question(
    `En una muestra gastronomica se vendieron ${dishes} platillos de $${dishPrice}, ${drinks} bebidas de $${drinkPrice} y ${desserts} postres de $${dessertPrice}. ¿Cual fue el ingreso total?`,
    money(total),
    [money(total + dishPrice), money(total - dessertPrice), money(total + drinkPrice * 2)],
    `Se multiplica cada cantidad por su precio y se suman los ingresos: ${dishes} x ${dishPrice} + ${drinks} x ${drinkPrice} + ${desserts} x ${dessertPrice} = ${total}.`
  );
}

function arithmeticOperations() {
  const a = rand(12, 45);
  const b = rand(4, 12);
  const c = rand(6, 18);
  const d = rand(8, 30);
  const result = a + b * c - d;

  return question(
    `Calcula la operacion ${a} + ${b} x ${c} - ${d}.`,
    String(result),
    [String((a + b) * c - d), String(result + b), String(result - c)],
    `Primero se resuelve la multiplicacion: ${b} x ${c} = ${b * c}. Luego ${a} + ${b * c} - ${d} = ${result}.`
  );
}

function arithmeticInventory() {
  const boxes = rand(6, 14);
  const units = rand(18, 30);
  const used = rand(35, 90);
  const total = boxes * units - used;

  return question(
    `Una cocina recibe ${boxes} cajas con ${units} servilletas cada una. Si se usan ${used} servilletas en un evento, ¿cuantas quedan?`,
    String(total),
    [String(total + units), String(boxes + units - used), String(total - boxes)],
    `El total inicial es ${boxes} x ${units} = ${boxes * units}. Despues se restan las ${used} utilizadas: ${boxes * units} - ${used} = ${total}.`
  );
}

function arithmeticTickets() {
  const adults = rand(24, 70);
  const students = rand(12, 35);
  const adultPrice = rand(80, 130);
  const studentPrice = rand(45, 75);
  const total = adults * adultPrice + students * studentPrice;

  return question(
    `Para una clase muestra entraron ${adults} visitantes con boleto de $${adultPrice} y ${students} estudiantes con boleto de $${studentPrice}. ¿Cuanto se recaudo?`,
    money(total),
    [money(total + adultPrice), money(total - studentPrice * 2), money((adults + students) * studentPrice)],
    `Se calcula cada grupo por separado y se suma: ${adults} x ${adultPrice} + ${students} x ${studentPrice} = ${total}.`
  );
}

function arithmeticPackages() {
  const trays = rand(7, 16);
  const pieces = rand(12, 24);
  const reserve = rand(10, 35);
  const result = trays * pieces + reserve;

  return question(
    `Se preparan ${trays} charolas con ${pieces} canapes cada una y se agregan ${reserve} canapes de reserva. ¿Cuantos canapes hay en total?`,
    String(result),
    [String(trays + pieces + reserve), String(result - reserve), String(result + pieces)],
    `Primero se multiplican charolas por piezas: ${trays} x ${pieces} = ${trays * pieces}. Luego se agregan ${reserve}: total ${result}.`
  );
}

function algebraLinear() {
  const a = rand(2, 9);
  const x = rand(4, 18);
  const b = rand(5, 35);
  const c = a * x + b;

  return question(
    `Resuelve la ecuacion ${a}x + ${b} = ${c}.`,
    `x = ${x}`,
    [`x = ${x + 1}`, `x = ${Math.max(1, x - 2)}`, `x = ${c - b}`],
    `Se resta ${b} a ambos lados: ${a}x = ${c - b}. Luego se divide entre ${a}: x = ${x}.`
  );
}

function algebraFraction() {
  const den = rand(2, 8);
  const x = rand(6, 24);
  const add = rand(3, 12);
  const total = x / den + add;
  const adjustedX = den * rand(4, 14);
  const adjustedTotal = adjustedX / den + add;

  return question(
    `Resuelve la ecuacion x/${den} + ${add} = ${adjustedTotal}.`,
    `x = ${adjustedX}`,
    [`x = ${adjustedX + den}`, `x = ${adjustedTotal - add}`, `x = ${adjustedX - den}`],
    `Se resta ${add}: x/${den} = ${adjustedTotal - add}. Despues se multiplica por ${den}: x = ${adjustedX}.`
  );
}

function algebraBudget() {
  const fixed = rand(180, 420);
  const perUnit = rand(18, 45);
  const units = rand(8, 24);
  const budget = fixed + perUnit * units;

  return question(
    `El costo de un taller es C = ${fixed} + ${perUnit}n. Si el presupuesto fue de $${budget}, ¿cuantos participantes hubo?`,
    `${units} participantes`,
    [`${units + 3} participantes`, `${Math.max(1, units - 2)} participantes`, `${Math.round(budget / perUnit)} participantes`],
    `Se sustituye C por ${budget}: ${budget} = ${fixed} + ${perUnit}n. Restando ${fixed} queda ${perUnit}n = ${budget - fixed}; al dividir entre ${perUnit}, n = ${units}.`
  );
}

function algebraEvaluate() {
  const x = rand(3, 12);
  const y = rand(2, 9);
  const a = rand(2, 6);
  const b = rand(3, 8);
  const value = a * x + b * y;

  return question(
    `Si x = ${x} y y = ${y}, ¿cuanto vale ${a}x + ${b}y?`,
    String(value),
    [String(a + x + b + y), String(value + a), String(value - b)],
    `Se sustituyen los valores: ${a}(${x}) + ${b}(${y}) = ${a * x} + ${b * y} = ${value}.`
  );
}

function algebraPerimeter() {
  const width = rand(4, 12);
  const length = rand(9, 22);
  const perimeter = 2 * length + 2 * width;

  return question(
    `Un area de cocina rectangular tiene ancho de ${width} m y perimetro de ${perimeter} m. ¿Cual es su largo?`,
    `${length} m`,
    [`${length + width} m`, `${Math.max(1, length - 3)} m`, `${perimeter / 2} m`],
    `El perimetro de un rectangulo es 2l + 2a. Entonces 2l + 2(${width}) = ${perimeter}; 2l = ${perimeter - 2 * width}; l = ${length} m.`
  );
}

function systemsTickets() {
  const adultPrice = rand(80, 140);
  const studentPrice = rand(35, 70);
  const adults = rand(8, 24);
  const students = rand(10, 32);
  const totalPeople = adults + students;
  const totalMoney = adultPrice * adults + studentPrice * students;

  return question(
    `En un evento se vendieron ${totalPeople} boletos entre adultos y estudiantes. El boleto adulto costo $${adultPrice}, el de estudiante $${studentPrice}, y se recaudaron $${totalMoney}. ¿Cuantos boletos de adulto se vendieron?`,
    `${adults} adultos`,
    [`${students} adultos`, `${Math.max(1, adults - 3)} adultos`, `${adults + 4} adultos`],
    `Sea a el numero de adultos y e el de estudiantes. El sistema es a + e = ${totalPeople} y ${adultPrice}a + ${studentPrice}e = ${totalMoney}. Sustituyendo e = ${totalPeople} - a: ${adultPrice}a + ${studentPrice}(${totalPeople} - a) = ${totalMoney}. Al resolver, a = ${adults}.`
  );
}

function systemsIngredients() {
  const flour = rand(2, 6);
  const sugar = rand(3, 8);
  const breadFlour = rand(3, 5);
  const cakeFlour = rand(1, 3);
  const breadSugar = rand(1, 2);
  const cakeSugar = rand(3, 5);
  const totalFlour = breadFlour * flour + cakeFlour * sugar;
  const totalSugar = breadSugar * flour + cakeSugar * sugar;

  return question(
    `Una panaderia preparo panes y pasteles. Cada pan usa ${breadFlour} kg de harina y ${breadSugar} kg de azucar; cada pastel usa ${cakeFlour} kg de harina y ${cakeSugar} kg de azucar. Si se usaron ${totalFlour} kg de harina y ${totalSugar} kg de azucar, ¿cuantos panes se prepararon?`,
    `${flour} panes`,
    [`${sugar} panes`, `${flour + 2} panes`, `${Math.max(1, flour - 1)} panes`],
    `Sea p panes y t pasteles. El sistema es ${breadFlour}p + ${cakeFlour}t = ${totalFlour} y ${breadSugar}p + ${cakeSugar}t = ${totalSugar}. Al eliminar una variable o sustituir, se obtiene p = ${flour} y t = ${sugar}.`
  );
}

function systemsTwoProducts() {
  const tacos = rand(12, 30);
  const drinks = rand(10, 26);
  const tacoPrice = rand(18, 32);
  const drinkPrice = rand(12, 25);
  const totalItems = tacos + drinks;
  const totalSales = tacos * tacoPrice + drinks * drinkPrice;

  return question(
    `En una cafeteria se vendieron ${totalItems} articulos entre tacos y bebidas. Cada taco costo $${tacoPrice} y cada bebida $${drinkPrice}. Si el total fue $${totalSales}, ¿cuantas bebidas se vendieron?`,
    `${drinks} bebidas`,
    [`${tacos} bebidas`, `${Math.max(1, drinks - 4)} bebidas`, `${drinks + 3} bebidas`],
    `Sea t el numero de tacos y b el de bebidas. t + b = ${totalItems}; ${tacoPrice}t + ${drinkPrice}b = ${totalSales}. Sustituye t = ${totalItems} - b y resuelve: b = ${drinks}.`
  );
}

function systemsCosts() {
  const x = rand(4, 12);
  const y = rand(5, 15);
  const a1 = rand(2, 5);
  const b1 = rand(3, 6);
  let a2 = rand(4, 8);
  let b2 = rand(1, 4);

  while (a1 * b2 - a2 * b1 === 0) {
    a2 = rand(4, 8);
    b2 = rand(1, 4);
  }

  const c1 = a1 * x + b1 * y;
  const c2 = a2 * x + b2 * y;

  return question(
    `Resuelve el sistema: ${a1}x + ${b1}y = ${c1} y ${a2}x + ${b2}y = ${c2}. ¿Cual es el valor de x?`,
    `x = ${x}`,
    [`x = ${y}`, `x = ${Math.max(1, x - 2)}`, `x = ${x + 3}`],
    `Una forma es eliminar y. Al combinar las ecuaciones para cancelar la variable y y luego despejar, se obtiene x = ${x}. Sustituyendo en cualquiera de las ecuaciones tambien se obtiene y = ${y}.`
  );
}

function systemsAge() {
  const older = rand(22, 38);
  const younger = rand(16, older - 4);
  const sum = older + younger;
  const difference = older - younger;

  return question(
    `Dos aspirantes suman ${sum} años de edad y la diferencia entre sus edades es ${difference}. ¿Cual es la edad del mayor?`,
    `${older} años`,
    [`${younger} años`, `${Math.round(sum / 2)} años`, `${older + difference} años`],
    `Sea m la edad del mayor y n la del menor. El sistema es m + n = ${sum} y m - n = ${difference}. Al sumar ambas ecuaciones: 2m = ${sum + difference}; por tanto m = ${older}.`
  );
}

function analyticSlope() {
  const x1 = rand(-4, 3);
  const y1 = rand(-3, 5);
  const dx = rand(2, 7);
  const slope = rand(1, 5);
  const x2 = x1 + dx;
  const y2 = y1 + slope * dx;

  return question(
    `En el plano cartesiano, ¿cual es la pendiente de la recta que pasa por A(${x1}, ${y1}) y B(${x2}, ${y2})?`,
    String(slope),
    [String(slope + 1), String(dx), fractionText(dx, slope * dx)],
    `La pendiente es m = (y2 - y1) / (x2 - x1). Entonces m = (${y2} - ${y1}) / (${x2} - ${x1}) = ${slope * dx}/${dx} = ${slope}.`
  );
}

function analyticDistance() {
  const x1 = rand(-4, 2);
  const y1 = rand(-4, 2);
  const dx = randomFrom([3, 4, 5, 6]);
  const dy = randomFrom([4, 8, 12]);
  const x2 = x1 + dx;
  const y2 = y1 + dy;
  const distance = Math.sqrt(dx ** 2 + dy ** 2);

  return question(
    `¿Cual es la distancia entre los puntos P(${x1}, ${y1}) y Q(${x2}, ${y2})?`,
    decimalText(distance),
    [decimalText(dx + dy), decimalText(Math.abs(dx - dy)), decimalText(distance + 2)],
    `Se usa la formula d = raiz((x2 - x1)^2 + (y2 - y1)^2). Aqui d = raiz(${dx}^2 + ${dy}^2) = ${decimalText(distance)}.`
  );
}

function analyticMidpoint() {
  const x1 = rand(-8, 2);
  const y1 = rand(-6, 4);
  const x2 = x1 + randomFrom([4, 6, 8, 10]);
  const y2 = y1 + randomFrom([4, 6, 8, 10]);
  const midpointX = (x1 + x2) / 2;
  const midpointY = (y1 + y2) / 2;

  return question(
    `¿Cual es el punto medio del segmento con extremos A(${x1}, ${y1}) y B(${x2}, ${y2})?`,
    `(${midpointX}, ${midpointY})`,
    [`(${x1 + x2}, ${y1 + y2})`, `(${midpointX + 1}, ${midpointY})`, `(${midpointX}, ${midpointY + 1})`],
    `El punto medio es ((x1 + x2)/2, (y1 + y2)/2). Entonces ((${x1} + ${x2})/2, (${y1} + ${y2})/2) = (${midpointX}, ${midpointY}).`
  );
}

function analyticLineEquation() {
  const m = rand(1, 5);
  const b = rand(-4, 8);
  const x = rand(2, 8);
  const y = m * x + b;

  return question(
    `Una recta tiene pendiente ${m} y pasa por el punto (${x}, ${y}). ¿Cual es su ecuacion en forma y = mx + b?`,
    `y = ${m}x ${formatSigned(b)}`,
    [`y = ${x}x ${formatSigned(m)}`, `y = ${m}x ${formatSigned(y)}`, `y = ${b}x ${formatSigned(m)}`],
    `En y = mx + b se sustituye m = ${m} y el punto (${x}, ${y}): ${y} = ${m}(${x}) + b. Entonces b = ${y} - ${m * x} = ${b}.`
  );
}

function analyticIntercept() {
  const m = rand(2, 6);
  const b = rand(3, 12);
  const y = m * rand(2, 8) + b;

  return question(
    `En la recta y = ${m}x + ${b}, ¿cual es la interseccion con el eje y?`,
    `(0, ${b})`,
    [`(${b}, 0)`, `(0, ${m})`, `(1, ${m + b})`],
    `La interseccion con el eje y ocurre cuando x = 0. Al sustituir: y = ${m}(0) + ${b} = ${b}, por eso el punto es (0, ${b}).`
  );
}

function engQuadraticRoots() {
  const r1 = rand(-6, -1);
  const r2 = rand(2, 8);
  const b = -(r1 + r2);
  const c = r1 * r2;

  return question(
    `Resuelve la ecuacion x^2 ${formatSigned(b)}x ${formatSigned(c)} = 0.`,
    `x = ${r1} y x = ${r2}`,
    [`x = ${-r1} y x = ${-r2}`, `x = ${r1 + 1} y x = ${r2}`, `x = ${r1} y x = ${r2 + 1}`],
    `Se buscan dos numeros que multiplicados den ${c} y sumados den ${-b}. Esos numeros son ${r1} y ${r2}; por tanto la factorizacion es (x ${formatSigned(-r1)})(x ${formatSigned(-r2)}) = 0.`
  );
}

function engInequality() {
  const a = rand(2, 8);
  const boundary = rand(3, 14);
  const b = rand(-12, 12);
  const c = a * boundary + b;

  return question(
    `Resuelve la desigualdad ${a}x ${formatSigned(b)} < ${c}.`,
    `x < ${boundary}`,
    [`x > ${boundary}`, `x < ${boundary + 2}`, `x > ${Math.max(1, boundary - 2)}`],
    `Se resta ${b} a ambos lados: ${a}x < ${c - b}. Despues se divide entre ${a}, que es positivo, asi que el signo no cambia: x < ${boundary}.`
  );
}

function engExponents() {
  const base = rand(2, 6);
  const a = rand(4, 8);
  const b = rand(2, 6);
  const c = rand(1, 4);
  const exponent = a + b - c;

  return question(
    `Simplifica la expresion (${base}^${a} * ${base}^${b}) / ${base}^${c}.`,
    `${base}^${exponent}`,
    [`${base}^${a + b + c}`, `${base}^${a - b + c}`, `${base}^${Math.max(1, exponent - 2)}`],
    `Al multiplicar potencias de la misma base se suman exponentes y al dividir se restan: ${a} + ${b} - ${c} = ${exponent}.`
  );
}

function engRadicals() {
  const outside = rand(2, 8);
  const inside = randomFrom([2, 3, 5, 6, 7, 10]);
  const value = outside ** 2 * inside;

  return question(
    `Simplifica raiz(${value}).`,
    `${outside} raiz(${inside})`,
    [`${outside * inside} raiz(${inside})`, `raiz(${outside * inside})`, `${outside} raiz(${outside * inside})`],
    `Se separa el cuadrado perfecto: raiz(${value}) = raiz(${outside ** 2} * ${inside}) = ${outside} raiz(${inside}).`
  );
}

function engPolynomialValue() {
  const x = rand(-3, 5);
  const a = rand(2, 5);
  const b = rand(-6, 6);
  const c = rand(-10, 10);
  const value = a * x ** 2 + b * x + c;

  return question(
    `Si P(x) = ${a}x^2 ${formatSigned(b)}x ${formatSigned(c)}, ¿cuanto vale P(${x})?`,
    String(value),
    [String(value + a), String(value - b), String(a * x + b + c)],
    `Se sustituye x = ${x}: P(${x}) = ${a}(${x})^2 ${formatSigned(b)}(${x}) ${formatSigned(c)} = ${value}.`
  );
}

function engLinearZero() {
  const m = rand(2, 7);
  const zero = rand(-6, 6) || 4;
  const b = -m * zero;

  return question(
    `La funcion f(x) = ${m}x ${formatSigned(b)} corta al eje x cuando f(x) = 0. ¿Cual es ese valor de x?`,
    `x = ${zero}`,
    [`x = ${-zero}`, `x = ${zero + 2}`, `x = ${Math.max(-8, zero - 2)}`],
    `Para encontrar el corte con el eje x se iguala a cero: ${m}x ${formatSigned(b)} = 0. Entonces ${m}x = ${-b} y x = ${zero}.`
  );
}

function engFunctionComposition() {
  const a = rand(2, 5);
  const b = rand(-6, 6);
  const c = rand(2, 5);
  const d = rand(-5, 5);
  const x = rand(2, 8);
  const gx = c * x + d;
  const result = a * gx + b;

  return question(
    `Sean f(x) = ${a}x ${formatSigned(b)} y g(x) = ${c}x ${formatSigned(d)}. ¿Cuanto vale f(g(${x}))?`,
    String(result),
    [String(gx), String(result + a), String(result - c)],
    `Primero se calcula g(${x}) = ${c}(${x}) ${formatSigned(d)} = ${gx}. Luego f(${gx}) = ${a}(${gx}) ${formatSigned(b)} = ${result}.`
  );
}

function engQuadraticVertex() {
  const h = rand(-5, 5);
  const k = rand(-6, 8);

  return question(
    `La parabola y = (x ${formatSigned(-h)})^2 ${formatSigned(k)} esta en forma de vertice. ¿Cual es su vertice?`,
    `(${h}, ${k})`,
    [`(${-h}, ${k})`, `(${h}, ${-k})`, `(${k}, ${h})`],
    `La forma y = (x - h)^2 + k tiene vertice (h, k). Aqui h = ${h} y k = ${k}.`
  );
}

function engFunctionTable() {
  const m = rand(2, 6);
  const b = rand(-8, 8);
  const x = rand(4, 12);
  const result = m * x + b;

  return question(
    `Una tabla sigue la regla y = ${m}x ${formatSigned(b)}. Si x = ${x}, ¿que valor corresponde a y?`,
    String(result),
    [String(result + m), String(x + b), String(result - b)],
    `Se sustituye x = ${x} en la regla: y = ${m}(${x}) ${formatSigned(b)} = ${result}.`
  );
}

function engRateGraph() {
  const initial = rand(10, 40);
  const rate = rand(4, 12);
  const hours = rand(3, 9);
  const value = initial + rate * hours;

  return question(
    `Una grafica lineal de temperatura inicia en ${initial} grados y aumenta ${rate} grados por hora. ¿Que valor marca despues de ${hours} horas?`,
    `${value} grados`,
    [`${rate * hours} grados`, `${initial + hours} grados`, `${value + rate} grados`],
    `La recta se modela como valor = inicial + tasa x tiempo. Entonces ${initial} + ${rate}(${hours}) = ${value} grados.`
  );
}

function engCircleEquation() {
  const h = rand(-5, 5);
  const k = rand(-5, 5);
  const r = rand(2, 8);

  return question(
    `¿Cual es la ecuacion de una circunferencia con centro (${h}, ${k}) y radio ${r}?`,
    `${circleTerm("x", h)}^2 + ${circleTerm("y", k)}^2 = ${r ** 2}`,
    [
      `${circleTerm("x", -h)}^2 + ${circleTerm("y", -k)}^2 = ${r ** 2}`,
      `${circleTerm("x", h)}^2 + ${circleTerm("y", k)}^2 = ${r}`,
      `${circleTerm("x", r)}^2 + ${circleTerm("y", k)}^2 = ${h ** 2 + k ** 2}`
    ],
    `La forma estandar es (x - h)^2 + (y - k)^2 = r^2. Con centro (${h}, ${k}) y radio ${r}, queda ${circleTerm("x", h)}^2 + ${circleTerm("y", k)}^2 = ${r ** 2}.`
  );
}

function engRightTriangle() {
  const scale = rand(2, 6);
  const opposite = 3 * scale;
  const adjacent = 4 * scale;
  const hypotenuse = 5 * scale;

  return question(
    `En un triangulo rectangulo, para un angulo theta el cateto opuesto mide ${opposite} y la hipotenusa ${hypotenuse}. ¿Cuanto vale sen(theta)?`,
    fractionText(opposite, hypotenuse),
    [fractionText(adjacent, hypotenuse), fractionText(opposite, adjacent), fractionText(hypotenuse, opposite)],
    `El seno es cateto opuesto entre hipotenusa: sen(theta) = ${opposite}/${hypotenuse} = ${fractionText(opposite, hypotenuse)}.`
  );
}

function engCosineValue() {
  const scale = rand(2, 5);
  const adjacent = 5 * scale;
  const opposite = 12 * scale;
  const hypotenuse = 13 * scale;

  return question(
    `En un triangulo rectangulo, el cateto adyacente a theta mide ${adjacent} y la hipotenusa ${hypotenuse}. ¿Cuanto vale cos(theta)?`,
    fractionText(adjacent, hypotenuse),
    [fractionText(opposite, hypotenuse), fractionText(adjacent, opposite), fractionText(hypotenuse, adjacent)],
    `El coseno es cateto adyacente entre hipotenusa: cos(theta) = ${adjacent}/${hypotenuse} = ${fractionText(adjacent, hypotenuse)}.`
  );
}

function engAngleElevation() {
  const distance = randomFrom([12, 16, 20, 24]);
  const numerator = 3;
  const denominator = 4;
  const height = distance * numerator / denominator;

  return question(
    `Un sensor esta a ${distance} m de una torre. Si tan(theta) = ${numerator}/${denominator}, ¿cual es la altura de la torre?`,
    `${height} m`,
    [`${distance + height} m`, `${distance * denominator / numerator} m`, `${height + 3} m`],
    `La tangente es altura / distancia. Entonces ${numerator}/${denominator} = altura/${distance}; altura = ${distance} x ${numerator}/${denominator} = ${height} m.`
  );
}

function engTrigIdentity() {
  const sinN = randomFrom([3, 5, 7]);
  const hypotenuse = randomFrom([5, 13, 25]);
  const validPairs = { 3: 5, 5: 13, 7: 25 };
  const hyp = validPairs[sinN];
  const cosN = Math.sqrt(hyp ** 2 - sinN ** 2);

  return question(
    `Si sen(theta) = ${sinN}/${hyp} y theta es agudo, ¿cuanto vale cos(theta)?`,
    fractionText(cosN, hyp),
    [fractionText(sinN, hyp), fractionText(hyp, cosN), fractionText(cosN, sinN)],
    `Para un angulo agudo se usa sen^2(theta) + cos^2(theta) = 1. Con el triangulo asociado, el cateto faltante es raiz(${hyp}^2 - ${sinN}^2) = ${cosN}; por eso cos(theta) = ${fractionText(cosN, hyp)}.`
  );
}

function engVectorMagnitude() {
  const scale = rand(2, 7);
  const east = 3 * scale;
  const north = 4 * scale;
  const magnitude = 5 * scale;

  return question(
    `Un robot se desplaza ${east} m al este y ${north} m al norte. ¿Cual es la magnitud del desplazamiento resultante?`,
    `${magnitude} m`,
    [`${east + north} m`, `${Math.abs(north - east)} m`, `${magnitude + scale} m`],
    `El desplazamiento forma un triangulo rectangulo. Por Pitagoras: d = raiz(${east}^2 + ${north}^2) = ${magnitude} m.`
  );
}

function engTriangleArea() {
  const base = rand(8, 24);
  const height = rand(6, 18);
  const area = base * height / 2;

  return question(
    `Un soporte triangular tiene base ${base} cm y altura ${height} cm. ¿Cual es su area?`,
    `${area} cm2`,
    [`${base * height} cm2`, `${base + height} cm2`, `${area + base} cm2`],
    `El area de un triangulo es base x altura / 2. Entonces ${base} x ${height} / 2 = ${area} cm2.`
  );
}

function engSimilarTriangles() {
  const small = rand(3, 8);
  const big = small * rand(2, 5);
  const smallSide = rand(5, 12);
  const bigSide = smallSide * big / small;

  return question(
    `Dos triangulos son semejantes. Sus alturas son ${small} cm y ${big} cm. Si un lado del triangulo pequeno mide ${smallSide} cm, ¿cuanto mide el lado correspondiente en el grande?`,
    `${bigSide} cm`,
    [`${smallSide + big} cm`, `${smallSide * small / big} cm`, `${bigSide + small} cm`],
    `La razon de semejanza es ${big}/${small} = ${big / small}. El lado correspondiente mide ${smallSide} x ${big / small} = ${bigSide} cm.`
  );
}

function engCircleArea() {
  const r = rand(3, 12);

  return question(
    `¿Cual es el area de un circulo de radio ${r} cm?`,
    `${r ** 2} pi cm2`,
    [`${2 * r} pi cm2`, `${r} pi cm2`, `${2 * r ** 2} pi cm2`],
    `El area de un circulo es A = pi r^2. Al sustituir r = ${r}, A = ${r ** 2} pi cm2.`
  );
}

function engCylinderVolume() {
  const r = rand(2, 7);
  const h = rand(5, 14);
  const volume = r ** 2 * h;

  return question(
    `Un cilindro tiene radio ${r} cm y altura ${h} cm. ¿Cual es su volumen?`,
    `${volume} pi cm3`,
    [`${2 * r * h} pi cm3`, `${r * h} pi cm3`, `${volume + r} pi cm3`],
    `El volumen del cilindro es V = pi r^2 h. Entonces V = pi(${r})^2(${h}) = ${volume} pi cm3.`
  );
}

function engPolygonInterior() {
  const sides = rand(5, 10);
  const sum = (sides - 2) * 180;

  return question(
    `¿Cual es la suma de los angulos interiores de un poligono de ${sides} lados?`,
    `${sum} grados`,
    [`${sides * 180} grados`, `${sum - 180} grados`, `${sum + 180} grados`],
    `La suma de angulos interiores es (n - 2) x 180. Con n = ${sides}: (${sides} - 2) x 180 = ${sum} grados.`
  );
}

function engCombinations() {
  const points = rand(6, 12);
  const pairs = points * (points - 1) / 2;

  return question(
    `En una red hay ${points} nodos. Si se quiere conectar cada par de nodos una sola vez, ¿cuantas conexiones posibles hay?`,
    String(pairs),
    [String(points ** 2), String(points * (points - 1)), String(pairs - points)],
    `Se trata de combinaciones de ${points} elementos tomados de 2 en 2: ${points}(${points} - 1)/2 = ${pairs}.`
  );
}

function engWeightedProbability() {
  const pA = randomFrom([2, 3, 4]);
  const pB = randomFrom([5, 6, 8]);
  const shareA = randomFrom([60, 70, 80]);
  const shareB = 100 - shareA;
  const result = (shareA * pA + shareB * pB) / 100;

  return question(
    `Una linea A produce ${shareA}% de piezas con ${pA}% defectuosas y la linea B produce ${shareB}% con ${pB}% defectuosas. ¿Cual es el porcentaje total de piezas defectuosas?`,
    `${roundOne(result)}%`,
    [`${roundOne((pA + pB) / 2)}%`, `${pA + pB}%`, `${roundOne(result + 1.5)}%`],
    `Se calcula un promedio ponderado: ${shareA}% x ${pA}% + ${shareB}% x ${pB}% = ${roundOne(result)}%.`
  );
}

function engExpectedValue() {
  const gain = rand(8, 20);
  const loss = rand(2, 8);
  const favorable = rand(2, 5);
  const total = rand(6, 10);
  const expected = (favorable / total) * gain - ((total - favorable) / total) * loss;

  return question(
    `Un experimento gana ${gain} puntos con probabilidad ${favorable}/${total} y pierde ${loss} puntos en los demas casos. ¿Cual es el valor esperado?`,
    decimalText(expected),
    [decimalText(gain - loss), decimalText(expected + 2), decimalText((gain + loss) / 2)],
    `Valor esperado = (${favorable}/${total})(${gain}) - (${total - favorable}/${total})(${loss}) = ${decimalText(expected)}.`
  );
}

function engMedianData() {
  const values = shuffle([rand(12, 20), rand(21, 28), rand(29, 36), rand(37, 44), rand(45, 52), rand(53, 60)]);
  const sorted = [...values].sort((a, b) => a - b);
  const median = (sorted[2] + sorted[3]) / 2;

  return question(
    `Los tiempos de prueba de seis prototipos fueron ${values.join(", ")} segundos. ¿Cual es la mediana?`,
    decimalText(median),
    [String(sorted[2]), String(sorted[3]), decimalText(sorted.reduce((sum, value) => sum + value, 0) / sorted.length)],
    `Con seis datos se ordenan y se promedian los dos centrales: (${sorted[2]} + ${sorted[3]}) / 2 = ${decimalText(median)}.`
  );
}

function engCorrelation() {
  return question(
    "En una nube de puntos, al aumentar la temperatura tambien aumenta el consumo electrico. ¿Que tipo de correlacion describe mejor la relacion?",
    "Correlacion positiva",
    ["Correlacion negativa", "Correlacion nula", "Relacion inversamente proporcional exacta"],
    "Si ambas variables tienden a aumentar juntas, la relacion se describe como correlacion positiva."
  );
}

function engUniformMotion() {
  const speed = rand(40, 95);
  const time = rand(2, 6);
  const distance = speed * time;

  return question(
    `Un vehiculo se mueve a velocidad constante de ${speed} km/h durante ${time} h. ¿Que distancia recorre?`,
    `${distance} km`,
    [`${speed + time} km`, `${Math.round(speed / time)} km`, `${distance + speed} km`],
    `En movimiento uniforme, distancia = velocidad x tiempo. Entonces ${speed} x ${time} = ${distance} km.`
  );
}

function engOhmLaw() {
  const current = rand(2, 9);
  const resistance = rand(4, 18);
  const voltage = current * resistance;

  return question(
    `Un circuito tiene resistencia de ${resistance} ohms y corriente de ${current} A. ¿Cual es el voltaje?`,
    `${voltage} V`,
    [`${resistance + current} V`, `${Math.round(resistance / current)} V`, `${voltage + current} V`],
    `Por la ley de Ohm, V = I x R. Entonces V = ${current} x ${resistance} = ${voltage} V.`
  );
}

function engDensity() {
  const volume = rand(4, 12);
  const density = rand(2, 9);
  const mass = volume * density;

  return question(
    `Una pieza tiene masa de ${mass} g y volumen de ${volume} cm3. ¿Cual es su densidad?`,
    `${density} g/cm3`,
    [`${mass + volume} g/cm3`, `${Math.round(mass / density)} g/cm3`, `${density + 2} g/cm3`],
    `La densidad es masa / volumen: ${mass}/${volume} = ${density} g/cm3.`
  );
}

function engForce() {
  const mass = rand(3, 14);
  const acceleration = rand(2, 8);
  const force = mass * acceleration;

  return question(
    `Una masa de ${mass} kg acelera a ${acceleration} m/s2. ¿Que fuerza neta se aplica?`,
    `${force} N`,
    [`${mass + acceleration} N`, `${Math.round(force / 2)} N`, `${force + mass} N`],
    `La segunda ley de Newton es F = m x a. Entonces F = ${mass} x ${acceleration} = ${force} N.`
  );
}

function engKineticEnergy() {
  const mass = randomFrom([2, 4, 6, 8]);
  const velocity = randomFrom([3, 4, 5, 6]);
  const energy = 0.5 * mass * velocity ** 2;

  return question(
    `Un objeto de ${mass} kg se mueve a ${velocity} m/s. ¿Cual es su energia cinetica?`,
    `${energy} J`,
    [`${mass * velocity} J`, `${mass * velocity ** 2} J`, `${energy + velocity} J`],
    `La energia cinetica es Ec = 1/2 mv^2. Entonces Ec = 1/2(${mass})(${velocity})^2 = ${energy} J.`
  );
}

function engLogicOrder() {
  return question(
    "Tres equipos A, B y C entregan prototipos. A entrega antes que B, C entrega despues que B y D entrega antes que A. ¿Quien entrega primero?",
    "D",
    ["A", "B", "C"],
    "El orden indicado es D antes que A, A antes que B y B antes que C. Por lo tanto, D entrega primero."
  );
}

function engTruthConditional() {
  return question(
    "Si el sensor falla, entonces se activa la alarma. La alarma no se activo. ¿Que conclusion logica se obtiene?",
    "El sensor no fallo.",
    ["El sensor fallo.", "La alarma se activo despues.", "No se puede concluir nada sobre el sensor."],
    "La forma es: si P entonces Q. Si Q no ocurre, entonces P no pudo haber ocurrido."
  );
}

function engGridPattern() {
  const n = rand(4, 9);
  const points = n ** 2;

  return question(
    `Un arreglo cuadrado tiene ${n} puntos por lado. ¿Cuantos puntos hay en total?`,
    String(points),
    [String(4 * n), String(n * (n - 1)), String(points + n)],
    `Un arreglo cuadrado de ${n} por ${n} tiene ${n} x ${n} = ${points} puntos.`
  );
}

function engUnitConversion() {
  const liters = rand(2, 18);
  const cm3 = liters * 1000;

  return question(
    `Convierte ${liters} litros a centimetros cubicos.`,
    `${cm3} cm3`,
    [`${liters * 100} cm3`, `${liters * 10} cm3`, `${cm3 + 1000} cm3`],
    `Un litro equivale a 1000 cm3. Entonces ${liters} L = ${liters} x 1000 = ${cm3} cm3.`
  );
}

function engScaleDrawing() {
  const scale = rand(20, 80);
  const real = rand(3, 12);
  const drawing = real * 100 / scale;

  return question(
    `En un plano a escala 1:${scale}, una pieza real mide ${real} m. ¿Cuanto mide en el plano?`,
    `${decimalText(drawing)} cm`,
    [`${real * scale} cm`, `${decimalText(real / scale)} cm`, `${decimalText(drawing + 2)} cm`],
    `La escala 1:${scale} significa que 1 cm en el plano representa ${scale} cm reales. ${real} m son ${real * 100} cm; ${real * 100}/${scale} = ${decimalText(drawing)} cm.`
  );
}

function engFlowRate() {
  const rate = rand(8, 24);
  const minutes = rand(5, 16);
  const volume = rate * minutes;

  return question(
    `Una bomba mueve ${rate} L/min durante ${minutes} minutos. ¿Que volumen transporta?`,
    `${volume} L`,
    [`${rate + minutes} L`, `${Math.round(rate / minutes)} L`, `${volume + rate} L`],
    `Volumen = caudal x tiempo. Entonces ${rate} x ${minutes} = ${volume} L.`
  );
}

function engTolerance() {
  const nominal = rand(20, 80);
  const tolerance = randomFrom([0.2, 0.5, 1, 1.5]);

  return question(
    `Una pieza debe medir ${nominal} mm con tolerancia de +/- ${tolerance} mm. ¿Cual es el intervalo aceptable?`,
    `${nominal - tolerance} mm a ${nominal + tolerance} mm`,
    [`${nominal} mm a ${nominal + tolerance} mm`, `${nominal - tolerance} mm a ${nominal} mm`, `${nominal - 2 * tolerance} mm a ${nominal + 2 * tolerance} mm`],
    `La tolerancia se resta y se suma al valor nominal: minimo ${nominal} - ${tolerance} = ${nominal - tolerance}; maximo ${nominal} + ${tolerance} = ${nominal + tolerance}.`
  );
}

function engResistorSeries() {
  const r1 = rand(10, 80);
  const r2 = rand(10, 80);
  const r3 = rand(10, 80);
  const total = r1 + r2 + r3;

  return question(
    `Tres resistencias de ${r1}, ${r2} y ${r3} ohms estan conectadas en serie. ¿Cual es la resistencia equivalente?`,
    `${total} ohms`,
    [`${Math.round(total / 3)} ohms`, `${r1 * r2} ohms`, `${total - r3} ohms`],
    `En serie, las resistencias se suman: ${r1} + ${r2} + ${r3} = ${total} ohms.`
  );
}

function percentDiscount() {
  const price = rand(180, 650);
  const discount = randomFrom([10, 15, 20, 25, 30]);
  const final = price * (1 - discount / 100);

  return question(
    `Un uniforme de cocina cuesta $${price} y tiene ${discount}% de descuento. ¿Cual es el precio final?`,
    money(final),
    [money(price - discount), money(price * (1 + discount / 100)), money(final + price * 0.05)],
    `El descuento es ${discount}% de ${price}: ${price} x ${discount / 100} = ${money(price * discount / 100)}. El precio final es ${money(price)} - ${money(price * discount / 100)} = ${money(final)}.`
  );
}

function percentIncrease() {
  const base = rand(120, 450);
  const increase = randomFrom([8, 10, 12, 15, 18]);
  const final = base * (1 + increase / 100);

  return question(
    `El costo de una canasta de insumos era $${base} y aumento ${increase}%. ¿Cual es el nuevo costo?`,
    money(final),
    [money(base + increase), money(base * (1 - increase / 100)), money(final + 20)],
    `Un aumento de ${increase}% equivale a multiplicar por ${1 + increase / 100}. Entonces ${base} x ${1 + increase / 100} = ${money(final)}.`
  );
}

function percentPartOfTotal() {
  const total = rand(80, 180);
  const part = rand(18, Math.floor(total * 0.65));
  const percent = Math.round((part / total) * 1000) / 10;

  return question(
    `En una encuesta a ${total} aspirantes, ${part} prefieren el area de reposteria. ¿Que porcentaje representa aproximadamente?`,
    `${percent}%`,
    [`${Math.round(part / total * 10)}%`, `${Math.round(total / part * 10) / 10}%`, `${Math.max(1, percent - 8)}%`],
    `Se divide la parte entre el total y se multiplica por 100: (${part}/${total}) x 100 = ${percent}%.`
  );
}

function percentTip() {
  const account = rand(420, 980);
  const tip = randomFrom([10, 12, 15]);
  const total = account * (1 + tip / 100);

  return question(
    `Una cuenta de restaurante fue de $${account}. Si se agrega ${tip}% de servicio, ¿cuanto se paga en total?`,
    money(total),
    [money(account + tip), money(account * tip / 100), money(total - 15)],
    `El servicio es ${tip}% de ${account}, es decir ${money(account * tip / 100)}. Al sumarlo a la cuenta se obtiene ${money(total)}.`
  );
}

function percentOriginalPrice() {
  const final = rand(180, 520);
  const discount = randomFrom([10, 20, 25]);
  const original = final / (1 - discount / 100);

  return question(
    `Despues de un descuento de ${discount}%, un libro cuesta $${final}. ¿Cual era su precio antes del descuento?`,
    money(original),
    [money(final * (1 + discount / 100)), money(final + discount), money(original - 20)],
    `Si queda el ${100 - discount}% del precio original, entonces original = ${final} / ${1 - discount / 100} = ${money(original)}.`
  );
}

function fractionAdd() {
  const den1 = randomFrom([3, 4, 5, 6, 8]);
  const den2 = randomFrom([4, 5, 6, 8, 10]);
  const num1 = rand(1, den1 - 1);
  const num2 = rand(1, den2 - 1);
  const numerator = num1 * den2 + num2 * den1;
  const denominator = den1 * den2;
  const correct = fractionText(numerator, denominator);

  return question(
    `Suma las fracciones ${num1}/${den1} + ${num2}/${den2}.`,
    correct,
    [fractionText(num1 + num2, den1 + den2), fractionText(numerator + 1, denominator), fractionText(Math.abs(num1 * den2 - num2 * den1), denominator)],
    `Se usa denominador comun ${denominator}: ${num1}/${den1} = ${num1 * den2}/${denominator} y ${num2}/${den2} = ${num2 * den1}/${denominator}. La suma es ${fractionText(numerator, denominator)}.`
  );
}

function fractionOfAmount() {
  const denominator = randomFrom([4, 5, 6, 8, 10]);
  const numerator = rand(1, denominator - 1);
  const amount = denominator * rand(8, 24);
  const result = amount * numerator / denominator;

  return question(
    `Una receta usa ${numerator}/${denominator} de una bolsa de ${amount} g de especias. ¿Cuantos gramos se utilizan?`,
    `${result} g`,
    [`${amount / denominator} g`, `${result + denominator} g`, `${amount - result} g`],
    `Para encontrar la fraccion de una cantidad se multiplica: ${amount} x ${numerator}/${denominator} = ${result} g.`
  );
}

function fractionRecipe() {
  const denominator = randomFrom([2, 3, 4, 5]);
  const numerator = rand(1, denominator - 1);
  const batches = rand(3, 9);
  const correct = fractionText(numerator * batches, denominator);

  return question(
    `Una preparacion requiere ${numerator}/${denominator} de taza de aceite por lote. ¿Cuanto aceite se necesita para ${batches} lotes?`,
    `${correct} tazas`,
    [`${fractionText(numerator + batches, denominator)} tazas`, `${fractionText(numerator * batches, denominator + 1)} tazas`, `${fractionText(numerator, denominator * batches)} tazas`],
    `Se multiplica la fraccion por el numero de lotes: ${numerator}/${denominator} x ${batches} = ${fractionText(numerator * batches, denominator)} tazas.`
  );
}

function fractionRemaining() {
  const denominator = randomFrom([6, 8, 10, 12]);
  const first = rand(1, Math.floor(denominator / 3));
  const second = rand(1, Math.floor(denominator / 3));
  const remaining = denominator - first - second;

  return question(
    `De una charola se consumio ${first}/${denominator} en la manana y ${second}/${denominator} en la tarde. ¿Que fraccion queda?`,
    fractionText(remaining, denominator),
    [fractionText(first + second, denominator), fractionText(remaining - 1, denominator), fractionText(remaining, denominator + 2)],
    `Se suma lo consumido: ${first}/${denominator} + ${second}/${denominator} = ${first + second}/${denominator}. Lo restante es ${denominator}/${denominator} - ${first + second}/${denominator} = ${fractionText(remaining, denominator)}.`
  );
}

function fractionCompare() {
  const options = [
    { n: 2, d: 3 },
    { n: 3, d: 5 },
    { n: 5, d: 8 },
    { n: 4, d: 7 }
  ];
  const shuffled = shuffle(options);
  const largest = shuffled.reduce((best, item) => (item.n / item.d > best.n / best.d ? item : best), shuffled[0]);

  return question(
    `¿Cual de las siguientes fracciones representa la mayor parte de un pastel?`,
    `${largest.n}/${largest.d}`,
    shuffled.filter((item) => item !== largest).map((item) => `${item.n}/${item.d}`),
    `Para comparar fracciones se pueden convertir a decimales: ${largest.n}/${largest.d} es aproximadamente ${(largest.n / largest.d).toFixed(2)}, el valor mas alto de las opciones.`
  );
}

function proportionPrice() {
  const kg = rand(2, 6);
  const price = kg * rand(35, 75);
  const target = rand(7, 14);
  const result = price * target / kg;

  return question(
    `Si ${kg} kg de queso cuestan $${price}, ¿cuanto cuestan ${target} kg al mismo precio por kilogramo?`,
    money(result),
    [money(price + target), money(result + price / kg), money(price * kg / target)],
    `Primero se obtiene el precio por kg: ${price}/${kg} = ${price / kg}. Luego se multiplica por ${target}: total ${money(result)}.`
  );
}

function proportionServings() {
  const servings = rand(4, 8);
  const grams = servings * rand(60, 110);
  const target = servings * rand(2, 5);
  const result = grams * target / servings;

  return question(
    `Una receta para ${servings} porciones usa ${grams} g de arroz. ¿Cuantos gramos se necesitan para ${target} porciones?`,
    `${result} g`,
    [`${grams + target} g`, `${result - grams / servings} g`, `${grams * servings / target} g`],
    `La relacion es directa: ${grams}/${servings} = ${grams / servings} g por porcion. Para ${target} porciones se requieren ${result} g.`
  );
}

function proportionProduction() {
  const trays = rand(3, 6);
  const minutes = trays * rand(12, 20);
  const target = rand(7, 12);
  const result = minutes * target / trays;

  return question(
    `Si ${trays} charolas de galletas tardan ${minutes} minutos en hornearse, ¿cuanto tardaran ${target} charolas al mismo ritmo?`,
    `${result} min`,
    [`${minutes + target} min`, `${Math.round(result / 2)} min`, `${result + trays} min`],
    `Es una proporcion directa: ${minutes}/${trays} = ${minutes / trays} min por charola. Para ${target} charolas: ${minutes / trays} x ${target} = ${result} min.`
  );
}

function proportionInverseWork() {
  const workers = randomFrom([3, 4, 5]);
  const hours = rand(6, 10);
  const newWorkers = workers * 2;
  const result = hours * workers / newWorkers;

  return question(
    `${workers} cocineros preparan un banquete en ${hours} horas. Si trabajan ${newWorkers} cocineros al mismo ritmo, ¿cuanto tiempo tardaran?`,
    `${result} horas`,
    [`${hours * 2} horas`, `${hours + workers} horas`, `${Math.max(1, result - 1)} horas`],
    `Es proporcion inversa: al duplicar los cocineros, el tiempo se reduce a la mitad. ${hours} x ${workers}/${newWorkers} = ${result} horas.`
  );
}

function proportionFuel() {
  const km = rand(40, 90);
  const liters = rand(4, 9);
  const targetKm = km * rand(2, 4);
  const result = liters * targetKm / km;

  return question(
    `Una camioneta de catering consume ${liters} L de gasolina en ${km} km. ¿Cuantos litros consumira en ${targetKm} km?`,
    `${result} L`,
    [`${liters + targetKm / km} L`, `${result + liters} L`, `${Math.round(km / liters)} L`],
    `La proporcion es directa: ${liters}/${km} L por km. Para ${targetKm} km: ${liters} x ${targetKm}/${km} = ${result} L.`
  );
}

function probabilityBag() {
  const red = rand(3, 8);
  const blue = rand(4, 9);
  const green = rand(2, 6);
  const total = red + blue + green;

  return question(
    `En una bolsa hay ${red} fichas rojas, ${blue} azules y ${green} verdes. Si se toma una al azar, ¿cual es la probabilidad de que sea azul?`,
    probabilityText(blue, total),
    [probabilityText(red, total), probabilityText(blue, blue + green), probabilityText(green, total)],
    `La probabilidad es casos favorables entre casos totales: fichas azules ${blue} / total ${total} = ${probabilityText(blue, total)}.`
  );
}

function probabilityDie() {
  const target = randomFrom(["par", "mayor que 4", "menor que 3"]);
  const map = {
    "par": { fav: 3, explanation: "2, 4 y 6" },
    "mayor que 4": { fav: 2, explanation: "5 y 6" },
    "menor que 3": { fav: 2, explanation: "1 y 2" }
  };
  const data = map[target];

  return question(
    `Al lanzar un dado justo, ¿cual es la probabilidad de obtener un numero ${target}?`,
    probabilityText(data.fav, 6),
    [probabilityText(1, 6), probabilityText(data.fav + 1, 6), probabilityText(6 - data.fav, 6)],
    `Los resultados favorables son ${data.explanation}, es decir ${data.fav} de 6 posibles: ${probabilityText(data.fav, 6)}.`
  );
}

function probabilityMenu() {
  const soups = rand(2, 4);
  const mains = rand(3, 5);
  const desserts = rand(2, 4);
  const total = soups * mains * desserts;
  const favorite = mains * desserts;

  return question(
    `Un menu tiene ${soups} entradas, ${mains} platos fuertes y ${desserts} postres. Si se elige una combinacion al azar, ¿cual es la probabilidad de que incluya una entrada especifica?`,
    probabilityText(favorite, total),
    [probabilityText(1, total), probabilityText(soups, total), probabilityText(mains, total)],
    `Hay ${total} combinaciones posibles. Si la entrada ya esta fija, quedan ${mains} x ${desserts} = ${favorite} combinaciones favorables.`
  );
}

function probabilityStudents() {
  const total = rand(36, 80);
  const admin = rand(10, Math.floor(total * 0.45));
  const gastronomy = rand(8, Math.floor(total * 0.35));
  const other = total - admin - gastronomy;

  return question(
    `En un grupo de ${total} aspirantes, ${admin} eligieron administracion general, ${gastronomy} gastronomia y ${other} otra area. ¿Cual es la probabilidad de elegir al azar a alguien de gastronomia?`,
    probabilityText(gastronomy, total),
    [probabilityText(admin, total), probabilityText(other, total), probabilityText(gastronomy, admin + gastronomy)],
    `La probabilidad se calcula como ${gastronomy} aspirantes de gastronomia entre ${total} aspirantes totales.`
  );
}

function probabilityCards() {
  const favorable = randomFrom([4, 13, 26]);
  const label = favorable === 4 ? "un as" : favorable === 13 ? "una carta de corazones" : "una carta roja";

  return question(
    `De una baraja estandar de 52 cartas se extrae una carta. ¿Cual es la probabilidad de obtener ${label}?`,
    probabilityText(favorable, 52),
    [probabilityText(1, 52), probabilityText(favorable + 4, 52), probabilityText(52 - favorable, 52)],
    `La baraja tiene 52 cartas. Para ${label} hay ${favorable} casos favorables, asi que la probabilidad es ${probabilityText(favorable, 52)}.`
  );
}

function statsMean() {
  const values = [rand(60, 90), rand(60, 90), rand(60, 90), rand(60, 90)];
  const sum = values.reduce((acc, value) => acc + value, 0);
  const mean = sum / values.length;

  return question(
    `Las calificaciones de cuatro practicas fueron ${values.join(", ")}. ¿Cual es el promedio?`,
    decimalText(mean),
    [decimalText(sum), decimalText(mean + 2), decimalText(mean - 3)],
    `El promedio se obtiene sumando los datos (${sum}) y dividiendo entre ${values.length}: ${decimalText(mean)}.`
  );
}

function statsMedian() {
  const values = shuffle([rand(50, 60), rand(61, 70), rand(71, 80), rand(81, 90), rand(91, 98)]);
  const sorted = [...values].sort((a, b) => a - b);
  const median = sorted[2];

  return question(
    `Los tiempos de preparacion fueron ${values.join(", ")} minutos. ¿Cual es la mediana?`,
    `${median} min`,
    [`${sorted[0]} min`, `${sorted[4]} min`, `${Math.round(sorted.reduce((a, b) => a + b, 0) / sorted.length)} min`],
    `Se ordenan los datos: ${sorted.join(", ")}. La mediana es el valor central, por eso es ${median} min.`
  );
}

function statsMode() {
  const mode = rand(6, 14);
  const values = shuffle([mode, mode, mode, rand(15, 20), rand(21, 28), rand(29, 35)]);

  return question(
    `En una semana se vendieron estas cantidades de tartas por dia: ${values.join(", ")}. ¿Cual es la moda?`,
    String(mode),
    [String(values[3]), String(Math.max(...values)), String(Math.min(...values))],
    `La moda es el dato que mas se repite. En la lista, ${mode} aparece tres veces.`
  );
}

function statsRange() {
  const min = rand(18, 35);
  const max = rand(60, 95);
  const values = shuffle([min, rand(min + 1, 45), rand(46, max - 1), max]);
  const range = max - min;

  return question(
    `Las ventas de bebidas por turno fueron ${values.join(", ")}. ¿Cual es el rango?`,
    String(range),
    [String(max + min), String(max), String(min)],
    `El rango es valor maximo menos valor minimo: ${max} - ${min} = ${range}.`
  );
}

function statsWeighted() {
  const exam = rand(70, 95);
  const project = rand(70, 95);
  const examWeight = 60;
  const projectWeight = 40;
  const result = exam * 0.6 + project * 0.4;

  return question(
    `Una evaluacion pondera examen ${examWeight}% y proyecto ${projectWeight}%. Si el examen fue ${exam} y el proyecto ${project}, ¿cual es la calificacion final?`,
    decimalText(result),
    [decimalText((exam + project) / 2), decimalText(result + 4), decimalText(result - 5)],
    `Se multiplica cada calificacion por su peso: ${exam} x 0.60 + ${project} x 0.40 = ${decimalText(result)}.`
  );
}

function chartHighest() {
  const data = weeklySales();
  const best = data.reduce((max, item) => (item.value > max.value ? item : max), data[0]);

  return question(
    `Una grafica de barras muestra ventas por dia: ${formatSeries(data)}. ¿Que dia tuvo la venta mas alta?`,
    best.label,
    data.filter((item) => item.label !== best.label).slice(0, 3).map((item) => item.label),
    `Se identifica la barra con mayor valor. ${best.label} tiene ${best.value}, que es el valor mas alto de la serie.`
  );
}

function chartDifference() {
  const data = weeklySales();
  const best = data.reduce((max, item) => (item.value > max.value ? item : max), data[0]);
  const worst = data.reduce((min, item) => (item.value < min.value ? item : min), data[0]);
  const diff = best.value - worst.value;

  return question(
    `En una grafica de ventas por dia aparecen estos datos: ${formatSeries(data)}. ¿Cual es la diferencia entre la venta mayor y la menor?`,
    String(diff),
    [String(best.value + worst.value), String(diff + 5), String(Math.max(1, diff - 7))],
    `La mayor venta es ${best.value} y la menor es ${worst.value}. La diferencia es ${best.value} - ${worst.value} = ${diff}.`
  );
}

function chartTotal() {
  const data = weeklySales();
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return question(
    `Una grafica de barras registra ordenes por dia: ${formatSeries(data)}. ¿Cuantas ordenes se registraron en total?`,
    String(total),
    [String(total - data[0].value), String(total + data[1].value), String(Math.round(total / data.length))],
    `Para el total se suman todos los valores de la grafica: ${data.map((item) => item.value).join(" + ")} = ${total}.`
  );
}

function chartGrowth() {
  const first = rand(40, 80);
  const second = first + rand(8, 35);
  const growth = Math.round(((second - first) / first) * 1000) / 10;

  return question(
    `Una linea de ventas muestra $${first} mil en marzo y $${second} mil en abril. ¿Cual fue el crecimiento porcentual aproximado?`,
    `${growth}%`,
    [`${second - first}%`, `${Math.round(second / first * 100)}%`, `${Math.max(1, growth - 6)}%`],
    `El crecimiento es (nuevo - anterior) / anterior x 100: (${second} - ${first}) / ${first} x 100 = ${growth}%.`
  );
}

function chartShare() {
  const data = [
    { label: "Desayunos", value: rand(20, 45) },
    { label: "Comidas", value: rand(35, 70) },
    { label: "Cenas", value: rand(18, 42) }
  ];
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const target = randomFrom(data);
  const percent = Math.round((target.value / total) * 1000) / 10;

  return question(
    `Una grafica circular muestra ${formatSeries(data)} servicios. ¿Que porcentaje representa ${target.label}?`,
    `${percent}%`,
    [`${target.value}%`, `${Math.round(total / target.value)}%`, `${Math.max(1, percent - 10)}%`],
    `Se divide la parte entre el total: ${target.value}/${total} x 100 = ${percent}%.`
  );
}

function logicArithmeticSequence() {
  const start = rand(4, 18);
  const step = rand(3, 9);
  const sequence = [start, start + step, start + step * 2, start + step * 3];
  const next = start + step * 4;

  return question(
    `Completa la sucesion: ${sequence.join(", ")}, __.`,
    String(next),
    [String(next + step), String(next - 1), String(start * step)],
    `La diferencia entre terminos es constante: +${step}. Despues de ${sequence[3]} sigue ${next}.`
  );
}

function logicGeometricSequence() {
  const start = rand(2, 5);
  const ratio = rand(2, 4);
  const sequence = [start, start * ratio, start * ratio ** 2, start * ratio ** 3];
  const next = start * ratio ** 4;

  return question(
    `Completa la sucesion: ${sequence.join(", ")}, __.`,
    String(next),
    [String(next + ratio), String(sequence[3] + ratio), String(next / ratio + ratio)],
    `Cada termino se multiplica por ${ratio}. Entonces ${sequence[3]} x ${ratio} = ${next}.`
  );
}

function logicSyllogism() {
  return question(
    "Todos los administradores gastronomicos analizan costos. Mariana analiza costos y estudia gastronomia. ¿Que conclusion es necesariamente valida?",
    "No se puede asegurar que Mariana sea administradora gastronomica.",
    [
      "Mariana necesariamente es administradora gastronomica.",
      "Ningun estudiante de gastronomia analiza costos.",
      "Todos los que analizan costos estudian gastronomia."
    ],
    "La primera premisa solo dice que todos los administradores gastronomicos analizan costos, no que toda persona que analiza costos sea administradora gastronomica."
  );
}

function logicConditional() {
  return question(
    "Si el inventario se actualiza, entonces el gerente revisa compras. Hoy el gerente no reviso compras. ¿Que se puede concluir?",
    "El inventario no se actualizo.",
    [
      "El inventario si se actualizo.",
      "El gerente reviso compras mas tarde.",
      "No hay informacion suficiente sobre inventario."
    ],
    "La forma logica es: si A entonces B. Si no ocurre B, se concluye que no ocurrio A."
  );
}

function logicOrder() {
  return question(
    "Ana termino antes que Bruno. Carla termino despues que Bruno. Diego termino antes que Ana. ¿Quien termino primero?",
    "Diego",
    ["Ana", "Bruno", "Carla"],
    "El orden indicado es Diego antes que Ana, Ana antes que Bruno y Bruno antes que Carla. Por lo tanto, Diego fue primero."
  );
}

function businessFoodCost() {
  const cost = rand(28, 70);
  const price = cost * rand(3, 5);
  const percent = Math.round((cost / price) * 1000) / 10;

  return question(
    `Un platillo tiene costo de insumos de $${cost} y precio de venta de $${price}. ¿Cual es su porcentaje de costo?`,
    `${percent}%`,
    [`${price - cost}%`, `${Math.round(price / cost)}%`, `${Math.max(1, percent - 8)}%`],
    `El porcentaje de costo es costo / precio de venta x 100: ${cost}/${price} x 100 = ${percent}%.`
  );
}

function businessProfit() {
  const price = rand(85, 160);
  const cost = rand(35, 80);
  const units = rand(18, 45);
  const profit = (price - cost) * units;

  return question(
    `Un menu se vende en $${price} y cuesta $${cost} producirlo. Si se venden ${units} menus, ¿cual es la utilidad bruta total?`,
    money(profit),
    [money(price * units), money(cost * units), money(profit + cost)],
    `La utilidad por menu es ${price} - ${cost} = ${price - cost}. Multiplicada por ${units} menus da ${money(profit)}.`
  );
}

function businessBreakEven() {
  const fixed = rand(1200, 3600);
  const profitUnit = rand(35, 90);
  const units = Math.ceil(fixed / profitUnit);

  return question(
    `Un evento tiene costos fijos de $${fixed} y deja $${profitUnit} de contribucion por boleto. ¿Cuantos boletos se deben vender para cubrir costos?`,
    `${units} boletos`,
    [`${Math.floor(fixed / profitUnit)} boletos`, `${units + 8} boletos`, `${Math.round(profitUnit / fixed)} boletos`],
    `El punto de equilibrio es costos fijos entre contribucion por unidad: ${fixed}/${profitUnit} = ${(fixed / profitUnit).toFixed(2)}. Se redondea hacia arriba: ${units} boletos.`
  );
}

function businessInventory() {
  const guests = rand(40, 120);
  const gramsPerGuest = randomFrom([120, 150, 180, 200]);
  const kg = guests * gramsPerGuest / 1000;

  return question(
    `Para un banquete de ${guests} personas se estiman ${gramsPerGuest} g de proteina por persona. ¿Cuantos kg se necesitan?`,
    `${decimalText(kg)} kg`,
    [`${guests + gramsPerGuest} kg`, `${decimalText(kg / 2)} kg`, `${decimalText(kg + 3)} kg`],
    `Se multiplica personas por gramos: ${guests} x ${gramsPerGuest} = ${guests * gramsPerGuest} g. Al dividir entre 1000 se obtiene ${decimalText(kg)} kg.`
  );
}

function businessAverageTicket() {
  const food = rand(25, 70);
  const drink = rand(10, 40);
  const avgFood = rand(90, 145);
  const avgDrink = rand(25, 55);
  const total = food * avgFood + drink * avgDrink;
  const tickets = food + drink;
  const average = Math.round((total / tickets) * 10) / 10;

  return question(
    `Un dia se vendieron ${food} platillos con ticket promedio de $${avgFood} y ${drink} bebidas con ticket promedio de $${avgDrink}. ¿Cual fue el ticket promedio general aproximado?`,
    money(average),
    [money((avgFood + avgDrink) / 2), money(total), money(average + 12)],
    `Se calcula ingreso total ponderado: ${food} x ${avgFood} + ${drink} x ${avgDrink} = ${total}. Luego se divide entre ${tickets} ventas: ${money(average)}.`
  );
}

function selectRandomQuestions(bank, count) {
  return shuffle(bank).slice(0, count);
}

function weeklySales() {
  return [
    { label: "Lunes", value: rand(35, 70) },
    { label: "Martes", value: rand(40, 80) },
    { label: "Miercoles", value: rand(45, 90) },
    { label: "Jueves", value: rand(50, 95) },
    { label: "Viernes", value: rand(60, 120) }
  ];
}

function formatSeries(items) {
  return items.map((item) => `${item.label}: ${item.value}`).join("; ");
}

function probabilityText(numerator, denominator) {
  const simplified = simplify(numerator, denominator);
  const percent = Math.round((numerator / denominator) * 1000) / 10;
  return `${simplified.n}/${simplified.d} (${percent}%)`;
}

function fractionText(numerator, denominator) {
  const sign = numerator * denominator < 0 ? "-" : "";
  const simplified = simplify(Math.abs(numerator), Math.abs(denominator));

  if (simplified.d === 1) return `${sign}${simplified.n}`;
  return `${sign}${simplified.n}/${simplified.d}`;
}

function simplify(numerator, denominator) {
  const divisor = gcd(numerator, denominator);
  return { n: numerator / divisor, d: denominator / divisor };
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const temp = y;
    y = x % y;
    x = temp;
  }
  return x || 1;
}

function money(value) {
  return `$${Number(value).toLocaleString("es-MX", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2
  })}`;
}

function decimalText(value) {
  return Number(value).toLocaleString("es-MX", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
    maximumFractionDigits: 1
  });
}

function formatSigned(value) {
  if (value < 0) return `- ${Math.abs(value)}`;
  return `+ ${value}`;
}

function circleTerm(axis, center) {
  if (center === 0) return `(${axis})`;
  if (center < 0) return `(${axis} + ${Math.abs(center)})`;
  return `(${axis} - ${center})`;
}

function roundOne(value) {
  return Math.round(value * 10) / 10;
}

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFrom(items) {
  return items[rand(0, items.length - 1)];
}

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }
  return copy;
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatDate(isoDate) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(isoDate));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
