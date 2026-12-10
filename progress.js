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
const savesInFlight = new Map();

// 設定した線分だけを問題別に記録する。切断面の表示で一時的に現れた点は含めない。
const midpointDrafts = new Map();

function midpointStorageKey(number) {
    return `CubeSteps:midpoints:${JSON.stringify([progressParticipantId, number])}`;
}

function readStoredMidpoints(storageName, key) {
    try {
        return JSON.parse(window[storageName].getItem(key));
    } catch {
        return null;
    }
}

function storeMidpointEdges(number, edges, pending = true) {
    const key = midpointStorageKey(number);
    if (progressParticipantId) {
        try {
            localStorage.setItem(key, JSON.stringify({ edges, pending }));
            sessionStorage.removeItem(key);
            midpointDrafts.delete(number);
            return;
        } catch {
            // ブラウザに保存できない場合はタブ内の控えを使う。
        }
    }
    try {
        sessionStorage.setItem(key, JSON.stringify(edges));
        midpointDrafts.delete(number);
    } catch {
        midpointDrafts.set(number, edges);
    }
}

function rememberMidpointChanges() {
    storeMidpointEdges(currentQuestion.number, [...addedMidpointLines.keys()]);
    if (progressParticipantId) scheduleProgressSave();
}

function readMidpointEdges(number, savedEdges) {
    if (midpointDrafts.has(number)) return midpointDrafts.get(number);
    const key = midpointStorageKey(number);
    const sessionEdges = readStoredMidpoints("sessionStorage", key);
    if (Array.isArray(sessionEdges)) {
        // 旧版のタブ内データを参加者IDごとの保存に引き継ぐ。
        if (progressParticipantId) storeMidpointEdges(number, sessionEdges);
        return sessionEdges;
    }
    if (!progressParticipantId) return [];

    const cached = readStoredMidpoints("localStorage", key);
    if (Array.isArray(cached?.edges)) {
        if (!Array.isArray(savedEdges)) return cached.edges;
        const matchesServer = JSON.stringify(cached.edges) === JSON.stringify(savedEdges);
        if (cached.pending && !matchesServer) return cached.edges;
        if (cached.pending || !matchesServer) {
            storeMidpointEdges(number, savedEdges, false);
        }
        return savedEdges;
    }
    if (Array.isArray(savedEdges)) {
        storeMidpointEdges(number, savedEdges, false);
        return savedEdges;
    }
    return [];
}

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
 * 現在の問題の解答欄と中点を保存する
 */
function saveCurrentQuestionProgress(isCleared = false) {
    if (!lastFieldValues) return;
    clearTimeout(progressSaveTimer);

    const questionNumber = currentQuestion.number;
    const saved = progressByQuestion.get(questionNumber);
    const answers = { ...saved?.state?.answers };
    const midpointEdges = [...addedMidpointLines.keys()];
    let hasEdits = JSON.stringify(midpointEdges) !== JSON.stringify(saved?.state?.midpointEdges ?? []);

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
        const state = { ...saved?.state, answers, midpointEdges };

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

    return sendPendingProgress(questionNumber);
}

// 同じ問題の送信順を保ち、通信中に編集された場合は最新の状態を続けて送る。
function sendPendingProgress(questionNumber) {
    if (savesInFlight.has(questionNumber)) return savesInFlight.get(questionNumber);
    if (!pendingSaves.has(questionNumber)) return;

    const sending = flushPendingProgress(questionNumber).finally(() => {
        savesInFlight.delete(questionNumber);
    });
    savesInFlight.set(questionNumber, sending);
    return sending;
}

async function flushPendingProgress(questionNumber) {
    try {
        while (pendingSaves.has(questionNumber)) {
            const update = pendingSaves.get(questionNumber);

            updateProgressSaveStatus("保存中...");

            await fetch(GAS_URL, {
                method: "POST",
                mode: "no-cors",
                keepalive: true,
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
    }
}

window.addEventListener("online", () => {
    for (const number of pendingSaves.keys()) sendPendingProgress(number);
});

// 学習記録などへ移動するとき、待機中の自動保存を送信する。
window.addEventListener("pagehide", () => saveCurrentQuestionProgress());

/**
 * 解答欄と中点を復元する。ゲストは同じタブ内の中点のみ復元する。
 */
function restoreCurrentQuestionProgress() {
    if (!currentQuestion) return;
    lastFieldValues = null;
    const number = currentQuestion.number;
    const state = progressByQuestion.get(number)?.state;
    restoreMidpointEdges(readMidpointEdges(number, state?.midpointEdges));
    if (!progressParticipantId) return;

    const answers = state?.answers || {};
    const restoredValues = {};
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
manualSaveButton?.addEventListener("click", () => {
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
