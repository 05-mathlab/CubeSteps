const questionAppData = window.questionAppData;

if (!questionAppData || !Array.isArray(questionAppData.questions)) {
    throw new Error("question.js の問題データを読み込めませんでした。");
}

const {
    initialQuestionNumber,
    questions
} = questionAppData;

/* ---------- 画面要素 ---------- */

//const canvasArea = document.getElementById("cubeCanvas");
const questionChooser = document.getElementById("questionChooser");
const questionSelector = document.getElementById("questionSelector");
const questionTitle = document.getElementById("questionTitle");
const questionText = document.getElementById("questionText");
const predictionArea = document.getElementById("predictionArea");
const midpointDefinitionsArea = document.getElementById("midpointDefinitions");
const proofLinesArea = document.getElementById("proofLines");
const inputGuide = document.getElementById("inputGuide");
const proofLines = document.getElementById("proofLines");

const readyQuestions = questions
    .filter(question => question.status === "ready")
    .sort((first, second) => {
        return first.number - second.number;
    });

let currentQuestion = null;
let selectedInput = null;
let selectedAnswerField = null;

const DEFAULT_INPUT_GUIDE =
    "中点は図で設定すると、証明欄に自動で反映されます。";

const ACTIVE_INPUT_GUIDE =
    "青い枠の欄に入力します。図の点名・記号ボタンやキーボードが使えます。";

function showInputGuide(message, isWarning = false) {
    inputGuide.textContent = message;
    inputGuide.classList.toggle("is-warning", isWarning);
}

function clearInputSelection() {
    getRenderedAnswerFields().forEach(field => {
        field.classList.remove("input-selected");
    });

    selectedInput = null;
    selectedAnswerField = null;
}

function resetInputSupport() {
    clearInputSelection();
    showInputGuide(DEFAULT_INPUT_GUIDE);
}

function insertPointName(name) {
    if (!selectedInput || !selectedInput.isConnected) {
        clearInputSelection();
        showInputGuide(
            "先に、文字を入力する解答欄を選んでください。",
            true
        );
        return;
    }

    const input = selectedInput;

    input.value += name;
    input.dispatchEvent(
        new Event("input", { bubbles: true })
    );
    input.focus();

    showInputGuide(ACTIVE_INPUT_GUIDE);
}

// 対応ブラウザでは CSS が入力値・選択肢・文字サイズの変化を追跡する。
const useNativeFieldSizing = CSS.supports("field-sizing", "content");
const widthContext = document.createElement("canvas").getContext("2d");

function adjustInputWidth(input) {
    if (useNativeFieldSizing || !proofLinesArea.contains(input)) return;
    const style = getComputedStyle(input);
    widthContext.font = style.font;
    const isSelect = input.tagName === "SELECT";
    const text = isSelect ? input.selectedOptions[0]?.textContent : input.value;
    const textWidth = widthContext.measureText(text || "").width;
    const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    const border = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
    const extra = isSelect ? 26 : 4;
    input.style.width = Math.ceil(textWidth + padding + border + extra) + "px";
}

function resizeProofFields() {
    proofLinesArea.querySelectorAll("[data-answer-id]").forEach(adjustInputWidth);
}

if (!useNativeFieldSizing) {
    window.addEventListener("resize", resizeProofFields);
}

function createAnswerControl(field) {
    let control;

    if (field.type === "select") {
        control = document.createElement("select");
        control.className = "answer-select";

        const placeholderOption = document.createElement("option");
        placeholderOption.value = "";
        placeholderOption.textContent =
            field.placeholder || "選択する";
        control.appendChild(placeholderOption);

        (field.options || []).forEach(optionText => {
            const option = document.createElement("option");
            option.value = optionText;
            option.textContent = optionText;
            control.appendChild(option);
        });
    } else if (field.type === "input") {
        control = document.createElement("input");
        control.type = "text";

        control.className = "answer-input";

        control.placeholder = field.placeholder || "";
        control.autocomplete = "off";
    } else {
        throw new Error(`未対応の入力形式です: ${field.type}`);
    }

    control.id = field.id;
    control.dataset.answerId = field.id;
    control.setAttribute(
        "aria-label",
        field.ariaLabel || `解答欄 ${field.id}`
    );

    return control;
}

