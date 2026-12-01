const GAS_URL = "https://script.google.com/macros/s/AKfycbwTj0X-AsHw2ycIa6CDXY39Lxt8Pn9-xzlH4pBCl0i_kECF8dN8a1tiOTJDBIlphzFe/exec";
let adminToken = null;

// アンケートの初期データ
let questions = [
    {
        id: 1,
        type: "radio",
        text: "システムの操作方法は分かりやすかったですか？",
        options: [
            "とてもそう思う",
            "そう思う",
            "どちらともいえない",
            "あまりそう思わない",
            "まったくそう思わない"
        ]
    },
    {
        id: 2,
        type: "checkbox",
        text: "役立ったと感じた機能を選んでください。（複数選択可）",
        options: [
            "立方体の回転",
            "中点の設定",
            "補助線の追加",
            "切断面の表示",
            "証明の入力"
        ]
    },
    {
        id: 3,
        type: "textarea",
        text: "システムを利用して感じたことや、改善してほしい点があれば記入してください。",
        options: []
    }
];


// 質問一覧を表示する領域
const questionList = document.getElementById("questionList");
// ログイン画面の要素
const adminLogin = document.getElementById("adminLogin");
const adminEditor = document.getElementById("adminEditor");
const adminPassword = document.getElementById("adminPassword");
const adminLoginButton = document.getElementById("adminLoginButton");
const loginMessage = document.getElementById("loginMessage");

// ログイン処理
adminLoginButton.addEventListener("click", async () => {
    const password = adminPassword.value;

    if (!password) {
        loginMessage.textContent = "パスワードを入力してください。";
        return;
    }

    loginMessage.textContent = "ログインしています...";

    try {
        const response = await fetch(GAS_URL, {
            method: "POST",
            headers: {
                "Content-Type": "text/plain"
            },
            body: JSON.stringify({
                action: "login",
                password: password
            })
        });

        const result = await response.json();

        if (result.result === "success") {
            adminToken = result.token;

            const loaded = await loadQuestions();

            if (!loaded) {
                adminToken = null;
                return;
            }

            adminLogin.hidden = true;
            adminEditor.hidden = false;
            renderQuestions();
        } else {
            loginMessage.textContent =
                result.message || "ログインに失敗しました。";
        }
    } catch (error) {
        loginMessage.textContent =
            "通信に失敗しました。時間をおいて再度お試しください。";
        console.error(error);
    }
});

// 質問データを読み込む
async function loadQuestions() {
    try {
        const response = await fetch(
            `${GAS_URL}?action=getQuestions&token=${encodeURIComponent(adminToken)}`
        );

        const result = await response.json();

        if (result.result === "error") {
            alert(result.message);
            return false;
        }

        if (result.questions && result.questions.length > 0) {
            questions = result.questions;
        }

        return true;

    } catch (error) {
        console.error(error);
        alert("質問データの読み込みに失敗しました。");
        return false;
    }
}

function renderQuestions() {
    questionList.innerHTML = "";

    questions.forEach((question, index) => {
        const questionCard = document.createElement("div");
        questionCard.className = "admin-question-card";

        // 質問番号
        const questionNumber = document.createElement("h3");
        questionNumber.textContent = `質問 ${index + 1}`;
        questionCard.appendChild(questionNumber);

        // 質問文
        const textLabel = document.createElement("label");
        textLabel.textContent = "質問文";

        const textInput = document.createElement("textarea");
        textInput.value = question.text;

        textInput.addEventListener("input", () => {
            question.text = textInput.value;
        });

        textLabel.appendChild(textInput);
        questionCard.appendChild(textLabel);

        // 回答形式
        const typeLabel = document.createElement("label");
        typeLabel.textContent = "回答形式";

        const typeSelect = document.createElement("select");

        const typeNames = {
            radio: "単一選択",
            checkbox: "複数選択",
            textarea: "自由記述"
        };

        Object.entries(typeNames).forEach(([value, name]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = name;
            typeSelect.appendChild(option);
        });

        typeSelect.value = question.type;

        typeSelect.addEventListener("change", () => {
            question.type = typeSelect.value;

            if (question.type === "textarea") {
                question.options = [];
            } else if (question.options.length === 0) {
                question.options = ["選択肢1"];
            }

            renderQuestions();
        });

        typeLabel.appendChild(typeSelect);
        questionCard.appendChild(typeLabel);

        // 選択肢
        if (question.type !== "textarea") {
            const optionTitle = document.createElement("p");
            optionTitle.textContent = "選択肢";
            questionCard.appendChild(optionTitle);

            question.options.forEach((option, optionIndex) => {
                const optionRow = document.createElement("div");
                optionRow.className = "admin-option-row";

                const optionInput = document.createElement("input");
                optionInput.type = "text";
                optionInput.value = option;

                optionInput.addEventListener("input", () => {
                    question.options[optionIndex] = optionInput.value;
                });

                const deleteOptionButton = document.createElement("button");
                deleteOptionButton.type = "button";
                deleteOptionButton.textContent = "削除";

                deleteOptionButton.addEventListener("click", () => {
                    question.options.splice(optionIndex, 1);
                    renderQuestions();
                });

                optionRow.appendChild(optionInput);
                optionRow.appendChild(deleteOptionButton);
                questionCard.appendChild(optionRow);
            });

            // 選択肢を追加
            const addOptionButton = document.createElement("button");
            addOptionButton.type = "button";
            addOptionButton.textContent = "＋ 選択肢を追加";

            addOptionButton.addEventListener("click", () => {
                question.options.push("");
                renderQuestions();
            });

            questionCard.appendChild(addOptionButton);
        }

        // 質問を削除
        const deleteQuestionButton = document.createElement("button");
        deleteQuestionButton.type = "button";
        deleteQuestionButton.textContent = "この質問を削除";

        deleteQuestionButton.addEventListener("click", () => {
            questions.splice(index, 1);
            renderQuestions();
        });

        questionCard.appendChild(deleteQuestionButton);

        questionList.appendChild(questionCard);
    });
}

// 質問を追加する
const addQuestionButton = document.getElementById("addQuestionButton");

addQuestionButton.addEventListener("click", () => {
    const newQuestion = {
        id: Date.now(),
        type: "radio",
        text: "",
        options: ["選択肢1"]
    };

    questions.push(newQuestion);
    renderQuestions();
});

// 質問を保存する
const saveQuestionsButton = document.getElementById("saveQuestionsButton");

saveQuestionsButton.addEventListener("click", async () => {
    try {
        const response = await fetch(GAS_URL, {
            method: "POST",
            headers: {
                "Content-Type": "text/plain"
            },
            body: JSON.stringify({
                action: "saveQuestions",
                token: adminToken,
                questions: questions
            })
        });

        const result = await response.json();

        if (result.result === "success") {
            alert("質問を保存しました。");
        } else {
            alert(result.message || "保存に失敗しました。");
        }
    } catch (error) {
        console.error(error);
        alert("通信に失敗しました。");
    }
});