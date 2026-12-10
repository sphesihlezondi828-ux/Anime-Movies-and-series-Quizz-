// Fallback SVG card in case a player's internet drops or an API is slow
function makeFallbackCard(emoji, bgColor) {
  const svg = `<svg xmlns="http://w3.org" width="200" height="200">
    <rect width="100%" height="100%" fill="${bgColor}"/>
    <text x="50%" y="55%" font-size="90" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
  </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

// Cache API data so the game loads fast after the first fetch
let superheroCache = null;
let hpCache = null;

async function fetchCharacterImage(apiType, searchName) {
  try {
    if (apiType === "anime") {
      const res = await fetch(`https://jikan.moe{encodeURIComponent(searchName)}&limit=1`);
      const data = await res.json();
      if (data.data && data.data.length > 0) {
        return data.data[0].images.jpg.image_url;
      }
    } 
    else if (apiType === "superhero") {
      if (!superheroCache) {
        const res = await fetch("https://jsdelivr.net");
        superheroCache = await res.json();
      }
      const match = superheroCache.find(hero => hero.name.toLowerCase() === searchName.toLowerCase());
      if (match && match.images) {
        return match.images.md;
      }
    } 
    else if (apiType === "hp") {
      if (!hpCache) {
        const res = await fetch("https://onrender.com");
        hpCache = await res.json();
      }
      const match = hpCache.find(char => char.name.toLowerCase().includes(searchName.toLowerCase()));
      if (match && match.image) {
        return match.image;
      }
    }
  } catch (error) {
    console.log("Image fetch failed, using fallback card:", error);
  }
  return makeFallbackCard("❓", "#1e293b");
}

// ==========================================
// QUIZ DATABASE (JUST TYPE CHARACTER NAMES!)
// ==========================================
const quizData = {
  "Anime": {
    "Dragon Ball Super": [
      {
        apiType: "anime",
        searchName: "Son Goku",
        question: "Who is this character, and what is his true race/being?",
        options: [
          "Goku — Saiyan (from Planet Vegeta)",
          "Piccolo — Namekian",
          "Frieza — Frost Demon",
          "Beerus — God of Destruction"
        ],
        answer: 0,
        reveal: "Son Goku! A Saiyan raised on Earth who unlocked Ultra Instinct."
      },
      {
        apiType: "anime",
        searchName: "Cell",
        question: "Which major villain absorbed Androids 17 and 18 to reach his Perfect Form?",
        options: ["Majin Buu", "Cell", "Jiren", "Goku Black"],
        answer: 1,
        reveal: "Perfect Cell! A bio-android created by Dr. Gero."
      }
    ],
    "Naruto Shippuden": [
      {
        apiType: "anime",
        searchName: "Naruto Uzumaki",
        question: "What power is sealed inside this main character?",
        options: [
          "One-Tailed Shukaku",
          "Nine-Tailed Fox (Kurama)",
          "Eight-Tailed Gyuki",
          "Ten-Tails"
        ],
        answer: 1,
        reveal: "Naruto Uzumaki! Jinchuriki of Kurama, the Nine-Tailed Fox."
      }
    ],
    "My Hero Academia": [
      {
        apiType: "anime",
        searchName: "Izuku Midoriya",
        question: "Who is this main character, and what Quirk did he inherit?",
        options: [
          "Izuku Midoriya — One For All",
          "Katsuki Bakugo — Explosion",
          "Tomura Shigaraki — Decay",
          "All Might — All For One"
        ],
        answer: 0,
        reveal: "Izuku Midoriya (Deku)! Born Quirkless, he inherited One For All from All Might."
      }
    ]
  },

  "Marvel Movies & Series": {
    "Spider-Man: No Way Home": [
      {
        apiType: "superhero",
        searchName: "Spider-Man",
        question: "Who is this hero, and how did he get his powers?",
        options: [
          "Peter Parker — Bitten by a radioactive spider",
          "Tony Stark — Built a powered exo-suit",
          "Bruce Banner — Gamma radiation exposure",
          "Steve Rogers — Super Soldier Serum"
        ],
        answer: 0,
        reveal: "Peter Parker (Spider-Man)! Possesses spider-sense, wall-crawling, and super agility."
      },
      {
        apiType: "superhero",
        searchName: "Green Goblin",
        question: "Which classic Spider-Man villain uses a glider and Pumpkin Bombs?",
        options: ["Doctor Octopus", "Electro", "Green Goblin (Norman Osborn)", "Sandman"],
        answer: 2,
        reveal: "Green Goblin! Norman Osborn enhanced by the unstable Goblin Formula."
      }
    ],
    "Iron Man": [
      {
        apiType: "superhero",
        searchName: "Iron Man",
        question: "What keeps shrapnel from reaching Tony Stark's heart and powers his suit?",
        options: ["The Tesseract", "The Arc Reactor", "Vibranium Core", "Pym Particles"],
        answer: 1,
        reveal: "Iron Man (Tony Stark)! Genius billionaire powered by his miniaturized Arc Reactor."
      }
    ],
    "The Incredible Hulk": [
      {
        apiType: "superhero",
        searchName: "Hulk",
        question: "What triggers Bruce Banner's transformation into the Hulk?",
        options: ["Full Moon", "Extreme Anger or Stress", "Touching Vibranium", "Magic Spells"],
        answer: 1,
        reveal: "The Hulk! Exposure to Gamma Radiation turned Dr. Bruce Banner into a rage-fueled powerhouse."
      }
    ]
  },

  "Harry Potter": {
    "The Philosopher's Stone": [
      {
        apiType: "hp",
        searchName: "Harry Potter",
        question: "Who is this boy wizard, and what kind of magical being is he?",
        options: [
          "Harry Potter — Half-Blood Wizard",
          "Draco Malfoy — Pure-Blood Wizard",
          "Rubeus Hagrid — Half-Giant",
          "Dobby — House-Elf"
        ],
        answer: 0,
        reveal: "Harry Potter! Known as 'The Boy Who Lived' after surviving Voldemort's Killing Curse."
      }
    ],
    "The Deathly Hallows": [
      {
        apiType: "hp",
        searchName: "Lord Voldemort",
        question: "Which dark villain split his soul into seven Horcruxes to become immortal?",
        options: ["Severus Snape", "Lord Voldemort (Tom Riddle)", "Lucius Malfoy", "Bellatrix Lestrange"],
        answer: 1,
        reveal: "Lord Voldemort! Dark wizard who feared death above all else."
      }
    ]
  }
};

