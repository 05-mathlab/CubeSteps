const checkButton = document.getElementById("checkButton");
const resultMessage = document.getElementById("resultMessage");
const backToRecordButton =
    document.getElementById("backToRecordButton");

// 直近の判定結果を保持し、必要な中点が表示されなくなった場合は解除する。
const solvedQuestionNumbers = new Set();
const MISSING_MIDPOINT_DISPLAY_MESSAGE =
    "解答欄は正しく入力されていますが、証明に必要な点の表示がまだそろっていません。";

function getRequiredMidpointNames(question = currentQuestion) {
    const required = new Set();
    if (!question) return required;
    const initialPoints = new Set(getInitialPointNames(question));

    for (const line of question.proofLines || []) {
        for (const item of line.parts) {
            // 解答欄内に移した点名も、本文中と同様に中点の表示を確認する。
            const part = item.prefix ?? item;
            const texts = part.type === "text" ? [part.text]
                : part.type === "point" ? [part.name]
                : part.type === "edge" ? [part.startName, part.endName]
                : part.type === "face" || part.type === "polygonName" ? part.pointNames : [];
            for (const text of texts) {
                for (const name of text.match(/[A-Z](?:_[①-⑳])?/g) || []) {
                    if (midpointStatesByName.has(name) && !initialPoints.has(name)) required.add(name);
                }
            }
        }
    }
    return required;
}

function areRequiredMidpointsDisplayed() {
    if (!currentQuestion) return false;
    // 過去の定義・正解履歴ではなく、判定時点の図の表示状態を毎回確認する。
    return [...getRequiredMidpointNames()].every(isMidpointDisplayed);
}

function isCurrentQuestionSolved() {
    return Boolean(
        currentQuestion &&
        solvedQuestionNumbers.has(currentQuestion.number) &&
        areRequiredMidpointsDisplayed()
    );
}

function updateCuttingButtonState() {
    const isUnlocked = isCurrentQuestionSolved();
    checkButton.hidden = isUnlocked;
    backToRecordButton.hidden = !isUnlocked;
    cuttingButton.hidden = !isUnlocked;
    cuttingButton.disabled =
        !isUnlocked || cutAnimation.getState().status === "empty";
}

function refreshMidpointDisplayStatus() {
    if (!currentQuestion) return;
    const midpointsDisplayed = areRequiredMidpointsDisplayed();
    if (!midpointsDisplayed) {
        solvedQuestionNumbers.delete(currentQuestion.number);
        if (resultMessage.classList.contains("result-correct")) {
            resultMessage.textContent = "";
            resultMessage.className = "";
        }
    } else if (resultMessage.textContent === MISSING_MIDPOINT_DISPLAY_MESSAGE) {
        resultMessage.textContent = "";
        resultMessage.className = "";
    }
    updateCuttingButtonState();
}


function clearAnswerFeedback() {
    if (selectedInput && selectedInput.isConnected) {
        selectedInput.classList.remove(
            "answer-correct",
            "answer-incorrect"
        );
    }

    resultMessage.textContent = "";
    resultMessage.className = "";
}

function normalizeAnswer(value = "") {
    return value
        .trim()
        .toUpperCase()
        .replace(/[Ａ-Ｚａ-ｚ０-９]/g, character => {
            return String.fromCharCode(
                character.charCodeAt(0) - 0xFEE0
            );
        })
        .replace(/／／|∥/g, "//")
        .replace(/＝/g, "=")
        .replace(/／/g, "/")
        .replace(/\s+/g, "");
}

function parseAnswerPoints(value) {
    const points = value.match(/[A-Z](?:_[①-⑳])?/g);
    return points && points.join("") === value ? points : null;
}

function canonicalPointCycle(points) {
    const cycles = [];
    [points, [...points].reverse()].forEach(order => {
        order.forEach((_, index) => {
            cycles.push([...order.slice(index), ...order.slice(0, index)].join(""));
        });
    });
    return cycles.sort()[0];
}

function canonicalGeometryTerm(value) {
    const text = value.replace(/^線分/, "").replace(/^角/, "∠").replace(/^三角形/, "△");
    const prefix = text.startsWith("∠") || text.startsWith("△") ? text[0] : "";
    const points = parseAnswerPoints(prefix ? text.slice(1) : text);
    if (!points) return null;

    if (prefix === "∠") {
        if (points.length !== 3 || new Set(points).size !== 3) return null;
        const ends = [points[0], points[2]].sort();
        return `angle:${ends[0]},${points[1]},${ends[1]}`;
    }
    if (prefix === "△" && points.length !== 3) return null;
    if (points.length === 1) return `point:${points[0]}`;
    if (points.length === 2) return `segment:${[...points].sort().join(",")}`;
    if (new Set(points).size !== points.length) return null;
    return `polygon:${canonicalPointCycle(points)}`;
}

function canonicalCongruenceAnswer(value) {
    const triangles = value.split("≡").map(text =>
        parseAnswerPoints(text.replace(/^(?:△|三角形)/, ""))
    );
    if (triangles.some(points => !points || points.length !== 3 || new Set(points).size !== 3)) {
        return null;
    }

    const sideLengths = triangles.map(points => {
        const positions = points.map(name => vertexPositions.get(name) ||
            midpointStatesByName.get(name)?.position || questionPointStates.get(name)?.position);
        if (positions.some(position => !position)) return null;
        const area = positions[1].clone().sub(positions[0])
            .cross(positions[2].clone().sub(positions[0])).lengthSq();
        if (area < 1e-12) return null;
        return positions.map((position, index) =>
            position.distanceToSquared(positions[(index + 1) % 3]));
    });
    if (sideLengths.some(lengths => !lengths)) return null;

    // 頂点の並べ方は変えられるが、合同な三角形の対応関係は崩さない。
    const reference = sideLengths[0];
    if (!sideLengths.every(lengths => lengths.every((length, index) =>
        Math.abs(length - reference[index]) <= 1e-8 * Math.max(1, reference[index])))) {
        return null;
    }
    return `congruence:${JSON.stringify(triangles.map(points => [...points].sort()).sort())}`;
}

