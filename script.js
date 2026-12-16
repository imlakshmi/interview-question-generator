// This file runs in the browser. It has NO API key in it.

const button = document.getElementById("generateBtn");
const results = document.getElementById("results");

// Make text safe to show on the page
function safe(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

async function generateQuestions() {
  // 1. Read the student's choices
  const choices = {
    role: document.getElementById("role").value,
    level: document.getElementById("level").value,
    type: document.getElementById("type").value,
    count: document.getElementById("count").value
  };

  // 2. Show a waiting message and stop double clicks
  button.disabled = true;
  button.textContent = "Thinking...";
  results.innerHTML = '<div class="card">Gemini is writing your questions. Please wait...</div>';

  try {
    // 3. Send the choices to our own server function (api/generate.js)
    const reply = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(choices)
    });
    const data = await reply.json();

    if (data.error) {
      results.innerHTML = '<div class="card">Sorry: ' + safe(data.error) + '</div>';
      return;
    }

    // 4. Show each question in a card
    results.innerHTML = "";
    data.questions.forEach(function (q, index) {
      results.innerHTML +=
        '<div class="card question">' +
          '<h3>Q' + (index + 1) + '. ' + safe(q.question) + '</h3>' +
          '<p><b>Sample answer:</b> ' + safe(q.answer) + '</p>' +
          '<p><b>Why they ask:</b> ' + safe(q.explanation) + '</p>' +
        '</div>';
    });
    results.innerHTML += '<button onclick="generateQuestions()">Generate Another Set</button>';

  } catch (e) {
    results.innerHTML = '<div class="card">Could not reach the server. Check your internet and try again.</div>';
  } finally {
    button.disabled = false;
    button.textContent = "Generate Questions";
  }
}

button.addEventListener("click", generateQuestions);
