const surveyForm = document.getElementById("surveyForm");

surveyForm.addEventListener("submit", (event) => {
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

    console.log(answers);
});