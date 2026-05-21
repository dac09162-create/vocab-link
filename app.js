const STORAGE_KEY = "vocab-link-draft-v1";

const sampleRows = [
  ["abandon", "버리다, 포기하다"],
  ["brief", "짧은, 간단한"],
  ["contrast", "대조하다, 차이"],
  ["evidence", "증거"],
  ["maintain", "유지하다"],
  ["reluctant", "꺼리는"],
  ["significant", "중요한, 상당한"],
  ["transfer", "옮기다, 이전하다"],
];

let draft = loadDraft() || {
  title: "Day 1 Vocabulary",
  author: "",
  direction: "wordToMeaning",
  mode: "choice",
  questionCount: 10,
  choiceCount: 4,
  rows: sampleRows.map(([term, meaning]) => ({ term, meaning })),
};

let quizState = null;
let toastTimer = null;

const app = document.querySelector("#app");

window.addEventListener("hashchange", render);
render();

function render() {
  const shared = readQuizFromHash();
  if (shared) {
    renderQuiz(shared);
    return;
  }
  renderCreator();
}

function renderCreator() {
  app.innerHTML = `
    <main class="shell">
      <header class="topbar">
        <div class="brand">
          <div class="mark">V</div>
          <div>
            <h1>단어링크</h1>
            <span>링크로 바로 푸는 단어시험</span>
          </div>
        </div>
        <div class="top-actions">
          <button class="button secondary small" data-action="sample">예시</button>
          <button class="button secondary small" data-action="clear">초기화</button>
        </div>
      </header>

      <section class="layout">
        <div>
          <div class="panel">
            <div class="panel-header">
              <div>
                <h2 class="panel-title">시험 만들기</h2>
                <p class="panel-subtitle">스프레드시트에서 두 열을 복사해 붙여넣거나 CSV/TXT 파일을 올릴 수 있습니다.</p>
              </div>
            </div>

            <div class="grid two">
              <div class="field">
                <label for="title">시험 이름</label>
                <input id="title" class="input" value="${escapeAttr(draft.title)}" data-bind="title" />
              </div>
              <div class="field">
                <label for="author">올린 사람</label>
                <input id="author" class="input" value="${escapeAttr(draft.author)}" data-bind="author" placeholder="이름 또는 반" />
              </div>
            </div>

            <div class="grid three" style="margin-top: 12px;">
              <div class="field">
                <label for="direction">문제 방향</label>
                <select id="direction" class="select" data-bind="direction">
                  <option value="wordToMeaning" ${selected(draft.direction, "wordToMeaning")}>단어 보고 뜻 고르기</option>
                  <option value="meaningToWord" ${selected(draft.direction, "meaningToWord")}>뜻 보고 단어 고르기</option>
                  <option value="mixed" ${selected(draft.direction, "mixed")}>섞어서 내기</option>
                </select>
              </div>
              <div class="field">
                <label for="mode">답변 방식</label>
                <select id="mode" class="select" data-bind="mode">
                  <option value="choice" ${selected(draft.mode, "choice")}>객관식</option>
                  <option value="type" ${selected(draft.mode, "type")}>직접 입력</option>
                </select>
              </div>
              <div class="field">
                <label for="questionCount">문항 수</label>
                <input id="questionCount" class="input" type="number" min="1" max="200" value="${escapeAttr(draft.questionCount)}" data-bind="questionCount" />
              </div>
            </div>

            <div class="section-block">
              <div class="panel-header">
                <div>
                  <h3 class="panel-title">단어 가져오기</h3>
                  <p class="panel-subtitle">첫 번째 열은 단어, 두 번째 열은 뜻으로 읽습니다.</p>
                </div>
              </div>
              <textarea class="textarea" id="pasteArea" placeholder="abandon,버리다&#10;brief,짧은"></textarea>
              <div class="upload-row">
                <button class="button primary" data-action="parsePaste">붙여넣은 내용 불러오기</button>
                <input class="file-input" id="fileInput" type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" />
              </div>
            </div>

            <div class="section-block">
              <div class="panel-header">
                <div>
                  <h3 class="panel-title">단어 목록</h3>
                  <p class="panel-subtitle">${validRows().length}개 단어가 준비되었습니다.</p>
                </div>
                <button class="button secondary small" data-action="addRow">행 추가</button>
              </div>
              ${renderWordTable()}
            </div>
          </div>
        </div>

        <aside>
          <div class="panel">
            <div class="panel-header">
              <div>
                <h2 class="panel-title">공유</h2>
                <p class="panel-subtitle">생성된 링크를 아이패드에서 열면 바로 시험을 볼 수 있습니다.</p>
              </div>
            </div>
            <div class="stats">
              <div class="stat"><strong>${validRows().length}</strong><span>단어</span></div>
              <div class="stat"><strong>${safeQuestionCount()}</strong><span>문항</span></div>
              <div class="stat"><strong>${draft.mode === "choice" ? draft.choiceCount : "-"}</strong><span>보기</span></div>
            </div>
            <div id="shareNotice">${renderCreatorNotice()}</div>
            <div class="share-box">
              <button class="button primary full" data-action="generate">링크 만들기</button>
              <div class="copy-row">
                <input class="input" id="shareUrl" readonly placeholder="링크를 만들면 여기에 표시됩니다." />
                <button class="button secondary" data-action="copyShare" disabled>복사</button>
              </div>
              <a class="button ghost full hidden" id="previewLink" href="#">시험 열기</a>
            </div>
          </div>

          <div class="panel">
            <h2 class="panel-title">업로드 형식</h2>
            <p class="panel-subtitle">CSV, TSV, 또는 엑셀에서 복사한 두 열을 지원합니다.</p>
            <div class="notice" style="margin-top: 12px;">
              apple,사과<br />
              decision,결정<br />
              improve,개선하다
            </div>
          </div>
        </aside>
      </section>
    </main>
  `;

  wireCreatorEvents();
}