function createAnswerReference(part) {
    const reference = document.createElement("span");

    reference.className = "answer-reference";
    reference.dataset.sourceAnswerId =
        part.sourceAnswerId;
    reference.dataset.placeholder =
        part.placeholder || "　　　　";
    reference.textContent =
        reference.dataset.placeholder;

    reference.setAttribute(
        "aria-label",
        `解答参照欄（参照元: ${part.sourceAnswerId}）`
    );

    return reference;
}

function createMidpointReference(name) {
    const reference = document.createElement("span");
    reference.className = "answer-reference midpoint-reference";
    reference.dataset.midpointName = name;
    updateMidpointReference(reference);
    return reference;
}

function updateMidpointReference(reference) {
    const state = midpointStatesByName.get(reference.dataset.midpointName);
    const isVisible = isMidpointDisplayed(reference.dataset.midpointName);
    reference.textContent = isVisible ? state.name : "　";
    reference.classList.toggle("is-pending", !isVisible);
    reference.setAttribute("aria-label", isVisible
        ? `点${state.name}`
        : "中点を設定すると点名が表示されます。");
    reference.title = isVisible ? "" : "中点を設定すると点名が表示されます。";
}

// 日本語の続く箇所だけを区切り、点名・式・記号には字間を加えない。
function appendSpacedText(parent, text) {
    const parts = text.split(/([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]{2,})/u);
    parts.forEach((part, i) => {
        if (!part) return;
        if (i % 2 === 0) {
            parent.append(part);
            return;
        }
        const span = document.createElement("span");
        span.className = "japanese-text";
        span.textContent = part;
        parent.appendChild(span);
    });
}

function appendProofText(element, text) {
    // P_③などの補助点名はひとまとまりとして扱い、中点Pと混同しない。
    const pattern = /[A-Z](?:_[①-⑳])?/g;
    const initialPoints = getInitialPointNames(currentQuestion);
    let lastIndex = 0;

    for (const match of text.matchAll(pattern)) {
        const name = match[0];
        if (!midpointStatesByName.has(name) || initialPoints.includes(name)) continue;

        appendSpacedText(element, text.slice(lastIndex, match.index));
        element.appendChild(createMidpointReference(name));
        lastIndex = match.index + name.length;
    }
    appendSpacedText(element, text.slice(lastIndex));
}

function updateMidpointReferences() {
    proofLinesArea.querySelectorAll("[data-midpoint-name]").forEach(updateMidpointReference);
    proofLinesArea.querySelectorAll(
        ".clickable-proof-point, .clickable-proof-edge, .clickable-proof-face"
    ).forEach(element => {
        const isPending = Boolean(element.querySelector(".midpoint-reference.is-pending"));
        element.classList.toggle("has-pending-midpoint", isPending);
        element.setAttribute("aria-disabled", String(isPending));
        if (isPending && element.classList.contains("selected")) {
            element.classList.remove("selected");
            clearHighlight();
        }
    });
}

function canSelectProofGeometry(element) {
    if (!element.querySelector(".midpoint-reference.is-pending")) return true;
    showInputGuide("中点を設定すると、この部分の点名が自動で表示されます。", true);
    return false;
}