// ==========================================
// GAME LOGIC
// ==========================================
let score = 0;
let streak = 0;
let currentFranchise = "";
let currentTitle = "";
let currentQuestions = [];
let currentIndex = 0;

function switchScreen(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");
}

function showFranchises() {
  const list = document.getElementById("franchise-list");
  list.innerHTML = "";
  Object.keys(quizData).forEach(franchise => {
    const btn = document.createElement("button");
    btn.className = "category-btn";
    btn.textContent = franchise;
    btn.onclick = () => showTitles(franchise);
    list.appendChild(btn);
  });
  switchScreen("franchise-screen");
}

function showTitles(franchise) {
  currentFranchise = franchise;
  document.getElementById("selected-franchise-title").textContent = franchise;
  const list = document.getElementById("title-list");
  list.innerHTML = "";

  Object.keys(quizData[franchise]).forEach(title => {
    const btn = document.createElement("button");
    btn.className = "category-btn";
    btn.textContent = `${title} (${quizData[franchise][title].length} Qs)`;
    btn.onclick = () => startQuiz(franchise, title);
    list.appendChild(btn);
  });
  switchScreen("title-screen");
}

function startQuiz(franchise, title) {
  currentTitle = title;
  currentQuestions = quizData[franchise][title];
  currentIndex = 0;
  document.getElementById("quiz-title-header").textContent = title;
  switchScreen("quiz-screen");
  loadQuestion();
}

async function loadQuestion() {
  const q = currentQuestions[currentIndex];
  document.getElementById("question-counter").textContent = `${currentIndex + 1} / ${currentQuestions.length}`;
  document.getElementById("question-text").textContent = q.question;

  // Reset Silhouette & Show Loading Placeholder
  const img = document.getElementById("character-img");
  img.src = makeFallbackCard("⏳", "#0f172a");
  img.className = "silhouette";
  document.getElementById("mystery-badge").style.display = "block";
  document.getElementById("reveal-box").classList.add("hidden");

  // Render Options immediately so player doesn't wait
  const optionsContainer = document.getElementById("options-container");
  optionsContainer.innerHTML = "";
  q.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = opt;
    btn.onclick = () => checkAnswer(idx, btn);
    optionsContainer.appendChild(btn);
  });

  // Automatically fetch character portrait in the background
  const fetchedUrl = await fetchCharacterImage(q.apiType, q.searchName);
  img.src = fetchedUrl;
}

function checkAnswer(selectedIndex, clickedBtn) {
  const q = currentQuestions[currentIndex];
  const allBtns = document.querySelectorAll(".option-btn");
  allBtns.forEach(b => b.disabled = true);

  const img = document.getElementById("character-img");
  const statusEl = document.getElementById("reveal-status");

  if (selectedIndex === q.answer) {
    clickedBtn.classList.add("correct");
    score += 10;
    streak += 1;
    statusEl.textContent = "✅ Correct! Character Revealed:";
    statusEl.style.color = "#22c55e";
  } else {
    clickedBtn.classList.add("wrong");
    allBtns[q.answer].classList.add("correct");
    streak = 0;
    statusEl.textContent = "❌ Wrong! Character Revealed:";
    statusEl.style.color = "#ef4444";
  }

  // Reveal full unblurred character picture
