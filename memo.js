// ストロークと操作履歴は、ページを開いている間だけ問題ごとに保持する。
const memoOperationsByQuestion = new Map();
let memoOperations = [];
let memoQuestionNumber = null;
let currentMemoOperation = null;
let memoPointerId = null;
const memoUndoButton = document.getElementById("memoUndoButton");
const memoDrawingArea = document.getElementById("cubeCanvas");

// メモ機能の実装


// メモ用の描画レイヤーを作成する
function createMemoCanvas() {
    const panel = document.getElementById("memoPanel");

    const memoCanvas = document.createElement("canvas");
    memoCanvas.id = "memoCanvas";

    panel.appendChild(memoCanvas);

    return memoCanvas;
}


// メモ用キャンバスの大きさを調整する
function resizeMemoCanvas() {
    // メモの高さを実際の図形表示領域に合わせる
    const drawingHeight = memoDrawingArea.clientHeight;
    if (drawingHeight > 0) memoPanel.style.height = drawingHeight + "px";

    const rect = memoCanvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    memoCanvas.width = rect.width * dpr;
    memoCanvas.height = rect.height * dpr;

    const context = memoCanvas.getContext("2d");
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawMemo();
}


// メモ用の描画レイヤーを作成する
const memoCanvas = createMemoCanvas();


window.addEventListener("resize", resizeMemoCanvas);

// メモを開閉するボタンを取得する
const memoToggleButton = document.getElementById("memoToggleButton");

memoToggleButton.addEventListener("click", () => {
    stopDrawing();
    const isOpen = memoPanel.classList.toggle("is-open");

    memoToggleButton.textContent = isOpen ? "<" : ">";
    memoCanvas.style.visibility = isOpen ? "visible" : "hidden";

    // 選択状態は保持し、開いたときにそのペン・消しゴムを再び有効にする。
    isDrawingMode = isOpen && (memoPenButton.checked || isErasingMode);
    memoCanvas.style.pointerEvents = isDrawingMode ? "auto" : "none";
});


// メモパネルを取得する
const memoPanel = document.getElementById("memoPanel");

// 描画用のコンテキストを取得する
const memoContext = memoCanvas.getContext("2d");


// 描画中かどうかを管理する
let isDrawing = false;
let isDrawingMode = false;
// 現在のペンの色
let memoPenColor = "#e53935";

resizeMemoCanvas();

const memoPenButton = document.getElementById("memoPenButton");

memoPenButton.addEventListener("change", () => {
    stopDrawing();
    if (memoPenButton.checked) {
        // ペンONなら消しゴムをOFF
        isErasingMode = false;
        memoEraserButton.classList.remove("selected");

        isDrawingMode = true;
    } else {
        // ペンOFFなら描画しない
        isDrawingMode = false;
        memoColorButtons.forEach(button => {
            button.classList.remove("selected");
        });
    }

    memoCanvas.style.pointerEvents =
        isDrawingMode ? "auto" : "none";
});

// 一筆の記録を開始する
memoCanvas.addEventListener("pointerdown", event => {
    if (
        !isDrawingMode ||
        isDrawing ||
        !event.isPrimary ||
        event.button !== 0
    ) return;

    isDrawing = true;
    memoPointerId = event.pointerId;
    currentMemoOperation = {
        type: isErasingMode ? "erase" : "draw",
        color: memoPenColor,
        width: isErasingMode ? 20 : 3,
        points: [getMemoPoint(event)]
    };

    // キャンバスの外でも、ペンを離すまで一筆として扱う
    memoCanvas.setPointerCapture(event.pointerId);
});

// 座標を記録しながら描く
memoCanvas.addEventListener("pointermove", event => {
    if (!isDrawing || event.pointerId !== memoPointerId) return;
    appendMemoPoint(event);
});

// ペンの色を切り替える
const memoColorButtons = document.querySelectorAll(".memo-color-button");

memoColorButtons.forEach(button => {
    button.addEventListener("click", () => {
        stopDrawing();
        memoPenColor = button.dataset.color;

        // ペンモードをONにする
        memoPenButton.checked = true;
        isDrawingMode = true;

        // 消しゴムモードをOFFにする
        isErasingMode = false;
        memoEraserButton.classList.remove("selected");

        // 選択した色をハイライトする
        memoColorButtons.forEach(colorButton => {
            colorButton.classList.remove("selected");
        });
        button.classList.add("selected");

        memoCanvas.style.pointerEvents = "auto";
    });
});
let isErasingMode = false;

const memoEraserButton = document.getElementById("memoEraserButton");

memoEraserButton.addEventListener("click", () => {
    stopDrawing();
    isErasingMode = !isErasingMode;

    if (isErasingMode) {
        // 消しゴムONならペンをOFF
        memoPenButton.checked = false;

        // 色のハイライトを解除
        memoColorButtons.forEach(button => {
            button.classList.remove("selected");
        });

        memoEraserButton.classList.add("selected");
        isDrawingMode = true;
    } else {
        // 消しゴムOFFなら描画しない
        memoEraserButton.classList.remove("selected");
        isDrawingMode = false;
    }

    memoCanvas.style.pointerEvents =
        isDrawingMode ? "auto" : "none";
});
// メモを全消去する
const memoClearButton = document.getElementById("memoClearButton");