function renderWordTable() {
  const rows = draft.rows.length ? draft.rows : [{ term: "", meaning: "" }];
  return `
    <div class="word-table">
      <div class="word-head">
        <div>단어</div>
        <div>뜻</div>
        <div></div>
      </div>
      ${rows
        .map(
          (row, index) => `
            <div class="word-row">
              <input value="${escapeAttr(row.term)}" data-row="${index}" data-col="term" placeholder="word" />
              <input value="${escapeAttr(row.meaning)}" data-row="${index}" data-col="meaning" placeholder="뜻" />
              <button class="icon-button" title="삭제" data-action="removeRow" data-index="${index}">×</button>
            </div>
          `,
        )
        .join("")}
    </div>
  `;
}

function wireCreatorEvents() {
  document.querySelectorAll("[data-bind]").forEach((input) => {
    input.addEventListener("input", (event) => {
      const key = event.target.dataset.bind;
      const value = event.target.type === "number" ? Number(event.target.value) : event.target.value;
      draft[key] = value;
      persistDraft();
      refreshCreatorMeta();
    });
  });

  document.querySelectorAll("[data-row]").forEach((input) => {
    input.addEventListener("input", (event) => {
      const index = Number(event.target.dataset.row);
      const col = event.target.dataset.col;
      draft.rows[index][col] = event.target.value;
      persistDraft();
      refreshCreatorMeta();
    });
  });

  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", handleCreatorAction);
  });

  document.querySelector("#fileInput").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const text = await file.text();
    importRows(text);
  });
}

function handleCreatorAction(event) {
  const action = event.currentTarget.dataset.action;
  if (action === "sample") {
    draft.rows = sampleRows.map(([term, meaning]) => ({ term, meaning }));
    draft.title = "Day 1 Vocabulary";
    persistDraft();
    renderCreator();
    showToast("예시 단어를 넣었습니다.");
  }
  if (action === "clear") {
    draft.rows = [{ term: "", meaning: "" }];
    persistDraft();
    renderCreator();
    showToast("단어 목록을 비웠습니다.");
  }
  if (action === "addRow") {
    draft.rows.push({ term: "", meaning: "" });
    persistDraft();
    renderCreator();
  }
  if (action === "removeRow") {
    const index = Number(event.currentTarget.dataset.index);
    draft.rows.splice(index, 1);
    if (!draft.rows.length) draft.rows.push({ term: "", meaning: "" });
    persistDraft();
    renderCreator();
  }
  if (action === "parsePaste") {
    importRows(document.querySelector("#pasteArea").value);
  }
  if (action === "generate") {
    generateShareUrl();
  }
  if (action === "copyShare") {
    copyValue(document.querySelector("#shareUrl").value, "링크를 복사했습니다.");
  }
}

