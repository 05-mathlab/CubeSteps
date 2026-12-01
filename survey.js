const GAS_URL = "https://script.google.com/macros/s/AKfycbwTj0X-AsHw2ycIa6CDXY39Lxt8Pn9-xzlH4pBCl0i_kECF8dN8a1tiOTJDBIlphzFe/exec";

const surveyForm = document.getElementById("surveyForm");

surveyForm.addEventListener("submit", async (event) => {
    // フォームの標準送信を止める
    event.preventDefault();

    // 質問1の回答を取得
    const question1 = surveyForm.querySelector(
        'input[name="question1"]:checked'
    ).value;

    // 質問2の回答を取得
    const question2 = Array.from(
        surveyForm.querySelectorAll('input[name="question2"]:checked')
    ).map(input => input.value);

    // 質問3の回答を取得
    const question3 = surveyForm.querySelector(
        'textarea[name="question3"]'
    ).value;

    // 回答内容をまとめる
    const answers = {
        question1: question1,
        question2: question2,
        question3: question3
    };

    try {
        // GASに回答を送信
        await fetch(GAS_URL, {
            method: "POST",
            mode: "no-cors",
            headers: {
                "Content-Type": "text/plain"
            },
            body: JSON.stringify(answers)
        });

        alert("回答を送信しました。");

    } catch (error) {
        console.error("送信エラー:", error);
        alert("送信に失敗しました。もう一度お試しください。");
    }
});