const questions = [
  {
    question: "What is the capital of France?",
    options: ["Berlin", "Paris", "Madrid", "Rome"],
    answer: "Paris"
  },
  {
    question: "Which language runs in a web browser?",
    options: ["Java", "Python", "C++", "JavaScript"],
    answer: "JavaScript"
  },
  {
    question: "What does CSS stand for?",
    options: ["Computer Style Sheet", "Cascading Style Sheet", "Creative Style Sheet", "Colorful Style Sheet"],
    answer: "Cascading Style Sheet"
  },
  {
    question: "What year was JavaScript launched?",
    options: ["1996", "1995", "1994", "None of the above"],
    answer: "1995"
  },
  {
    question: "Which tag is used to define an internal style sheet?",
    options: ["<css>", "<script>", "<style>", "<link>"],
    answer: "<style>"
  }
];

// State
let currentQuestionIndex = 0;
let score = 0;
let timeLeft = 60;
let timer;
let username = "";
let totalQuestionsAnswered = 0;
let totalTimeSpent = 0;

// DOM elements
const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultContainer = document.getElementById("result-container");

const timeEl = document.getElementById("time");
const questionNumberEl = document.getElementById("question-number");
const questionEl = document.getElementById("question");
const optionsEl = document.getElementById("options");
const nextBtn = document.getElementById("next-btn");

const scoreEl = document.getElementById("score");
const emojiEl = document.getElementById("emoji");
const highScoreEl = document.getElementById("high-score");
const displayNameEl = document.getElementById("display-name");
const accuracyEl = document.getElementById("accuracy");
const avgTimeEl = document.getElementById("avg-time");

const progressFill = document.getElementById("progress-fill");
const leaderboardStartEl = document.getElementById("leaderboard-start");
const leaderboardListEl = document.getElementById("leaderboard-list");

const darkToggle = document.getElementById("dark-toggle");
const darkToggleQuiz = document.getElementById("dark-toggle-quiz");

// Sound effects
function playSound(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    if (type === "correct") {
      o.type = "sine";
      o.frequency.value = 440;
      g.gain.value = 0.15;
      o.start();
      o.stop(ctx.currentTime + 0.12);
    } else if (type === "wrong") {
      o.type = "triangle";
      o.frequency.value = 220;
      g.gain.value = 0.15;
      o.start();
      o.stop(ctx.currentTime + 0.25);
    }
  } catch (e) {
    console.warn("AudioContext not supported");
  }
}

// Leaderboard utilities
function getLeaderboard() {
  const raw = localStorage.getItem("leaderboard");
  return raw ? JSON.parse(raw) : [];
}
function saveLeaderboard(list) {
  localStorage.setItem("leaderboard", JSON.stringify(list));
}
function updateLeaderboard(name, score) {
  const board = getLeaderboard();
  board.push({
    name: name || "Anonymous",
    score,
    date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
  });
  board.sort((a, b) => b.score - a.score || new Date(b.date) - new Date(a.date));
  const top5 = board.slice(0, 5);
  saveLeaderboard(top5);
  return top5;
}
function renderLeaderboardStart() {
  const top = getLeaderboard().slice(0, 5);
  leaderboardStartEl.innerHTML = "";
  if (top.length === 0) {
    leaderboardStartEl.innerHTML = "<li>No scores yet</li>";
    return;
  }
  top.forEach(item => {
    const li = document.createElement("li");
    li.textContent = `${item.name} - ${item.score} (${item.date})`;
    leaderboardStartEl.appendChild(li);
  });
}
function renderLeaderboardFull() {
  const top = getLeaderboard().slice(0, 5);
  leaderboardListEl.innerHTML = "";
  if (top.length === 0) {
    leaderboardListEl.innerHTML = "<li>No entries</li>";
    return;
  }
  top.forEach(item => {
    const li = document.createElement("li");
    li.textContent = `${item.name} - ${item.score} (${item.date})`;
    leaderboardListEl.appendChild(li);
  });
}