memoClearButton.addEventListener("click", () => {
    stopDrawing();
    if (
        memoOperations.length === 0 ||
        memoOperations[memoOperations.length - 1].type === "clear"
    ) return;

    memoOperations.push({ type: "clear" });
    redrawMemo();
    updateMemoUndoButton();
});

// 線を描き終える
function stopDrawing(event) {
    if (
        !isDrawing ||
        (event && event.pointerId !== memoPointerId)
    ) return;

    if (event && event.type === "pointerup") appendMemoPoint(event);

    const pointerId = memoPointerId;
    if (currentMemoOperation.points.length > 1) {
        memoOperations.push(currentMemoOperation);
    }
    currentMemoOperation = null;
    memoPointerId = null;
    isDrawing = false;

    if (memoCanvas.hasPointerCapture(pointerId)) {
        memoCanvas.releasePointerCapture(pointerId);
    }
    updateMemoUndoButton();
}

// メモ操作パネルをドラッグで移動する
const memoTools = document.querySelector(".memo-tools");

let isMovingMemoTools = false;
let moveStartX = 0;
let moveStartY = 0;
let panelStartX = 0;
let panelStartY = 0;

memoTools.addEventListener("pointerdown", event => {
    // ボタンや入力欄を押した場合は移動しない
    if (event.target.closest("button, label, input")) return;

    isMovingMemoTools = true;
    memoTools.classList.add("is-moving");

    const toolsRect = memoTools.getBoundingClientRect();

    moveStartX = event.clientX;
    moveStartY = event.clientY;
    panelStartX = memoTools.offsetLeft;
    panelStartY = memoTools.offsetTop;

    memoTools.style.position = "absolute";
    memoTools.style.margin = "0";

    memoTools.setPointerCapture(event.pointerId);
});

memoTools.addEventListener("pointermove", event => {
    if (!isMovingMemoTools) return;

    const panelRect = memoPanel.getBoundingClientRect();
    const toolsRect = memoTools.getBoundingClientRect();

    const newX = panelStartX + event.clientX - moveStartX;
    const newY = panelStartY + event.clientY - moveStartY;

    const maxX = panelRect.width - toolsRect.width;
    const maxY = panelRect.height - toolsRect.height;

    memoTools.style.left =
        Math.max(0, Math.min(newX, maxX)) + "px";

    memoTools.style.top =
        Math.max(0, Math.min(newY, maxY)) + "px";
});

memoTools.addEventListener("pointerup", () => {
    isMovingMemoTools = false;
    memoTools.classList.remove("is-moving");
});

memoTools.addEventListener("pointercancel", () => {
    isMovingMemoTools = false;
    memoTools.classList.remove("is-moving");
});


// 記号・数字入力パネルをドラッグで移動する
const inputKeyPanel = document.querySelector(".input-key-panel");
const inputPanelHandle = document.querySelector(".input-panel-summary");
const proofArea = document.querySelector(".proof");

let isMovingInputPanel = false;
let inputPanelPointerId = null;
let inputMoveStartX = 0;
let inputMoveStartY = 0;
let inputPanelStartX = 0;
let inputPanelStartY = 0;
let hasMovedInputPanel = false;

// パネルを開いたときは右下に配置し、閉じたときは元の位置に戻す
inputKeyPanel.addEventListener("toggle", () => {

    // 閉じたときは位置指定をリセット
    if (!inputKeyPanel.open) {
        inputKeyPanel.style.left = "";
        inputKeyPanel.style.top = "";
        inputKeyPanel.style.right = "";
        inputKeyPanel.style.bottom = "";
        return;
    }

    // 開いたときは証明エリアの右下に配置
    requestAnimationFrame(() => {
        const maxX =
            proofArea.clientWidth - inputKeyPanel.offsetWidth - 16;

        const maxY =
            proofArea.clientHeight - inputKeyPanel.offsetHeight - 16;

        inputKeyPanel.style.left = Math.max(0, maxX) + "px";
        inputKeyPanel.style.top = Math.max(0, maxY) + "px";

        inputKeyPanel.style.right = "auto";
        inputKeyPanel.style.bottom = "auto";
    });
});

// ドラッグ開始
inputPanelHandle.addEventListener("pointerdown", event => {
    // パネルが閉じているときは移動させない
    if (!inputKeyPanel.open) return;
    
    if (!event.isPrimary || event.button !== 0) return;

    isMovingInputPanel = true;
    inputPanelPointerId = event.pointerId;
    hasMovedInputPanel = false;

    const panelRect = inputKeyPanel.getBoundingClientRect();
    const proofRect = proofArea.getBoundingClientRect();

    inputMoveStartX = event.clientX;
    inputMoveStartY = event.clientY;

    // right・bottom指定からleft・top指定に切り替える
    inputPanelStartX = panelRect.left - proofRect.left;
    inputPanelStartY = panelRect.top - proofRect.top;

    inputKeyPanel.style.left = inputPanelStartX + "px";
    inputKeyPanel.style.top = inputPanelStartY + "px";
    inputKeyPanel.style.right = "auto";
    inputKeyPanel.style.bottom = "auto";

    inputPanelHandle.setPointerCapture(event.pointerId);
});

