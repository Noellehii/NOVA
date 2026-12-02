
const NOVA = (() => {
  const STORAGE_KEY = "nova_conversations_v1";

  const welcome = document.getElementById("welcome");
  const conversation = document.getElementById("conversation");
  const chatForm = document.getElementById("chatForm");
  const messageInput = document.getElementById("messageInput");
  const newChatBtn = document.getElementById("newChatBtn");
  const sendBtn = document.getElementById("sendBtn");
  const sidebar = document.getElementById("sidebar");
  const menuBtn = document.getElementById("menuBtn");

  let messages = [];
  let currentView = "chat";

  function loadMessages() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      messages = saved ? JSON.parse(saved) : [];
    } catch {
      messages = [];
    }

    if (!Array.isArray(messages)) {
      messages = [];
    }

    renderMessages();
  }

  function saveMessages() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(messages)
      );
    } catch (error) {
      console.warn("NOVA could not save conversation:", error);
    }
  }

  function renderMessages() {
    conversation.innerHTML = "";

    const hasMessages = messages.length > 0;

    welcome.style.display = hasMessages ? "none" : "flex";
    conversation.classList.toggle("visible", hasMessages);

    messages.forEach((message) => {
      const messageElement = document.createElement("article");
      messageElement.className = `message ${message.role}`;

      const avatar = document.createElement("div");
      avatar.className = "message-avatar";
      avatar.textContent = message.role === "user" ? "P" : "N";

      const content = document.createElement("div");
      content.className = "message-content";

      const label = document.createElement("span");
      label.className = "message-label";
      label.textContent = message.role === "user" ? "You" : "NOVA";

      const text = document.createElement("div");
      text.textContent = message.content;

      content.append(label, text);
      messageElement.append(avatar, content);
      conversation.appendChild(messageElement);
    });

    conversation.scrollTop = conversation.scrollHeight;
  }

  function addMessage(role, content) {
    messages.push({
      role,
      content,
      createdAt: new Date().toISOString()
    });

    saveMessages();
    renderMessages();
  }

  function sendMessage(content) {
    const text = content.trim();

    if (!text) return;

    addMessage("user", text);

    messageInput.value = "";
    resizeInput();

    // Temporary demo response.
    // A real AI model will be connected later.
    setTimeout(() => {
      addMessage(
        "assistant",
        "NOVA's interface is working. The AI engine has not been connected yet. We'll connect a real model in the next stage."
      );
    }, 500);
  }

  function newConversation() {
    messages = [];
    saveMessages();
    renderMessages();

    messageInput.value = "";
    resizeInput();

    sidebar.classList.remove("open");
    messageInput.focus();
  }

  function resizeInput() {
    messageInput.style.height = "auto";
    messageInput.style.height =
      Math.min(messageInput.scrollHeight, 180) + "px";
  }

  function switchView(view) {
    currentView = view;

    document.querySelectorAll(".nav-item[data-view]").forEach((item) => {
      item.classList.toggle(
        "active",
        item.dataset.view === view
      );
    });

    const titles = {
      chat: "AI Workspace",
      projects: "Projects",
      files: "Files",
      research: "Research",
      code: "Code Studio",
      settings: "Settings"
    };

    document.querySelector(".workspace-title span:last-child").textContent =
      titles[view] || "Workspace";

    if (view !== "chat") {
      welcome.style.display = "flex";
      conversation.classList.remove("visible");

      welcome.innerHTML = `
        <div class="nova-symbol">
          <div class="symbol-core">N</div>
        </div>

        <div class="welcome-label">NOVA WORKSPACE</div>

        <h1>
          ${titles[view] || "Workspace"}<br>
          <span>Coming soon</span>
        </h1>

        <p class="welcome-description">
          This section will be built in a later stage.
        </p>

        <button class="suggestion" id="backToChat" style="margin-top: 28px;">
          Return to AI Workspace
        </button>
      `;

      document.getElementById("backToChat").addEventListener(
        "click",
        () => {
          welcome.innerHTML = originalWelcome;
          switchView("chat");
        }
      );
    } else {
      welcome.innerHTML = originalWelcome;
      renderMessages();
    }

    sidebar.classList.remove("open");
  }

  const originalWelcome = welcome.innerHTML;

  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(messageInput.value);
  });

  messageInput.addEventListener("input", resizeInput);

  messageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      chatForm.requestSubmit();
    }
  });

  newChatBtn.addEventListener("click", newConversation);

  menuBtn.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });

  document.querySelectorAll(".nav-item[data-view]").forEach((item) => {
    item.addEventListener("click", () => {
      switchView(item.dataset.view);
    });
  });

  document.querySelectorAll(".suggestion[data-prompt]").forEach((button) => {
    button.addEventListener("click", () => {
      sendMessage(button.dataset.prompt);
    });
  });

  loadMessages();

  return {
    newConversation,
    sendMessage,
    switchView
  };
})();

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
