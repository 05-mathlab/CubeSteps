// サイドメニューの要素を取得
const menuToggleButton = document.getElementById("menuToggleButton");
const sideMenu = document.getElementById("sideMenu");
const menuBackdrop = document.getElementById("menuBackdrop");
const menuSurveyButton = document.getElementById("menuSurveyButton");
const menuProblemButton = document.getElementById("menuProblemButton");
const menuRecordButton = document.getElementById("menuRecordButton");
const menuHomeButton = document.getElementById("menuHomeButton");

// メニューを開く・閉じる
function toggleSideMenu(isOpen) {
    sideMenu.classList.toggle("is-open", isOpen);
    menuBackdrop.classList.toggle("is-open", isOpen);

    menuToggleButton.setAttribute("aria-expanded", isOpen);
    sideMenu.setAttribute("aria-hidden", !isOpen);
}

// メニューボタンを押したとき
menuToggleButton.addEventListener("click", () => {
    const isOpen = !sideMenu.classList.contains("is-open");
    toggleSideMenu(isOpen);
});

// 背景部分を押したとき
menuBackdrop.addEventListener("click", () => {
    toggleSideMenu(false);
});

// 問題画面へ移動
menuProblemButton.addEventListener("click", () => {
    if (menuProblemButton.classList.contains("is-active")) {
        toggleSideMenu(false);
    } else {
        window.location.href = "index.html";
    }
});

// アンケート画面へ移動
menuSurveyButton.addEventListener("click", () => {
    if (menuSurveyButton.classList.contains("is-active")) {
        toggleSideMenu(false);
    } else {
        window.location.href = "survey.html";
    }
});

// 学習記録画面へ移動
menuRecordButton.addEventListener("click", () => {
    if (menuRecordButton.classList.contains("is-active")) {
        toggleSideMenu(false);
    } else {
        window.location.href = "record.html";
    }
});

// スタートページへ移動
menuHomeButton.addEventListener("click", () => {
    window.location.href = "start.html";
});