function appendProofPart(lineElement, part) {
    if (part.type === "text") {
        appendProofText(lineElement, part.text);
        return;
    }

    if (part.type === "point") {
        const pointElement = document.createElement("span");
        appendProofText(pointElement, part.name);
        pointElement.classList.add("clickable-proof-point");

        
        pointElement.addEventListener("click", () => {
        if (!canSelectProofGeometry(pointElement)) return;
        const isSelected = pointElement.classList.contains("selected");
        document.querySelectorAll(
            ".clickable-proof-point, .clickable-proof-edge, .clickable-proof-face"
        )
            .forEach(element => element.classList.remove("selected"));

        if (isSelected) {
            clearHighlight();
            return;
        }

        pointElement.classList.add("selected");
        highlightVertex(part.name);
        });

        lineElement.appendChild(pointElement);
        return;
    }

    if (part.type === "edge") {
        const edgeElement = document.createElement("span");
        if (part.startAnswerId) {
            edgeElement.appendChild(createAnswerReference({
                sourceAnswerId: part.startAnswerId,
                placeholder: "＿"
            }));
            appendProofText(edgeElement, part.endName);
        } else {
            appendProofText(edgeElement, part.startName + part.endName);
        }
        edgeElement.classList.add("clickable-proof-edge");

        edgeElement.addEventListener("click", () => {
            if (!canSelectProofGeometry(edgeElement)) return;
            const startName = part.startAnswerId
                ? normalizeAnswer(document.getElementById(part.startAnswerId)?.value || "")
                : part.startName;
            if (part.startAnswerId && !getPointPosition(startName)) {
                showInputGuide("参照元の解答欄に、図に表示されている点名を入力してください。", true);
                return;
            }
            const isSelected = edgeElement.classList.contains("selected");

            document.querySelectorAll(
                ".clickable-proof-point, .clickable-proof-edge, .clickable-proof-face"
            ).forEach(element => {
                element.classList.remove("selected");
            });

            if (isSelected) {
                clearHighlight();
                return;
            }

            edgeElement.classList.add("selected");
            highlightEdge(startName, part.endName);
        });

        lineElement.appendChild(edgeElement);
        return;
    }

    if (part.type === "polygonName") {
        const name = document.createElement("span");
        name.className = "proof-polygon-name";
        appendProofText(name, part.pointNames.join(""));
        lineElement.appendChild(name);
        return;
    }

    if (part.type === "face") {
        const faceElement = document.createElement("span");
        const faceName = part.pointNames.join("");
        const displayName = part.pointNames.length === 3
            ? "△" + faceName
            : faceName;

        appendProofText(faceElement, displayName);        
        faceElement.classList.add("clickable-proof-face");
        faceElement.addEventListener("click", () => {
            if (!canSelectProofGeometry(faceElement)) return;
            const isSelected = faceElement.classList.contains("selected");

            document.querySelectorAll(
                ".clickable-proof-point, .clickable-proof-edge, .clickable-proof-face"
            ).forEach(element => {
                element.classList.remove("selected");
            });

            if (isSelected) {
                clearHighlight();
                return;
            }

            faceElement.classList.add("selected");
            highlightFace(part.pointNames);
        });

        lineElement.appendChild(faceElement);
        return;
    }

    if (part.type === "input" || part.type === "select") {
        const control = createAnswerControl(part);
        if (!part.prefix) {
            lineElement.appendChild(control);
            return;
        }

        // 固定部分もラベルに含め、点名の表示・選択には本文と同じ処理を使う。
        const label = document.createElement("label");
        label.className = "prefixed-answer";
        const prefix = document.createElement("span");
        prefix.className = "answer-prefix";
        prefix.id = `${part.id}-prefix`;
        appendProofPart(prefix, part.prefix);
        control.setAttribute("aria-describedby", prefix.id);
        label.append(prefix, control);
        lineElement.appendChild(label);
        return;
    }

    if (part.type === "answerReference") {
        lineElement.appendChild(
            createAnswerReference(part)
        );
        return;
    }

    throw new Error(`未対応の証明要素です: ${part.type}`);
}