function importRows(text) {
  const parsed = parseWordText(text);
  if (parsed.length < 2) {
    showToast("단어와 뜻이 있는 행을 2개 이상 넣어주세요.");
    return;
  }
  draft.rows = parsed;
  persistDraft();
  renderCreator();
  showToast(`${parsed.length}개 단어를 불러왔습니다.`);
}

function generateShareUrl() {
  const rows = validRows();
  if (rows.length < 2) {
    showToast("시험을 만들려면 단어가 2개 이상 필요합니다.");
    return;
  }
  const quiz = {
    v: 1,
    title: draft.title.trim() || "단어시험",
    author: draft.author.trim() || "이름 없음",
    direction: draft.direction,
    mode: draft.mode,
    questionCount: safeQuestionCount(),
    choiceCount: 4,
    createdAt: new Date().toISOString(),
    rows,
  };
  const encoded = encodeQuiz(quiz);
  const base = location.href.split("#")[0];
  const url = `${base}#q=${encoded}`;
  const input = document.querySelector("#shareUrl");
  const preview = document.querySelector("#previewLink");
  input.value = url;
  document.querySelector("[data-action='copyShare']").disabled = false;
  preview.href = url;
  preview.classList.remove("hidden");
  showToast(url.length > 7000 ? "링크가 긴 편입니다. 단어 수를 줄이면 더 안정적입니다." : "공유 링크를 만들었습니다.");
}

function refreshCreatorMeta() {
  const notice = document.querySelector("#shareNotice");
  if (notice) notice.innerHTML = renderCreatorNotice();
}

function renderCreatorNotice() {
  const rows = validRows();
  if (rows.length < 2) {
    return `<div class="notice bad">단어와 뜻이 모두 있는 행이 2개 이상 필요합니다.</div>`;
  }
  if (draft.mode === "choice" && rows.length < 4) {
    return `<div class="notice">객관식 보기는 단어 수에 맞춰 자동으로 줄어듭니다.</div>`;
  }
  return `<div class="notice good">링크를 만들 준비가 됐습니다. 서버 저장 없이 링크 안에 시험이 담깁니다.</div>`;
}

function renderQuiz(quiz) {
  if (!quizState || quizState.quizId !== quiz.createdAt + quiz.title) {
    quizState = {
      quizId: quiz.createdAt + quiz.title,
      quiz,
      nickname: "",
      started: false,
      submitted: false,
      current: 0,
      questions: [],
      answers: [],
      startedAt: null,
    };
  }

  if (!quizState.started) {
    renderQuizIntro(quiz);
    return;
  }

  if (quizState.submitted) {
    renderResult();
    return;
  }

  renderQuestion();
}

function renderQuizIntro(quiz) {
  app.innerHTML = `
    <main class="shell">
      <div class="quiz-shell">
        <header class="topbar">
          <div class="brand">
            <div class="mark">V</div>
            <div>
              <h1>단어링크</h1>
              <span>${escapeHtml(quiz.author)} · ${formatDate(quiz.createdAt)}</span>
            </div>
          </div>
          <button class="button secondary small" data-action="home">새 시험 만들기</button>
        </header>

        <section class="quiz-panel">
          <div class="quiz-top">
            <div>
              <h2>${escapeHtml(quiz.title)}</h2>
              <p>${quiz.rows.length}개 단어 · ${quiz.questionCount}문항</p>
            </div>
          </div>
          <div class="quiz-body">
            <div class="field">
              <label for="nickname">이름</label>
              <input id="nickname" class="input" autocomplete="name" placeholder="이름 또는 번호" value="${escapeAttr(quizState.nickname)}" />
            </div>
            <div class="upload-row">
              <button class="button primary" data-action="startQuiz">시작</button>
            </div>
          </div>
        </section>
      </div>
    </main>
  `;

  document.querySelector("[data-action='home']").addEventListener("click", goHome);
  document.querySelector("[data-action='startQuiz']").addEventListener("click", startQuiz);
  document.querySelector("#nickname").addEventListener("keydown", (event) => {
    if (event.key === "Enter") startQuiz();
  });
}

