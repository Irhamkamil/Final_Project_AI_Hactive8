document.addEventListener("DOMContentLoaded", () => {
  const chatForm = document.getElementById("chat-form");
  const userInput = document.getElementById("user-input");
  const chatBox = document.getElementById("chat-box");

  // Toolbar (opsional, ada di markup yang aku kirim sebelumnya)
  const btnTheme = document.getElementById("toggle-theme");
  const btnClear = document.getElementById("clear-chat");
  const btnNew = document.getElementById("new-chat");

  let conversationHistory = [];

  // =============== THEME TOGGLE ===============
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme) root.setAttribute("data-theme", savedTheme);

  btnTheme?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  });

  // =============== CLEAR / NEW CHAT ===========
  function resetChat(showGreeting = false) {
    conversationHistory = [];
    chatBox.innerHTML = "";
    if (showGreeting) {
      appendMessage("model", "Halo, ada yang bisa kubantu?");
    }
  }
  btnClear?.addEventListener("click", () => resetChat(false));
  btnNew?.addEventListener("click", () => resetChat(true));

  // =============== QUICK PROMPTS ==============
  // Chip prompt di header (kalau ada)
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      userInput.value = chip.textContent.trim();
      userInput.focus();
    });
  });

  // =============== FORM SUBMIT =================
  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const userMessage = userInput.value.trim();
    if (!userMessage) return;

    // tampilkan pesan user
    appendMessage("user", userMessage);
    conversationHistory.push({ role: "user", content: userMessage });
    userInput.value = "";

    // indikator mengetik + disable submit
    const typingBubble = showTyping();
    const submitBtn = chatForm.querySelector('button[type="submit"]');
    submitBtn?.setAttribute("disabled", "true");

    try {
      const response = await fetch("/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversationHistory })
      });

      if (!response.ok) {
        throw new Error("Failed to get response from server.");
      }

      const data = await response.json();
      const botResponse = data.response || "Maaf, tidak ada respons.";

      // ganti typing dengan bubble kosong lalu ketik perlahan
      hideTyping(typingBubble);
      const botEl = appendMessage("model", "");
      await typewriter(botEl, botResponse, 12); // 12ms per karakter

      conversationHistory.push({ role: "model", content: botResponse });
    } catch (error) {
      console.error("Error:", error);
      hideTyping(typingBubble);
      const errorMessage = "Gagal mengambil respons dari server.";
      appendMessage("model", errorMessage);
      conversationHistory.push({ role: "model", content: errorMessage });
    } finally {
      submitBtn?.removeAttribute("disabled");
      scrollToBottom();
    }
  });

  // =============== HELPERS ====================

  function appendMessage(role, content) {
    const el = document.createElement("div");
    el.classList.add("message", role);
    el.textContent = content;
    chatBox.appendChild(el);
    scrollToBottom();
    return el;
  }

  function showTyping() {
    // bubble + tiga titik
    const bubble = document.createElement("div");
    bubble.className = "message model";

    const wrap = document.createElement("div");
    wrap.className = "typing";

    for (let i = 0; i < 3; i++) {
      const dot = document.createElement("span");
      dot.className = "dot";
      wrap.appendChild(dot);
    }

    bubble.appendChild(wrap);
    chatBox.appendChild(bubble);
    scrollToBottom();
    return bubble;
  }

  function hideTyping(bubble) {
    if (bubble && bubble.remove) bubble.remove();
  }

  function scrollToBottom() {
    chatBox.scrollTo({ top: chatBox.scrollHeight, behavior: "smooth" });
  }

  async function typewriter(targetEl, text, speed = 14) {
    // aman untuk teks panjang
    const chunks = Array.from(text);
    for (let i = 0; i < chunks.length; i++) {
      targetEl.textContent += chunks[i];
      if (i % 4 === 0) await sleep(speed); // irama halus, tidak terlalu berat
    }
  }

  function sleep(ms) {
    return new Promise((res) => setTimeout(res, ms));
  }
});
