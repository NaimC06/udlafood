async function askGemini(prompt, fallbackText) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === "PEGA_AQUI_TU_API_KEY") {
    return fallbackText;
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          generationConfig: {
            temperature: 0.9,
            topP: 0.95,
            maxOutputTokens: 500
          },
          contents: [
            {
              parts: [
                {
                  text: prompt
                }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();

    return (
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      fallbackText
    );
  } catch (error) {
    console.error("[Gemini] Error:", error);
    return fallbackText;
  }
}

module.exports = { askGemini };