
async function sendMessage(content) {
  const text = content.trim();

  if (!text) return;

  addMessage("user", text);

  messageInput.value = "";
  resizeInput();

  sendBtn.disabled = true;

  try {
    const response = await fetch(
      "https://nova-ai.vaki2929.workers.dev/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: text
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.details || data.error || "Request failed"
      );
    }

    addMessage("assistant", data.reply);
  } catch (error) {
    console.error("NOVA AI error:", error);

    addMessage(
      "assistant",
      "I couldn't connect to my AI engine. Please try again. Error: " +
        error.message
    );
  } finally {
    sendBtn.disabled = false;
  }
}
