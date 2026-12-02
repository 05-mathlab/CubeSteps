const GAS_URL = "https://script.google.com/macros/s/AKfycbwTj0X-AsHw2ycIa6CDXY39Lxt8Pn9-xzlH4pBCl0i_kECF8dN8a1tiOTJDBIlphzFe/exec";

const startButton = document.getElementById("startButton");
const participantIdInput = document.getElementById("participantId");

startButton.addEventListener("click", (event) => {
    event.preventDefault();

    const participantId = participantIdInput.value.trim();

    if (!participantId) {
        sessionStorage.removeItem("participantId");
        window.location.href = "index.html";
        return;
    }

    startButton.textContent = "確認中...";
    startButton.style.pointerEvents = "none";

    const callbackName = "handleParticipantValidation";

    window[callbackName] = (data) => {
        delete window[callbackName];
        document.body.removeChild(script);

        startButton.textContent = "学習を始める";
        startButton.style.pointerEvents = "auto";

        if (data.result === "success") {
            sessionStorage.setItem("participantId", participantId);
            window.location.href = "index.html";
        } else {
            sessionStorage.removeItem("participantId");
            alert(data.message);
        }
    };

    const script = document.createElement("script");

    script.src =
        GAS_URL +
        "?action=validateParticipant" +
        "&participantId=" + encodeURIComponent(participantId) +
        "&callback=" + callbackName;

    script.onerror = () => {
        delete window[callbackName];
        startButton.textContent = "学習を始める";
        startButton.style.pointerEvents = "auto";
        alert("IDの確認に失敗しました。通信環境を確認してください。");
    };

    document.body.appendChild(script);
});
