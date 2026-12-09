const GAS_URL = "https://script.google.com/macros/s/AKfycbwTj0X-AsHw2ycIa6CDXY39Lxt8Pn9-xzlH4pBCl0i_kECF8dN8a1tiOTJDBIlphzFe/exec";

const surveyForm = document.getElementById("surveyForm");
// 質問を表示する領域
const surveyQuestionList =
    document.getElementById("surveyQuestionList");

// 読み込み中の待機表示
const surveyLoadingOverlay =
    document.getElementById("surveyLoadingOverlay");

const surveySubmitButton =
    document.getElementById("surveySubmitButton");

// 質問データ
let questions = [];

// 質問データを読み込む
async function loadSurveyQuestions() {
    surveyLoadingOverlay.hidden = false;

    try {
        const response = await fetch(
            `${GAS_URL}?action=getSurveyQuestions`
        );

        const result = await response.json();

        if (result.questions) {
            questions = result.questions;
            renderSurveyQuestions();
        } else {
            alert("質問データを取得できませんでした。");
        }

    } catch (error) {
        console.error("質問データの読み込みエラー:", error);
        alert("質問データの読み込みに失敗しました。");

    } finally {
        surveyLoadingOverlay.hidden = true;

        if (questions.length > 0) {
            surveySubmitButton.hidden = false;
        }
    }
}

// 質問を画面に表示する
function renderSurveyQuestions() {
    surveyQuestionList.innerHTML = "";

    questions.forEach((question, index) => {
        const questionCard = document.createElement("div");
        questionCard.className = "survey-question";

        // 質問番号
        const questionNumber = document.createElement("p");
        questionNumber.className = "question-number";
        questionNumber.textContent = `質問 ${index + 1}`;

        // 質問文
        const questionText = document.createElement("p");
        questionText.className = "question-text";
        questionText.textContent = question.text;

        questionCard.appendChild(questionNumber);
        questionCard.appendChild(questionText);

        // 回答欄
        const answerOptions = document.createElement("div");
        answerOptions.className = "answer-options";

        if (question.type === "radio" || question.type === "checkbox") {
            question.options.forEach((option, optionIndex) => {
                const label = document.createElement("label");
                label.className = "answer-option";

                const input = document.createElement("input");
                input.type = question.type;
                input.name = `question${question.id}`;
                input.value = option;

                label.appendChild(input);
                label.appendChild(
                    document.createTextNode(option)
                );

                answerOptions.appendChild(label);
            });
        } else if (question.type === "textarea") {
            const textarea = document.createElement("textarea");
            textarea.name = `question${question.id}`;
            textarea.className = "answer-textarea";

            answerOptions.appendChild(textarea);
        }

        questionCard.appendChild(answerOptions);
        surveyQuestionList.appendChild(questionCard);
    });
}

// 回答を送信する
surveyForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (surveySubmitButton.disabled || questions.length === 0) return;

    const answers = questions.map(question => {
        let answer;

        if (question.type === "radio") {
            answer = surveyForm.querySelector(
                `input[name="question${question.id}"]:checked`
            )?.value || "";

        } else if (question.type === "checkbox") {
            answer = Array.from(
                surveyForm.querySelectorAll(
                    `input[name="question${question.id}"]:checked`
                )
            ).map(input => input.value);

        } else if (question.type === "textarea") {
            answer = surveyForm.querySelector(
                `textarea[name="question${question.id}"]`
            )?.value || "";
        }

        return {
            questionId: question.id,
            questionText: question.text,
            questionType: question.type,
            answer: answer
        };
    });

    const submitLabel = surveySubmitButton.textContent;
    surveySubmitButton.disabled = true;
    surveySubmitButton.textContent = "送信中…";
    surveyQuestionList.inert = true;

    try {
        const response = await fetch(GAS_URL, {
            method: "POST",
            headers: {
                "Content-Type": "text/plain"
            },
            body: JSON.stringify({
                action: "submitAnswers",
                answers: answers
            })
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        if (result?.result === "success") {
            alert("回答を送信しました。ご協力ありがとうございました。");
        } else if (result?.result === "error") {
            alert("回答を送信できませんでした。入力内容はこの画面に残っています。担当者にお知らせください。");
        } else {
            throw new Error("保存結果を示す応答がありません。");
        }

    } catch (error) {
        console.error("アンケートの保存結果を確認できませんでした。", error);
        alert("回答が保存されたか確認できませんでした。入力内容はこの画面に残っています。再送する前に担当者にご確認ください。");
    } finally {
        surveyQuestionList.inert = false;
        surveySubmitButton.disabled = false;
        surveySubmitButton.textContent = submitLabel;
    }
});

// ページ読み込み時に質問を取得
loadSurveyQuestions();