function startQuiz() {
  const nickname = document.querySelector("#nickname").value.trim();
  if (!nickname) {
    showToast("이름을 입력해주세요.");
    return;
  }
  quizState.nickname = nickname;
  quizState.started = true;
  quizState.startedAt = Date.now();
  quizState.questions = buildQuestions(quizState.quiz);
  quizState.answers = Array(quizState.questions.length).fill("");
  quizState.current = 0;
  renderQuestion();
}

function renderQuestion() {
  const question = quizState.questions[quizState.current];
  const answer = quizState.answers[quizState.current] || "";
  const progress = Math.round(((quizState.current + 1) / quizState.questions.length) * 100);

  app.innerHTML = `
    <main class="shell">
      <div class="quiz-shell">
        <section class="quiz-panel">
          <div class="quiz-top">
            <div>
              <h2>${escapeHtml(quizState.quiz.title)}</h2>
              <p>${escapeHtml(quizState.nickname)}</p>
            </div>
            <button class="button secondary small" data-action="leaveQuiz">나가기</button>
          </div>
          <div class="quiz-body">
            <div class="progress"><span style="width:${progress}%"></span></div>
            <div class="question-meta">
              <span>${quizState.current + 1} / ${quizState.questions.length}</span>
              <span>${question.direction === "wordToMeaning" ? "뜻 고르기" : "단어 고르기"}</span>
            </div>
            <div class="prompt">${escapeHtml(question.prompt)}</div>
            ${quizState.quiz.mode === "choice" ? renderChoiceQuestion(question, answer) : renderTypeQuestion(answer)}
            <div class="quiz-controls">
              <button class="button secondary" data-action="prevQuestion" ${quizState.current === 0 ? "disabled" : ""}>이전</button>
              <div>
                ${
                  quizState.current === quizState.questions.length - 1
                    ? `<button class="button primary" data-action="submitQuiz">제출</button>`
                    : `<button class="button primary" data-action="nextQuestion">다음</button>`
                }
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  `;

  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", handleQuizAction);
  });

  const answerInput = document.querySelector("#answerInput");
  if (answerInput) {
    answerInput.addEventListener("input", (event) => {
      quizState.answers[quizState.current] = event.target.value;
    });
    answerInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") moveNextOrSubmit();
    });
    answerInput.focus();
  }
}

function renderChoiceQuestion(question, answer) {
  return `
    <div class="options">
      ${question.options
        .map(
          (option) => `
          <button class="option ${option === answer ? "selected" : ""}" data-action="chooseOption" data-value="${escapeAttr(option)}">
            ${escapeHtml(option)}
          </button>
        `,
        )
        .join("")}
    </div>
  `;
}

function renderTypeQuestion(answer) {
  return `
    <input id="answerInput" class="input answer-input" value="${escapeAttr(answer)}" placeholder="답 입력" />
  `;
}

function handleQuizAction(event) {
  const action = event.currentTarget.dataset.action;
  if (action === "chooseOption") {
    quizState.answers[quizState.current] = event.currentTarget.dataset.value;
    renderQuestion();
  }
  if (action === "prevQuestion") {
    quizState.current = Math.max(0, quizState.current - 1);
    renderQuestion();
  }
  if (action === "nextQuestion") moveNextOrSubmit();
  if (action === "submitQuiz") submitQuiz();
  if (action === "leaveQuiz") {
    quizState = null;
    goHome();
  }
}

