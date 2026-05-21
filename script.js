const WORKER_URL = "https://learning-support-ai-worker.0218yuki-m.workers.dev/";

const chatLog = document.getElementById("chatLog");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const clearBtn = document.getElementById("clearBtn");
const imageInput = document.getElementById("imageInput");
const previewArea = document.getElementById("previewArea");
const imagePreview = document.getElementById("imagePreview");
const removeImageBtn = document.getElementById("removeImageBtn");
const currentSubject = document.getElementById("currentSubject");
const currentMode = document.getElementById("currentMode");

let selectedSubject = "auto";
let selectedImage = null;

const subjectNames = {
  auto: "自動判定モード",
  math: "算数・数学の先生",
  english: "英語の先生",
  japanese: "国語の先生",
  science: "理科の先生",
  social: "社会の先生",
};

const modeNames = {
  explain: "単元を説明してほしい",
  hint: "解き方がわからない",
  check: "答え・途中式を見てほしい",
};

document.querySelectorAll(".subject-btn").forEach((button) => {
  button.addEventListener("click", () => {
    document
      .querySelectorAll(".subject-btn")
      .forEach((btn) => btn.classList.remove("active"));

    button.classList.add("active");
    selectedSubject = button.dataset.subject;
    currentSubject.textContent = subjectNames[selectedSubject];
  });
});

document.querySelectorAll("input[name='mode']").forEach((radio) => {
  radio.addEventListener("change", () => {
    currentMode.textContent = modeNames[getSelectedMode()];
  });
});

function getSelectedMode() {
  return document.querySelector("input[name='mode']:checked").value;
}

userInput.addEventListener("input", () => {
  userInput.style.height = "auto";
  userInput.style.height = `${userInput.scrollHeight}px`;
});

userInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

sendBtn.addEventListener("click", sendMessage);

imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];
  if (!file) return;

  selectedImage = file;
  const reader = new FileReader();

  reader.onload = () => {
    imagePreview.src = reader.result;
    previewArea.classList.remove("hidden");
  };

  reader.readAsDataURL(file);
});

removeImageBtn.addEventListener("click", () => {
  selectedImage = null;
  imageInput.value = "";
  imagePreview.src = "";
  previewArea.classList.add("hidden");
});

clearBtn.addEventListener("click", () => {
  chatLog.innerHTML = `
    <div class="message ai">
      <div class="avatar">先</div>
      <div class="bubble">
        <p>会話をリセットしました。</p>
        <p>質問を送ってください。</p>
      </div>
    </div>
  `;
});

async function sendMessage() {
  const text = userInput.value.trim();

  if (!text && !selectedImage) return;

  addMessage("user", text || "画像を送信しました", selectedImage);

  const mode = getSelectedMode();
  const subject = selectedSubject;

  userInput.value = "";
  userInput.style.height = "auto";
  selectedImage = null;
  imageInput.value = "";
  imagePreview.src = "";
  previewArea.classList.add("hidden");

  showTyping();
  sendBtn.disabled = true;

  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: text,
        subject: subjectNames[subject],
        mode: modeNames[mode],
      }),
    });

    const data = await response.json();

    removeTyping();

    if (!response.ok) {
      addMessage(
        "ai",
        data.answer || "AIとの接続でエラーが起きました。設定を確認してください。"
      );
      return;
    }

    addMessage("ai", data.answer || "返答を作れませんでした。もう一度送ってください。");
  } catch (error) {
    removeTyping();
    addMessage(
      "ai",
      "通信エラーが起きました。Cloudflare WorkerのURLや設定を確認してください。"
    );
  } finally {
    sendBtn.disabled = false;
  }
}

function addMessage(role, text, imageFile = null) {
  const message = document.createElement("div");
  message.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "ai" ? "先" : "私";

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  String(text)
    .split("\n")
    .forEach((line) => {
      const p = document.createElement("p");
      p.textContent = line;
      bubble.appendChild(p);
    });

  if (imageFile) {
    const img = document.createElement("img");
    img.className = "attached-image";
    img.alt = "添付画像";
    img.src = URL.createObjectURL(imageFile);
    bubble.appendChild(img);
  }

  message.appendChild(avatar);
  message.appendChild(bubble);
  chatLog.appendChild(message);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function showTyping() {
  const message = document.createElement("div");
  message.className = "message ai";
  message.id = "typing";

  message.innerHTML = `
    <div class="avatar">先</div>
    <div class="bubble">
      <p>考え方を整理しています...</p>
    </div>
  `;

  chatLog.appendChild(message);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function removeTyping() {
  const typing = document.getElementById("typing");
  if (typing) typing.remove();
}