// ドラッグ中
inputPanelHandle.addEventListener("pointermove", event => {
    if (
        !isMovingInputPanel ||
        event.pointerId !== inputPanelPointerId
    ) return;

    const moveX = event.clientX - inputMoveStartX;
    const moveY = event.clientY - inputMoveStartY;

    if (Math.abs(moveX) > 3 || Math.abs(moveY) > 3) {
        hasMovedInputPanel = true;
    }

    const proofRect = proofArea.getBoundingClientRect();
    const panelRect = inputKeyPanel.getBoundingClientRect();

    const maxX = proofRect.width - panelRect.width;
    const maxY = proofRect.height - panelRect.height;

    const newX = inputPanelStartX + moveX;
    const newY = inputPanelStartY + moveY;

    inputKeyPanel.style.left =
        Math.max(0, Math.min(newX, maxX)) + "px";

    inputKeyPanel.style.top =
        Math.max(0, Math.min(newY, maxY)) + "px";
});

// ドラッグ終了
function stopMovingInputPanel() {
    isMovingInputPanel = false;
    inputPanelPointerId = null;
}

inputPanelHandle.addEventListener("pointerup", stopMovingInputPanel);
inputPanelHandle.addEventListener("pointercancel", stopMovingInputPanel);
inputPanelHandle.addEventListener("lostpointercapture", stopMovingInputPanel);

// ドラッグした場合、detailsの開閉を防ぐ
inputPanelHandle.addEventListener("click", event => {
    if (hasMovedInputPanel) {
        event.preventDefault();
        hasMovedInputPanel = false;
    }
});


memoCanvas.addEventListener("pointerup", stopDrawing);
memoCanvas.addEventListener("lostpointercapture", stopDrawing);
memoCanvas.addEventListener("pointercancel", stopDrawing);

// 座標は割合で保存し、キャンバスのサイズ変更に対応する
function getMemoPoint(event) {
    const rect = memoCanvas.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) / rect.width,
        y: (event.clientY - rect.top) / rect.height
    };
}

function appendMemoPoint(event) {
    const point = getMemoPoint(event);
    const points = currentMemoOperation.points;
    const previous = points[points.length - 1];
    if (point.x === previous.x && point.y === previous.y) return;

    points.push(point);
    drawMemoSegment(currentMemoOperation, previous, point);
}

function drawMemoSegment(operation, from, to) {
    const rect = memoCanvas.getBoundingClientRect();
    memoContext.save();
    memoContext.globalCompositeOperation =
        operation.type === "erase" ? "destination-out" : "source-over";
    memoContext.strokeStyle = operation.color;
    memoContext.lineWidth = operation.width;
    memoContext.lineCap = "round";
    memoContext.lineJoin = "round";
    memoContext.beginPath();
    memoContext.moveTo(from.x * rect.width, from.y * rect.height);
    memoContext.lineTo(to.x * rect.width, to.y * rect.height);
    memoContext.stroke();
    memoContext.restore();
}

function drawMemoOperation(operation) {
    if (operation.type === "clear") {
        memoContext.clearRect(0, 0, memoCanvas.width, memoCanvas.height);
        return;
    }

    for (let i = 1; i < operation.points.length; i++) {
        drawMemoSegment(operation, operation.points[i - 1], operation.points[i]);
    }
}

function redrawMemo() {
    memoContext.clearRect(0, 0, memoCanvas.width, memoCanvas.height);
    memoOperations.forEach(drawMemoOperation);
    if (currentMemoOperation) drawMemoOperation(currentMemoOperation);
}

function setMemoQuestion(questionNumber) {
    if (memoQuestionNumber === questionNumber) return;

    // 描画中の一筆は、切り替え前の問題の履歴に保存してから表示を替える。
    stopDrawing();
    if (!memoOperationsByQuestion.has(questionNumber)) {
        memoOperationsByQuestion.set(questionNumber, []);
    }
    memoOperations = memoOperationsByQuestion.get(questionNumber);
    memoQuestionNumber = questionNumber;
    redrawMemo();
    updateMemoUndoButton();
}

function updateMemoUndoButton() {
    memoUndoButton.disabled = memoOperations.length === 0;
}

memoUndoButton.addEventListener("click", () => {
    stopDrawing();
    if (memoOperations.length === 0) return;

    memoOperations.pop();
    redrawMemo();
    updateMemoUndoButton();
});

// 問題文などの高さが変わった場合もメモを描き直す
if (typeof ResizeObserver !== "undefined") {
    const memoResizeObserver = new ResizeObserver(resizeMemoCanvas);
    memoResizeObserver.observe(memoDrawingArea);
}