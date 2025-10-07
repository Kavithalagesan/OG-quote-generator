/* script.js
   Shared logic for:
   - Rendering questions (questions.html)
   - Handling submission & storing score
   - Result page: reading score, fetching quotes, showing UI
*/

/* ---------- Questions content ---------- */
const QUESTIONS = [
  "I feel overwhelmed often",
  "I have trouble sleeping",
  "I feel anxious frequently",
  "I find it hard to relax",
  "I feel low energy",
  "I get irritated quickly",
  "I overthink a lot",
  "I feel like avoiding people",
  "I feel pressure daily",
  "I struggle to focus"
];

const STORAGE_KEY = 'calmquotes_stressScore';

/* ---------- Utility ---------- */
function qs(selector, root = document) {
  return root.querySelector(selector);
}
function qsa(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

/* ---------- Render questions (on questions.html) ---------- */
function renderQuestions() {
  const container = qs('#questionsContainer');
  if (!container) return;

  container.innerHTML = '';
  QUESTIONS.forEach((text, idx) => {
    const qId = `q${idx+1}`;
    const row = document.createElement('div');
    row.className = 'q-row';
    row.innerHTML = `
      <div class="q-text"><strong>${idx+1}.</strong> ${text}</div>
      <div class="radio-group" role="radiogroup" aria-labelledby="${qId}">
        ${[1,2,3,4,5].map(v => `
          <label class="radio" data-value="${v}" title="${v}">
            <input type="radio" name="${qId}" value="${v}" aria-label="${text} - ${v}">
            <span>${v}</span>
          </label>
        `).join('')}
      </div>
    `;
    container.appendChild(row);

    // Make clickable labels toggle state (for visual)
    const radios = row.querySelectorAll('.radio');
    radios.forEach(r => {
      r.addEventListener('click', () => {
        // uncheck siblings
        radios.forEach(sib => sib.dataset.checked = 'false');
        // check this
        r.dataset.checked = 'true';
        r.querySelector('input').checked = true;
      });
    });
  });
}

/* ---------- Survey form handling ---------- */
function setupSurveyHandlers() {
  const form = qs('#surveyForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const score = calculateScore();
    if (score === null) {
      alert('Please answer all questions (choose 1 to 5).');
      return;
    }
    localStorage.setItem(STORAGE_KEY, String(score));
    // proceed to result page
    window.location.href = 'result.html';
  });

  const clearBtn = qs('#clearBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      // clear inputs and visual state
      qsa('.radio input').forEach(inp => inp.checked = false);
      qsa('.radio').forEach(r => r.dataset.checked = 'false');
    });
  }
}

/* Calculate total score; return null if any unanswered */
function calculateScore() {
  let total = 0;
  for (let i = 0; i < QUESTIONS.length; i++) {
    const qName = `q${i+1}`;
    const el = document.querySelector(`input[name="${qName}"]:checked`);
    if (!el) return null;
    total += parseInt(el.value, 10);
  }
  return total;
}

/* ---------- Result page logic ---------- */
function showResult() {
  const scoreStr = localStorage.getItem(STORAGE_KEY);
  const scorePill = qs('#scorePill');
  const resultSub = qs('#resultSub');
  const resultTitle = qs('#resultTitle');

  if (!scoreStr) {
    // No score saved — redirect to questions
    resultTitle.innerText = 'No survey found';
    resultSub.innerText = 'Please take the survey first.';
    if (scorePill) scorePill.style.display = 'none';
    return;
  }

  const score = parseInt(scoreStr, 10);
  if (scorePill) scorePill.innerText = `Score: ${score} / ${QUESTIONS.length * 5}`;

  // Determine stress level
  const max = QUESTIONS.length * 5;
  const pct = (score / max);
  let message = '';
  if (pct <= 0.33) {
    message = "You're showing low stress — nice balance. Here's a positive quote.";
  } else if (pct <= 0.66) {
    message = "Mild stress detected. A motivational quote might help.";
  } else {
    message = "High stress level detected. Take a deep breath and read this.";
  }
  if (resultSub) resultSub.innerText = message;

  // Decorative change based on stress (e.g., change pill color)
  adaptUIByScore(pct);

  // Fetch quote
  fetchAndShowQuote();
}

/* Adjust UI accents based on stress percentage */
function adaptUIByScore(pct) {
  const card = document.querySelector('.result-card');
  if (!card) return;
  // Low stress -> calm pastel green tint; medium -> soft yellow; high -> gentle pink
  if (pct <= 0.33) {
    card.style.border = '1px solid rgba(34,197,94,0.08)';
  } else if (pct <= 0.66) {
    card.style.border = '1px solid rgba(250,204,21,0.08)';
  } else {
    card.style.border = '1px solid rgba(239,68,68,0.06)';
  }
}

/* ---------- Fetch quote from public API ---------- */
async function fetchAndShowQuote() {
  const quoteEl = qs('#quote');
  const authorEl = qs('#author');

  // Provide immediate UI feedback
  if (quoteEl) quoteEl.innerText = 'Loading quote…';
  if (authorEl) authorEl.innerText = '';

  // Primary API - quotable (no API key)
  const URL = 'https://api.quotable.io/random';

  try {
    const res = await fetch(URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    if (quoteEl) quoteEl.innerText = `“${data.content}”`;
    if (authorEl) authorEl.innerText = `— ${data.author || 'Unknown'}`;
  } catch (err) {
    // Fallback static quotes if network fails
    const fallback = getFallbackQuote();
    if (quoteEl) quoteEl.innerText = `“${fallback.text}”`;
    if (authorEl) authorEl.innerText = `— ${fallback.author}`;
  }
}

/* Return a random fallback quote */
function getFallbackQuote() {
  const list = [
    { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb" },
    { text: "You are stronger than you think — one step at a time.", author: "CalmQuotes" },
    { text: "Small progress is still progress. Keep going.", author: "Unknown" },
    { text: "Breathe. This too shall pass.", author: "Unknown" }
  ];
  return list[Math.floor(Math.random() * list.length)];
}

/* ---------- Buttons on result page ---------- */
function setupResultButtons() {
  const newSurvey = qs('#newSurvey');
  if (newSurvey) {
    newSurvey.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      window.location.href = 'questions.html';
    });
  }
  const anotherQuote = qs('#anotherQuote');
  if (anotherQuote) {
    anotherQuote.addEventListener('click', async () => {
      // fetch & replace quote
      await fetchAndShowQuote();
    });
  }
}

/* ---------- Auto-initialize depending on page ---------- */
(function init() {
  // If we're on questions page
  if (document.querySelector('#questionsContainer')) {
    renderQuestions();
    setupSurveyHandlers();
  }

  // If we're on result page
  if (document.querySelector('.result-card')) {
    showResult();
    setupResultButtons();
  }
})();