// Dark mode toggle
function applyDarkMode(enabled) {
  if (enabled) document.documentElement.classList.add("dark");
  else document.documentElement.classList.remove("dark");
  localStorage.setItem("darkMode", enabled ? "1" : "0");
}
darkToggle.addEventListener("change", () => applyDarkMode(darkToggle.checked));
darkToggleQuiz.addEventListener("change", () => {
  darkToggle.checked = darkToggleQuiz.checked;
  applyDarkMode(darkToggleQuiz.checked);
});
const storedMode = localStorage.getItem("darkMode");
if (storedMode === "1") {
  darkToggle.checked = true;
  darkToggleQuiz.checked = true;
  applyDarkMode(true);
}

// Start quiz
document.getElementById("start-btn").addEventListener("click", () => {
  const input = document.getElementById("username");
  username = input.value.trim() || "Player";
  displayNameEl.textContent = username;
  startScreen.classList.add("hide");
  quizScreen.classList.remove("hide");
  score = 0;
  currentQuestionIndex = 0;
  totalQuestionsAnswered = 0;
  totalTimeSpent = 0;
  showQuestion();
  startTimer();
});

// Timer
function startTimer() {
  timeLeft = 60;
  timeEl.textContent = timeLeft;
  progressFill.style.width = "100%";
  timer = setInterval(() => {
    timeLeft--;
    timeEl.textContent = timeLeft;
    progressFill.style.width = (timeLeft / 60) * 100 + "%";
    if (timeLeft <= 0) {
      clearInterval(timer);
      endQuiz();
    }
  }, 1000);
}

function showQuestion() {
  const q = questions[currentQuestionIndex];
  questionNumberEl.textContent = `Question ${currentQuestionIndex + 1} of ${questions.length}`;
  questionEl.textContent = q.question;
  optionsEl.innerHTML = "";
  nextBtn.classList.add("hide");

  q.options.forEach(option => {
    const btn = document.createElement("button");
    btn.textContent = option;
    btn.onclick = () => checkAnswer(option);
    optionsEl.appendChild(btn);
  });
}

function checkAnswer(selected) {
  totalQuestionsAnswered++;
  const correct = questions[currentQuestionIndex].answer;
  if (selected === correct) {
    score++;
    playSound("correct");
  } else {
    playSound("wrong");
  }

  const buttons = optionsEl.querySelectorAll("button");
  buttons.forEach(btn => {
    btn.disabled = true;
    if (btn.textContent === correct) {
      btn.style.backgroundColor = "#a8e6a3";
    } else if (btn.textContent === selected) {
      btn.style.backgroundColor = "#f8a5a5";
    }
  });

  nextBtn.classList.remove("hide");
}

nextBtn.onclick = () => {
  currentQuestionIndex++;
  if (currentQuestionIndex < questions.length) {
    showQuestion();
  } else {
    endQuiz();
  }
};

function endQuiz() {
  clearInterval(timer);
  totalTimeSpent = 60 - timeLeft;

  quizScreen.classList.add("hide");
  resultContainer.classList.remove("hide");
  scoreEl.textContent = score;

  // Emoji
  if (score === questions.length) {
    emojiEl.textContent = "🏆 Excellent!";
  } else if (score >= questions.length / 2) {
    emojiEl.textContent = "😊 Good Job!";
  } else {
    emojiEl.textContent = "😕 Try Again!";
  }

  // High score
  const currentHigh = localStorage.getItem("highScore") || 0;
  if (score > currentHigh) {
    localStorage.setItem("highScore", score);
    highScoreEl.textContent = score + " (New!)";
  } else {
    highScoreEl.textContent = currentHigh;
  }

  // Stats
  const accuracy = ((score / totalQuestionsAnswered) * 100).toFixed(1);
  const avgTime = totalQuestionsAnswered ? (totalTimeSpent / totalQuestionsAnswered).toFixed(2) : 0;
  accuracyEl.textContent = accuracy;
  avgTimeEl.textContent = avgTime;

  updateLeaderboard(username, score);
  renderLeaderboardFull();
}

function restartQuiz() {
  resultContainer.classList.add("hide");
  startScreen.classList.remove("hide");
  document.getElementById("username").value = username;
  renderLeaderboardStart();
}

function clearLeaderboard() {
  localStorage.removeItem("leaderboard");
  localStorage.removeItem("highScore");
  renderLeaderboardStart();
  renderLeaderboardFull();
  highScoreEl.textContent = "0";
}

renderLeaderboardStart();