function updateAnswerReferences(event) {
    if (!event.target.matches("[data-answer-id]")) {
        return;
    }

    const answerId =
        event.target.dataset.answerId;
    const value = event.target.value;

    proofLinesArea
        .querySelectorAll("[data-source-answer-id]")
        .forEach(reference => {
            if (
                reference.dataset.sourceAnswerId ===
                answerId
            ) {
                reference.replaceChildren();
                appendSpacedText(reference, value || reference.dataset.placeholder);
                const edge = reference.closest(".clickable-proof-edge");
                if (edge?.classList.contains("selected")) {
                    edge.classList.remove("selected");
                    clearHighlight();
                }
            }
        });
}

function renderMidpointDefinitions() {
    midpointDefinitionsArea.replaceChildren();

    // 問題の条件として与えられた中点は、表示や消去の操作に依存させない。
    const definitions = new Map();
    (currentQuestion.cuttingPoints || []).forEach(pointName => {
        const midpointState = midpointStatesByName.get(pointName);
        if (midpointState) {
            definitions.set(pointName, {
                segmentName: midpointState.segmentName,
                pointName
            });
        }
    });

    [addedMidpointDefinitions, sectionMidpointDefinitions].forEach(source => {
        source.forEach((definition, name) => {
            if (!definitions.has(name)) definitions.set(name, definition);
        });
    });

    definitions.forEach(({ segmentName, pointName }) => {
        const lineElement = document.createElement("div");
        lineElement.className = "proof-line";

        appendProofText(lineElement, `線分${segmentName}の中点を`);
        appendProofPart(lineElement, proofPoint(pointName));
        lineElement.appendChild(
            document.createTextNode("とする。")
        );

        midpointDefinitionsArea.appendChild(lineElement);
    });
    updateMidpointReferences();
    refreshMidpointDisplayStatus();
}

function renderQuestionText(text) {
    questionText.replaceChildren();

    const parts = text.split(/([A-Z])/g);

    parts.forEach(part => {
        const isPoint =
            vertexPositions.has(part) ||
            midpointStatesByName.has(part) ||
            questionPointStates.has(part);

        if (/^[A-Z]$/.test(part) && isPoint) {
            appendProofPart(questionText, proofPoint(part));
        } else {
            appendSpacedText(questionText, part);
        }
    });
}

function renderQuestion(questionNumber) {
    saveCurrentQuestionProgress();
    const question = readyQuestions.find(
        item => item.number === questionNumber
    );

    if (!question) {
        throw new Error(
            `表示できない問題番号です: ${questionNumber}`
        );
    }

    if (typeof setMemoQuestion === "function") setMemoQuestion(question.number);
    currentQuestion = question;
    window.currentQuestion = question;
    resetInputSupport();

    resetMidpointsForQuestion(question);
    renderMidpointDefinitions();
    
    questionTitle.textContent = question.title;
    renderQuestionText(question.text);
    questionSelector.value = String(question.number);

    predictionArea.replaceChildren();
    proofLinesArea.replaceChildren();

    const predictionLine = document.createElement("div");
    predictionLine.className = "prediction-line";

    const predictionLabel = document.createElement("label");
    predictionLabel.htmlFor = question.prediction.id;
    predictionLabel.textContent =
        `${question.prediction.label}：`;

    predictionLine.append(
        predictionLabel,
        createAnswerControl(question.prediction)
    );
    predictionArea.appendChild(predictionLine);

    question.proofLines.forEach(proofLine => {
        const lineElement = document.createElement("div");
        lineElement.className = "proof-line";

        proofLine.parts.forEach(part => {
            appendProofPart(lineElement, part);
        });

        proofLinesArea.appendChild(lineElement);
    });
    updateMidpointReferences();
    restoreCurrentQuestionProgress();
    if (!useNativeFieldSizing) resizeProofFields();

    resultMessage.textContent = "";
    resultMessage.className = "";

    updateCheckButtonState();
}