function canonicalGeometryAnswer(value) {
    if (value.includes("≡")) return canonicalCongruenceAnswer(value);
    const operators = ["//", "⊥", "="].filter(operator => value.includes(operator));
    if (operators.length > 1) return null;
    if (operators.length === 1) {
        const operator = operators[0];
        const terms = value.split(operator).map(canonicalGeometryTerm);
        if (terms.some(term => term === null)) return null;
        return `${operator}:${JSON.stringify(terms.sort())}`;
    }
    return canonicalGeometryTerm(value);
}

function areAnswersEquivalent(first, second) {
    const firstValue = normalizeAnswer(first);
    const secondValue = normalizeAnswer(second);
    if (firstValue === secondValue) return true;
    const canonicalFirst = canonicalGeometryAnswer(firstValue);
    return canonicalFirst !== null && canonicalFirst === canonicalGeometryAnswer(secondValue);
}

function updateCheckButtonState() {
    const fields = getRenderedAnswerFields();
    const fieldIds = fields.map(field => field.dataset.answerId);
    const uniqueFieldIds = new Set(fieldIds);
    const answerIds = Object.keys(currentQuestion.answers || {});

    const isReady =
        fields.length > 0 &&
        fieldIds.length === uniqueFieldIds.size &&
        fieldIds.every(id => {
            const acceptedAnswers = currentQuestion.answers[id];
            return (
                Array.isArray(acceptedAnswers) &&
                acceptedAnswers.length > 0
            );
        }) &&
        answerIds.every(id => uniqueFieldIds.has(id));

    checkButton.disabled = !isReady;
    // 問題を切り替えた直後は、復元した解答も含めて再判定できるようにする。
    if (!fields.every(field => field.classList.contains("answer-correct"))) {
        solvedQuestionNumbers.delete(currentQuestion.number);
    }
    updateCuttingButtonState();

    if (!isReady) {
        resultMessage.textContent =
            "この問題の解答データは準備中です。";
        resultMessage.className = "result-incorrect";
    }
}

function checkCurrentAnswers() {
    if (!currentQuestion || checkButton.disabled) {
        return;
    }

    updateMidpointReferences();
    let allCorrect = true;

    getRenderedAnswerFields().forEach(field => {
        const answerId = field.dataset.answerId;
        const acceptedAnswers = currentQuestion.answers[answerId];

        const prefix = currentQuestion.answerPrefixes?.[answerId] ?? "";

        const isCorrect = acceptedAnswers.some(correctAnswer => {
            return areAnswersEquivalent(
                prefix + field.value,
                prefix + correctAnswer
            );
        });

        field.classList.toggle("answer-correct", isCorrect);
        field.classList.toggle("answer-incorrect", !isCorrect);

        if (!isCorrect) {
            allCorrect = false;
        }
    });

    const midpointsDisplayed = areRequiredMidpointsDisplayed();
    solvedQuestionNumbers.delete(currentQuestion.number);

    if (allCorrect && midpointsDisplayed) {
        solvedQuestionNumbers.add(currentQuestion.number);
        resultMessage.textContent = "すべて正解です！";
        resultMessage.className = "result-correct";

        saveCurrentQuestionProgress(true);

    } else if (allCorrect) {
        resultMessage.textContent = MISSING_MIDPOINT_DISPLAY_MESSAGE;
        resultMessage.className = "result-incorrect";
    } else {
        resultMessage.textContent =
            "不正解の箇所があります。赤く表示された部分を確認してください。";
        resultMessage.className = "result-incorrect";
    }

    updateCuttingButtonState();
}

function clearFieldFeedback(event) {
    if (!event.target.matches("[data-answer-id]")) {
        return;
    }

    // 正解後に解答が変わったら、切断面を閉じて判定ボタンに戻す。
    if (currentQuestion && solvedQuestionNumbers.delete(currentQuestion.number)) {
        if (cuttingButton.getAttribute("aria-pressed") === "true") {
            setCuttingVisible(false);
        }
        updateCuttingButtonState();
    }

    event.target.classList.remove(
        "answer-correct",
        "answer-incorrect"
    );
    resultMessage.textContent = "";
    resultMessage.className = "";
}

// 記号・数字タブの切り替え
const symbolTabButton = document.getElementById("symbolTab");
const numberTabButton = document.getElementById("numberTab");

const symbolPanel = document.getElementById("symbolPanel");
const numberPanel = document.getElementById("numberPanel");

symbolTabButton.addEventListener("click", () => {
    symbolPanel.hidden = false;
    numberPanel.hidden = true;

    symbolTabButton.classList.add("active");
    numberTabButton.classList.remove("active");
});

numberTabButton.addEventListener("click", () => {
    symbolPanel.hidden = true;
    numberPanel.hidden = false;

    symbolTabButton.classList.remove("active");
    numberTabButton.classList.add("active");
});

// 問題一覧へ戻る
backToRecordButton.addEventListener("click", () => {
    window.location.href = "record.html";
});
