// GASのウェブアプリURL
const GAS_URL = "https://script.google.com/macros/s/AKfycbwTj0X-AsHw2ycIa6CDXY39Lxt8Pn9-xzlH4pBCl0i_kECF8dN8a1tiOTJDBIlphzFe/exec";

// 参加者ID
const progressParticipantId = window.participantId || "";

// 問題ごとの保存データ
const progressByQuestion = new Map();

// 保存処理のタイマー
let progressSaveTimer = null;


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

    if (data.result !== "success") {
        throw new Error("進捗データを取得できませんでした。");
    }

    data.progress.forEach(item => {
        progressByQuestion.set(
            Number(item.questionNumber),
            item
        );
    });
}


/**
 * 現在の問題の解答欄を保存する
 */
function saveCurrentQuestionProgress(isCleared = false) {
    console.log("進捗保存処理を実行", {
        participantId: progressParticipantId,
        questionNumber: currentQuestion?.number,
        isCleared: isCleared
    });
    if (!progressParticipantId || !currentQuestion) return;

    const answers = {};

    getRenderedAnswerFields().forEach(field => {
        answers[field.dataset.answerId] = field.value;
    });

    const state = { answers };

    // ブラウザ内の保存データも更新
    progressByQuestion.set(currentQuestion.number, {
        questionNumber: currentQuestion.number,
        state
    });

    // GASへ送信
    fetch(GAS_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
            "Content-Type": "text/plain"
        },
        body: JSON.stringify({
            action: "saveProgress",
            participantId: progressParticipantId,
            questionNumber: currentQuestion.number,
            state,
            isCleared: isCleared
        })
    }).catch(error => {
        console.error("進捗の保存に失敗しました。", error);
    });
}


/**
 * 保存済みの解答欄を復元する
 */
function restoreCurrentQuestionProgress() {
    if (!progressParticipantId || !currentQuestion) return;

    const saved = progressByQuestion.get(currentQuestion.number);

    if (!saved || !saved.state || !saved.state.answers) return;

    getRenderedAnswerFields().forEach(field => {
        const answerId = field.dataset.answerId;

        if (Object.hasOwn(saved.state.answers, answerId)) {
            field.value = saved.state.answers[answerId];

            field.dispatchEvent(
                new Event("input", { bubbles: true })
            );

            field.dispatchEvent(
                new Event("change", { bubbles: true })
            );
        }
    });
}


/**
 * 入力後、少し待ってから保存する
 */
function scheduleProgressSave() {
    if (!progressParticipantId) return;

    clearTimeout(progressSaveTimer);

    progressSaveTimer = setTimeout(() => {
        saveCurrentQuestionProgress();
    }, 500);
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