function initializeQuestionSelector() {
    questionSelector.replaceChildren();

    readyQuestions.forEach(question => {
        const option = document.createElement("option");
        option.value = String(question.number);
        option.textContent = question.title;
        questionSelector.appendChild(option);
    });

    questionChooser.hidden = readyQuestions.length <= 1;
    questionSelector.disabled = readyQuestions.length <= 1;

    if (readyQuestions.length === 0) {
        questionTitle.textContent = "表示できる問題がありません";
        questionText.textContent = "";
        checkButton.disabled = true;
        middlePointButton.disabled = true;
        return;
    }

    // 学習記録から指定された問題番号を取得
    const selectedQuestionNumber =
        sessionStorage.getItem("selectedQuestionNumber");

    // 一度使用した指定番号は削除
    sessionStorage.removeItem("selectedQuestionNumber");

    // 表示する問題を決定
    const initialQuestion = readyQuestions.find(
        question => question.number === Number(selectedQuestionNumber)
    ) || readyQuestions.find(
        question => question.number === initialQuestionNumber
    ) || readyQuestions[0];

    renderQuestion(initialQuestion.number);
}

function getRenderedAnswerFields() {
    return [
        ...predictionArea.querySelectorAll("[data-answer-id]"),
        ...proofLinesArea.querySelectorAll("[data-answer-id]")
    ];
}

function autofillRequiredMidpoints() {
    const names = getRequiredMidpointNames();
    if (names.size === 0) return;

    setMiddleMode(false);
    auxiliaryMode = false;
    selectedAuxiliaryPoints = [];
    auxiliaryLineButton.setAttribute("aria-pressed", "false");

    names.forEach(name => {
        if (addedMidpointDefinitions.has(name) && isMidpointDisplayed(name)) return;
        const midpointState = midpointStatesByName.get(name);
        const [firstName, secondName] = midpointState.segmentName;
        createMiddlePoint({ name: firstName }, { name: secondName });
    });
}

// 確認用: 表示中の問題の正答と、証明に必要な補助中点を設定する
function autofillCorrectAnswers() {
    if (!currentQuestion || checkButton.disabled) return;

    const updates = getRenderedAnswerFields().map(field => {
        const acceptedAnswers = currentQuestion.answers[field.dataset.answerId];
        let value = acceptedAnswers[0];

        if (field.tagName === "SELECT") {
            const option = [...field.options].find(option => {
                return acceptedAnswers.some(answer => {
                    return normalizeAnswer(option.value) === normalizeAnswer(answer);
                });
            });
            value = option ? option.value : undefined;
        }

        return { field, value };
    });

    if (updates.some(update => update.value === undefined)) {
        showInputGuide("この問題の正答を自動入力できません。", true);
        return;
    }

    autofillRequiredMidpoints();

    updates.forEach(({ field, value }) => {
        field.value = value;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
    });

    showInputGuide("正答と必要な中点を設定しました。「正誤判定」で確認してください。");
}

function rememberSelectedInput(event) {
    const field = event.target;

    if (!field.matches(
        "input[data-answer-id], select[data-answer-id]"
    )) {
        return;
    }

    clearInputSelection();
    field.classList.add("input-selected");

    selectedAnswerField = field;

    if (field.tagName === "INPUT") {
        selectedInput = field;
        showInputGuide(ACTIVE_INPUT_GUIDE);
    } else {
        selectedInput = null;
        showInputGuide(
            "この欄は、選択肢から答えを選んでください。"
        );
    }
}

function deleteLastCharacter() {
    if (!selectedInput || !selectedInput.isConnected) {
        clearInputSelection();
        showInputGuide(
            "先に、文字を入力する解答欄を選んでください。",
            true
        );
        return;
    }

    const input = selectedInput;

    input.value = [...input.value].slice(0, -1).join("");
    input.dispatchEvent(
        new Event("input", { bubbles: true })
    );
    input.focus();

    showInputGuide(ACTIVE_INPUT_GUIDE);
}

document
    .getElementById("undoInputButton")
    .addEventListener("click", deleteLastCharacter);