function moveNextOrSubmit() {
  if (!quizState.answers[quizState.current]) {
    showToast("답을 선택하거나 입력해주세요.");
    return;
  }
  if (quizState.current >= quizState.questions.length - 1) {
    submitQuiz();
    return;
  }
  quizState.current += 1;
  renderQuestion();
}

function submitQuiz() {
  const blankIndex = quizState.answers.findIndex((answer) => !String(answer).trim());
  if (blankIndex !== -1) {
    quizState.current = blankIndex;
    renderQuestion();
    showToast("아직 답하지 않은 문제가 있습니다.");
    return;
  }
  quizState.submitted = true;
  renderResult();
}

function renderResult() {
  const result = gradeQuiz();
  app.innerHTML = `
    <main class="shell">
      <div class="quiz-shell">
        <section class="result-panel">
          <div class="score">
            <div class="score-badge">
              <strong>${result.score}</strong>
              <span>${result.total}문항</span>
            </div>
            <div>
              <h1 class="panel-title">${escapeHtml(quizState.nickname)} 결과</h1>
              <p class="panel-subtitle">${escapeHtml(quizState.quiz.title)} · ${result.percent}% · ${result.elapsed}</p>
              <div class="upload-row">
                <button class="button primary" data-action="copyResult">결과 복사</button>
                <button class="button secondary" data-action="retryQuiz">다시 풀기</button>
                <button class="button ghost" data-action="home">새 시험 만들기</button>
              </div>
            </div>
          </div>
          ${
            result.wrong.length
              ? `<div class="review-list">${result.wrong
                  .map(
                    (item) => `
                    <div class="review-item">
                      <strong>${escapeHtml(item.prompt)}</strong>
                      <span>정답: ${escapeHtml(item.correct)}</span>
                      <span>내 답: ${escapeHtml(item.given)}</span>
                    </div>
                  `,
                  )
                  .join("")}</div>`
              : `<div class="notice good" style="margin-top: 16px;">모든 문제를 맞혔습니다.</div>`
          }
        </section>
      </div>
    </main>
  `;

  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", (event) => {
      const action = event.currentTarget.dataset.action;
      if (action === "copyResult") copyResult(result);
      if (action === "retryQuiz") {
        const quiz = quizState.quiz;
        quizState = null;
        renderQuiz(quiz);
      }
      if (action === "home") goHome();
    });
  });
}

function buildQuestions(quiz) {
  const rows = shuffle(quiz.rows).slice(0, Math.min(quiz.questionCount, quiz.rows.length));
  return rows.map((row) => {
    const direction = quiz.direction === "mixed" ? (Math.random() > 0.5 ? "wordToMeaning" : "meaningToWord") : quiz.direction;
    const answerKey = direction === "wordToMeaning" ? "meaning" : "term";
    const promptKey = direction === "wordToMeaning" ? "term" : "meaning";
    const answer = row[answerKey];
    const distractors = shuffle(quiz.rows.filter((item) => item !== row).map((item) => item[answerKey]))
      .filter(Boolean)
      .slice(0, Math.max(0, 3));
    return {
      direction,
      prompt: row[promptKey],
      answer,
      options: shuffle([answer, ...distractors]),
    };
  });
}

function gradeQuiz() {
  const wrong = [];
  let score = 0;
  quizState.questions.forEach((question, index) => {
    const given = String(quizState.answers[index] || "").trim();
    const correct = String(question.answer || "").trim();
    if (normalizeAnswer(given) === normalizeAnswer(correct)) {
      score += 1;
    } else {
      wrong.push({ prompt: question.prompt, correct, given: given || "무응답" });
    }
  });
  const total = quizState.questions.length;
  const elapsedMs = Date.now() - quizState.startedAt;
  return {
    score,
    total,
    percent: Math.round((score / total) * 100),
    wrong,
    elapsed: formatElapsed(elapsedMs),
  };
}

