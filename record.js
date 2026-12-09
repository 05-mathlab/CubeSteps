// 問題データを取得
const questions = window.questionAppData.questions;

// 表示する問題を取得して番号順に並べる
const readyQuestions = questions
    .filter(question => question.status === "ready")
    .sort((first, second) => first.number - second.number);

// カードを表示する場所
const recordQuestionList = document.getElementById("recordQuestionList");

// 読み込み中の待機表示
const recordLoadingOverlay =
    document.getElementById("recordLoadingOverlay");

// 学習記録を表示
async function displayLearningRecords() {
    recordLoadingOverlay.hidden = false;

    try {
        // GASから進捗データを取得
        await initializeProgress();

        readyQuestions.forEach(question => {
            const card = document.createElement("div");
            card.className = "record-question-card";
            card.style.cursor = "pointer";

            // 保存された進捗を取得
            const saved = progressByQuestion.get(question.number);

            // クリア済みか確認
            const isCleared = Boolean(
                saved && saved.firstClearedAt
            );

            if (isCleared) {
                card.classList.add("is-cleared");
            }

            // 問題番号
            const number = document.createElement("div");
            number.className = "record-question-number";
            number.textContent = `問題 ${question.number}`;

            // 星
            const star = document.createElement("div");
            star.className = "record-question-star";
            star.textContent = isCleared ? "★" : "☆";

            card.appendChild(number);
            card.appendChild(star);

            // クリックした問題番号を保存して、問題画面へ移動
            card.addEventListener("click", () => {
                sessionStorage.setItem(
                    "selectedQuestionNumber",
                    String(question.number)
                );

                window.location.href = "index.html";
            });

            recordQuestionList.appendChild(card);
        });

    } catch (error) {
        console.error("学習記録の取得に失敗しました。", error);
        recordQuestionList.textContent =
            "学習記録を取得できませんでした。";

    } finally {
        recordLoadingOverlay.hidden = true;
    }
}

// ページ読み込み時に実行
displayLearningRecords();