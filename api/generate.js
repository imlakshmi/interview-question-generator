// This file runs on Vercel's server, not in the browser.
// It keeps your Gemini API key secret.

const ROLES = ["Python Developer", "Java Developer", "Data Analyst", "Web Developer"];
const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const TYPES = ["Technical", "HR", "Both"];
const MODEL = "gemini-flash-latest";

export default {
  async fetch(request) {
    // 1. Only accept POST requests from our web page
    if (request.method !== "POST") {
      return Response.json({ error: "Please use the Generate button." }, { status: 405 });
    }

    // 2. Read the student's choices and check they are allowed values
    const body = await request.json().catch(() => ({}));
    const role = body.role;
    const level = body.level;
    const type = body.type;
    const count = Number(body.count);

    if (!ROLES.includes(role) || !LEVELS.includes(level) || !TYPES.includes(type) ||
        !(count >= 1 && count <= 10)) {
      return Response.json({ error: "Please choose a valid option from each list." }, { status: 400 });
    }

    // 3. Get the secret key from Vercel Environment Variables
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json({ error: "API key missing. Add GEMINI_API_KEY in Vercel settings and redeploy." }, { status: 500 });
    }

    // 4. Write the instruction (prompt) for Gemini
    const kind = type === "Both" ? "technical and HR" : type;
    const prompt =
      "You are an interview preparation assistant for college students. " +
      "Generate " + count + " " + level.toLowerCase() + "-level " + kind +
      " interview questions for a " + role + ". " +
      "For each question, provide a clear sample answer and a short explanation of why it is asked. " +
      "Keep the language simple. Do not claim that these are actual questions from a particular company. " +
      'Reply only with JSON in this shape: {"questions":[{"question":"...","answer":"...","explanation":"..."}]}';

    // 5. Call Gemini
    const url = "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent";
    const geminiReply = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });

    if (!geminiReply.ok) {
      const details = await geminiReply.text();
      console.log("Gemini error:", geminiReply.status, details);
      const message = geminiReply.status === 429
        ? "Free limit reached for now. Please wait a minute and try again."
        : "Gemini could not answer (error " + geminiReply.status + "). Check the Vercel logs.";
      return Response.json({ error: message }, { status: 502 });
    }

    // 6. Take out the questions and send them back to the web page
    try {
      const data = await geminiReply.json();
      const text = data.candidates[0].content.parts[0].text;
      const result = JSON.parse(text);
      return Response.json({ questions: result.questions });
    } catch (e) {
      return Response.json({ error: "Gemini gave an unexpected answer. Please try again." }, { status: 502 });
    }
  }
};