function copyResult(result) {
  const lines = [
    `[단어링크 결과]`,
    `시험: ${quizState.quiz.title}`,
    `이름: ${quizState.nickname}`,
    `점수: ${result.score}/${result.total} (${result.percent}%)`,
    `시간: ${result.elapsed}`,
  ];
  if (result.wrong.length) {
    lines.push("", "오답:");
    result.wrong.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.prompt} / 정답: ${item.correct} / 내 답: ${item.given}`);
    });
  }
  copyValue(lines.join("\n"), "결과를 복사했습니다.");
}

function parseWordText(text) {
  const clean = text.replace(/^\uFEFF/, "").trim();
  if (!clean) return [];
  const rows = parseDelimited(clean);
  if (!rows.length) return [];

  let start = 0;
  let termIndex = 0;
  let meaningIndex = 1;
  const header = rows[0].map((cell) => cell.trim().toLowerCase());
  const termHeader = findHeader(header, ["word", "term", "english", "eng", "단어", "영어"]);
  const meaningHeader = findHeader(header, ["meaning", "definition", "korean", "kor", "뜻", "의미"]);
  if (termHeader !== -1 && meaningHeader !== -1) {
    termIndex = termHeader;
    meaningIndex = meaningHeader;
    start = 1;
  }

  return rows
    .slice(start)
    .map((row) => ({
      term: String(row[termIndex] || "").trim(),
      meaning: String(row[meaningIndex] || "").trim(),
    }))
    .filter((row) => row.term && row.meaning);
}

function parseDelimited(text) {
  const delimiter = detectDelimiter(text);
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (char === '"') {
      if (quoted && next === '"') {
        cell += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }
    if (char === delimiter && !quoted) {
      row.push(cell);
      cell = "";
      continue;
    }
    if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }
    cell += char;
  }
  row.push(cell);
  rows.push(row);
  return rows.filter((cells) => cells.some((value) => String(value).trim()));
}

function detectDelimiter(text) {
  const firstLines = text.split(/\r?\n/).slice(0, 5).join("\n");
  const candidates = ["\t", ",", ";"];
  return candidates
    .map((delimiter) => ({ delimiter, count: firstLines.split(delimiter).length }))
    .sort((a, b) => b.count - a.count)[0].delimiter;
}

function findHeader(header, names) {
  return header.findIndex((cell) => names.some((name) => cell.includes(name)));
}

function validRows() {
  return draft.rows
    .map((row) => ({ term: row.term.trim(), meaning: row.meaning.trim() }))
    .filter((row) => row.term && row.meaning);
}

function safeQuestionCount() {
  const rows = validRows().length || 1;
  const wanted = Number(draft.questionCount) || rows;
  return Math.max(1, Math.min(rows, wanted));
}

function encodeQuiz(quiz) {
  const json = JSON.stringify(quiz);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeQuiz(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function readQuizFromHash() {
  if (!location.hash.startsWith("#q=")) return null;
  try {
    const quiz = decodeQuiz(location.hash.slice(3));
    if (!quiz || !Array.isArray(quiz.rows) || quiz.rows.length < 2) return null;
    return quiz;
  } catch (error) {
    return null;
  }
}

async function copyValue(value, message) {
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
  } catch (error) {
    const input = document.createElement("textarea");
    input.value = value;
    input.style.position = "fixed";
    input.style.left = "-9999px";
    document.body.appendChild(input);
    input.focus();
    input.select();
    document.execCommand("copy");
    input.remove();
  }
  showToast(message);
}

function goHome() {
  quizState = null;
  history.pushState("", document.title, location.href.split("#")[0]);
  renderCreator();
}

function loadDraft() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (error) {
    return null;
  }
}

function persistDraft() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
}

function showToast(message) {
  clearTimeout(toastTimer);
  document.querySelector(".toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  toastTimer = setTimeout(() => toast.remove(), 2400);
}

function normalizeAnswer(value) {
  return String(value).trim().replace(/\s+/g, " ").toLowerCase();
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function selected(current, value) {
  return current === value ? "selected" : "";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

function formatDate(value) {
  try {
    return new Intl.DateTimeFormat("ko-KR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(value));
  } catch (error) {
    return "";
  }
}

function formatElapsed(ms) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes ? `${minutes}분 ${seconds}초` : `${seconds}초`;
}