questionSelector.addEventListener("change", () => {
    renderQuestion(Number(questionSelector.value));
});


function resetAnswers() {
    if (!selectedAnswerField || !selectedAnswerField.isConnected) {
        showInputGuide(
            "先に、消去したい解答欄を選んでください。",
            true
        );
        return;
    }

    const field = selectedAnswerField;

    if (field.tagName === "SELECT") {
        field.selectedIndex = 0;
    } else {
        field.value = "";
    }

    field.dispatchEvent(
        new Event("input", { bubbles: true })
    );

    field.dispatchEvent(
        new Event("change", { bubbles: true })
    );

    field.classList.remove(
        "answer-correct",
        "answer-incorrect"
    );

    resetInputSupport();

    resultMessage.textContent = "";
    resultMessage.className = "";

    updateCheckButtonState();
}

document
    .getElementById("resetAnswersButton")
    .addEventListener("click", resetAnswers);

predictionArea.addEventListener("focusin", rememberSelectedInput);
proofLinesArea.addEventListener("focusin", rememberSelectedInput);

[predictionArea, proofLinesArea].forEach(area => {
    area.addEventListener("input", clearFieldFeedback);
    area.addEventListener("change", clearFieldFeedback);

    area.addEventListener(
        "input",
        updateAnswerReferences
    );
    area.addEventListener(
        "change",
        updateAnswerReferences
    );

});

if (!useNativeFieldSizing) {
    const resizeField = event => {
        if (event.target.matches("[data-answer-id]")) adjustInputWidth(event.target);
    };
    proofLinesArea.addEventListener("input", resizeField);
    proofLinesArea.addEventListener("change", resizeField);
}

checkButton.addEventListener("click", checkCurrentAnswers);

// Ctrl+Shift+F: 正答と必要な中点を設定する。正誤判定は自動実行しない。
document.addEventListener("keydown", event => {
    if (
        event.defaultPrevented ||
        event.isComposing ||
        !event.ctrlKey ||
        !event.shiftKey ||
        event.altKey ||
        event.metaKey ||
        event.code !== "KeyF"
    ) return;

    event.preventDefault();
    if (event.repeat) return;

    autofillCorrectAnswers();
});

const inputGuideContainer = document.querySelector(".input-guide-container");
const closeInputGuideButton = document.getElementById("closeInputGuideButton");
const openInputGuideButton = document.getElementById("openInputGuideButton");

// ガイドを閉じる
closeInputGuideButton.addEventListener("click", () => {
    inputGuideContainer.hidden = true;
    openInputGuideButton.hidden = false;
});

// ガイドを再表示する
openInputGuideButton.addEventListener("click", () => {
    inputGuideContainer.hidden = false;
    openInputGuideButton.hidden = true;
});

const proofLoadingOverlay = document.getElementById("proofLoadingOverlay");
const progressLoadingMessage = document.getElementById("progressLoadingMessage");
const retryProgressButton = document.getElementById("retryProgressButton");
const progressSpinner = proofLoadingOverlay.querySelector(".loading-spinner");

async function loadQuestionProgress() {
    retryProgressButton.hidden = true;
    retryProgressButton.disabled = true;
    progressSpinner.hidden = false;
    progressLoadingMessage.textContent = "証明を読み込んでいます";

    try {
        await initializeProgress();
    } catch (error) {
        console.error("進捗の読み込みに失敗しました。", error);
        progressSpinner.hidden = true;
        progressLoadingMessage.textContent = "学習記録を読み込めませんでした。通信環境を確認して、もう一度お試しください。";
        retryProgressButton.hidden = false;
        retryProgressButton.disabled = false;
        return;
    }

    initializeQuestionSelector();
    proofLoadingOverlay.hidden = true;
    document.querySelectorAll("[data-progress-content]").forEach(panel => {
        panel.hidden = false;
    });
}

retryProgressButton.addEventListener("click", loadQuestionProgress);
loadQuestionProgress();


