// GASのウェブアプリURL
const GAS_URL = "https://script.google.com/macros/s/AKfycbwTj0X-AsHw2ycIa6CDXY39Lxt8Pn9-xzlH4pBCl0i_kECF8dN8a1tiOTJDBIlphzFe/exec";

// 参加者ID
const progressParticipantId = window.participantId || "";

// 問題ごとの保存データ
let progressByQuestion = new Map();

// 表示・復元が終わった時点の欄の値。復元中のイベントは編集に数えない。
let lastFieldValues = null;
let progressSaveTimer = null;
const pendingSaves = new Map();
const savesInFlight = new Set();

// 保存状態の表示
const progressSaveStatus = document.getElementById("progressSaveStatus");
const manualSaveButton = document.getElementById("manualSaveButton");

function updateProgressSaveStatus(message) {
    progressSaveStatus.textContent = message;
}

/**
 * GASから参加者の進捗を取得する
 */
async function initializeProgress() {
    if (!progressParticipantId) return;

    const url =
        `${GAS_URL}?action=getProgress&participantId=` +
        encodeURIComponent(progressParticipantId);

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || data.result !== "success" || !Array.isArray(data.progress)) {
        throw new Error("進捗データを取得できませんでした。");
    }

    progressByQuestion = new Map(
        data.progress.map(item => [Number(item.questionNumber), item])
    );
}

/**
 * 現在の問題の解答欄を保存する
 */
function saveCurrentQuestionProgress(isCleared = false) {
    if (!lastFieldValues) return;
    clearTimeout(progressSaveTimer);

    const questionNumber = currentQuestion.number;
    const saved = progressByQuestion.get(questionNumber);
    const answers = { ...saved?.state?.answers };
    let hasEdits = false;

    getRenderedAnswerFields().forEach(field => {
        const id = field.dataset.answerId;

        if (field.value !== lastFieldValues[id]) {
            hasEdits = true;
            lastFieldValues[id] = field.value;
            answers[id] = field.value;
        } else if (!Object.hasOwn(answers, id)) {
            answers[id] = field.value;
        }
    });

    if (hasEdits || isCleared) {
        const state = { ...saved?.state, answers };

        progressByQuestion.set(questionNumber, {
            ...saved,
            questionNumber,
            state
        });

        pendingSaves.set(questionNumber, {
            state,
            isCleared: isCleared ||
                pendingSaves.get(questionNumber)?.isCleared === true
        });
    }

    sendPendingProgress(questionNumber);
}

/**
 * 現在の問題の解答欄を保存する
 */
// 同じ問題の送信順を保ち、通信中に編集された場合は最新の状態を続けて送る。
async function sendPendingProgress(questionNumber) {
    if (!pendingSaves.has(questionNumber) || savesInFlight.has(questionNumber)) return;
    savesInFlight.add(questionNumber);

    try {
        while (pendingSaves.has(questionNumber)) {
            const update = pendingSaves.get(questionNumber);

            updateProgressSaveStatus("保存中...");

            await fetch(GAS_URL, {
                method: "POST",
                mode: "no-cors",
                headers: { "Content-Type": "text/plain" },
                body: JSON.stringify({
                    action: "saveProgress",
                    participantId: progressParticipantId,
                    questionNumber,
                    ...update
                })
            });

            if (pendingSaves.get(questionNumber) === update) {
                pendingSaves.delete(questionNumber);
            }

            updateProgressSaveStatus("送信完了");
        }
    } catch (error) {
        console.error("進捗の保存に失敗しました。", error);
        updateProgressSaveStatus("保存できませんでした");
    } finally {
        savesInFlight.delete(questionNumber);
    }
}

window.addEventListener("online", () => {
    for (const number of pendingSaves.keys()) sendPendingProgress(number);
});

/**
 * 保存済みの解答欄を復元する
 */
function restoreCurrentQuestionProgress() {
    if (!progressParticipantId || !currentQuestion) return;

    const answers = progressByQuestion.get(currentQuestion.number)?.state?.answers || {};
    const restoredValues = {};
    lastFieldValues = null;
    getRenderedAnswerFields().forEach(field => {
        const answerId = field.dataset.answerId;

        if (Object.hasOwn(answers, answerId)) {
            field.value = answers[answerId];

            field.dispatchEvent(
                new Event("input", { bubbles: true })
            );

            field.dispatchEvent(
                new Event("change", { bubbles: true })
            );
        }
        restoredValues[answerId] = field.value;
    });
    lastFieldValues = restoredValues;
}


/**
 * 入力後、少し待ってから保存する
 */
function scheduleProgressSave() {
    if (!lastFieldValues) return;

    const questionNumber = currentQuestion.number;
    clearTimeout(progressSaveTimer);

    updateProgressSaveStatus("保存待機中");

    progressSaveTimer = setTimeout(() => {
        if (currentQuestion.number === questionNumber) {
            saveCurrentQuestionProgress();
        }
    }, 3000);
}


// 解答欄の入力・選択を監視する
document.addEventListener("input", event => {
    if (event.target.matches("[data-answer-id]")) {
        scheduleProgressSave();
    }
});

document.addEventListener("change", event => {
    if (event.target.matches("[data-answer-id]")) {
        scheduleProgressSave();
    }
});

// 手動保存ボタン
manualSaveButton.addEventListener("click", () => {
    if (!progressParticipantId) {
        updateProgressSaveStatus("参加者IDがありません");
        return;
    }

    if (!lastFieldValues || !currentQuestion) {
        updateProgressSaveStatus("まだ保存できません");
        return;
    }

    clearTimeout(progressSaveTimer);
    saveCurrentQuestionProgress();

    const questionNumber = currentQuestion.number;

    if (
        !pendingSaves.has(questionNumber) &&
        !savesInFlight.has(questionNumber)
    ) {
        updateProgressSaveStatus("保存する内容はありません");
    }
});
