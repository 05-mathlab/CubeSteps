const canvasArea = document.getElementById("cubeCanvas");

const middlePointButton = document.getElementById("middlePointButton");
const middlePointMessage = document.getElementById("middlePointMessage");
const DEFAULT_MIDDLE_POINT_MESSAGE =
    middlePointMessage.textContent.trim();
const cuttingButton = document.getElementById("cuttingButton");
const auxiliaryLineButton = document.getElementById("AddAuxiliaryLineButton");
const allClearButton = document.getElementById("AllClearButton");
const addedMidpointLines = new Map();
let middleMode = false;
let selectedPoints = [];
let auxiliaryMode = false;
let selectedAuxiliaryPoints = [];
let highlightedPointLabel = null;

function setMiddlePointMessage(message) {
    const icon = middlePointMessage.querySelector("svg");

    middlePointMessage.replaceChildren(
        icon,
        document.createTextNode(` ${message}`)
    );
}

function clearPointHighlight() {
    if (highlightedPointLabel) {
        highlightedPointLabel.classList.remove("point-selected");
        highlightedPointLabel = null;
    }
}

function highlightPointLabel(element) {
    clearPointHighlight();
    highlightedPointLabel = element;
    element.classList.add("point-selected");
}


const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setClearColor(0xffffff);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
canvasArea.appendChild(renderer.domElement);

// 平行な辺を平行に描くため、遠近感のない正投影を使う。
const CAMERA_VIEW_SIZE = 18;
const camera = new THREE.OrthographicCamera(
    -CAMERA_VIEW_SIZE / 2,
    CAMERA_VIEW_SIZE / 2,
    CAMERA_VIEW_SIZE / 2,
    -CAMERA_VIEW_SIZE / 2,
    0.1,
    1000
);
camera.position.set(5, 5, 20);

const controls = new THREE.OrbitControls(
    camera,
    renderer.domElement
);
controls.target.set(0, 0, 0);
controls.update();

const labelRenderer = new THREE.CSS2DRenderer();
labelRenderer.domElement.style.position = "absolute";
labelRenderer.domElement.style.top = "0";
labelRenderer.domElement.style.left = "0";
labelRenderer.domElement.style.zIndex = "10";
labelRenderer.domElement.style.pointerEvents = "none";
canvasArea.appendChild(labelRenderer.domElement);

const SIZE = 8;
const HALF_SIZE = SIZE / 2;

const cubeGeometry = new THREE.BoxGeometry(SIZE, SIZE, SIZE);
// BoxGeometryの材質番号は、右・左・上・下・手前・奥の順。
const cubeFacePointNames = [
    ["B", "C", "G", "F"],
    ["A", "D", "H", "E"],
    ["A", "B", "C", "D"],
    ["E", "F", "G", "H"],
    ["A", "B", "F", "E"],
    ["C", "D", "H", "G"]
];
const cubeMaterials = cubeFacePointNames.map(() => new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.38,
    depthWrite: false
}));
const cubeFaceHighlightMaterial = new THREE.MeshBasicMaterial({
    color: 0xff0000,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false
});
const cube = new THREE.Mesh(cubeGeometry, [...cubeMaterials]);
scene.add(cube);

const edgeGeometry = new THREE.EdgesGeometry(cubeGeometry);
const edgeMaterial = new THREE.LineBasicMaterial({
    color: 0x000000
});
const cubeEdges = new THREE.LineSegments(
    edgeGeometry,
    edgeMaterial
);
scene.add(cubeEdges);

// 切断面より手前の辺だけを黒く描き直す。奥の辺は先に描いた線が切断面越しに残る。
const frontCubeEdges = new THREE.LineSegments(edgeGeometry, new THREE.LineBasicMaterial({
    color: 0x000000,
    transparent: true,
    depthTest: true,
    depthWrite: false
}));
frontCubeEdges.renderOrder = 2.5; // 切断面の塗りの後、切断面の輪郭の前。
frontCubeEdges.visible = false;
scene.add(frontCubeEdges);

const lineThroughSectionMaterial = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    depthWrite: false,
    visible: false
});

const s = HALF_SIZE;
const vertexPositions = new Map([
    ["A", new THREE.Vector3(-s,  s,  s)], // 上・左・手前
    ["B", new THREE.Vector3( s,  s,  s)], // 上・右・手前
    ["C", new THREE.Vector3( s,  s, -s)], // 上・右・奥
    ["D", new THREE.Vector3(-s,  s, -s)], // 上・左・奥
    ["E", new THREE.Vector3(-s, -s,  s)], // 下・左・手前
    ["F", new THREE.Vector3( s, -s,  s)], // 下・右・手前
    ["G", new THREE.Vector3( s, -s, -s)], // 下・右・奥
    ["H", new THREE.Vector3(-s, -s, -s)]  // 下・左・奥
]);

// 頂点オブジェクトを名前ごとに保存する
const vertexPointObjects = new Map();
/*
 * 立方体の12本の辺と、中心を作る対角線の中点名の対応。
 * キーは createEdgeKey() と同じ並びにしている。
 */
const midpointNames = new Map([
    ["A-B", "I"],
    ["B-C", "J"],
    ["C-D", "K"],
    ["A-D", "L"],
    ["E-F", "M"],
    ["F-G", "N"],
    ["G-H", "P"],
    ["E-H", "Q"],
    ["A-E", "R"],
    ["B-F", "S"],
    ["C-G", "T"],
    ["D-H", "U"],

    ["A-G", "O"],
    ["B-H", "O"],
    ["C-E", "O"],
    ["D-F", "O"],
]);

const midpointStates = new Map();
const midpointStatesByName = new Map();
const addedMidpointDefinitions = new Map();
const auxiliaryLines = [];
const sectionMidpointNames = new Set();
const sectionMidpointDefinitions = new Map();
const sectionIntersectionPoints = [];
const questionPointStates = new Map();
const questionConstructionLines = new Map();

function updateRendererSize() {
    const width = canvasArea.clientWidth;
    const height = canvasArea.clientHeight;
    if (width <= 0 || height <= 0) return;

    renderer.setSize(width, height);
    labelRenderer.setSize(width, height);

    const aspect = width / height;
    const hasExtendedPoint = [...questionPointStates.values()].some(state =>
        state.created && (state.definition.fraction < 0 || state.definition.fraction > 1)
    );
    const viewSize = hasExtendedPoint ? CAMERA_VIEW_SIZE + 6 : CAMERA_VIEW_SIZE;
    // 短い辺の表示範囲を固定し、縦長の画面でも図が収まるようにする。
    const halfWidth = viewSize / 2 * Math.max(aspect, 1);
    const halfHeight = viewSize / 2 * Math.max(1 / aspect, 1);

    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
}

function animate(timestamp) {
    requestAnimationFrame(animate);

    cutAnimation.update(timestamp);

    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
}

/* ---------- 点とラベル ---------- */

function createPoint(position, opacity = 1.0) {
    const pointGeometry = new THREE.SphereGeometry(0.1, 32, 32);
    const pointMaterial = new THREE.MeshBasicMaterial({
        color: 0x0000ff,
        transparent: true,
        opacity,
        depthTest: false,
        depthWrite: false
    });

    const point = new THREE.Mesh(pointGeometry, pointMaterial);
    point.position.copy(position);
    point.renderOrder = 4;
    scene.add(point);

    return point;
}

// 現在ハイライトされている頂点
let highlightedVertexName = null;
let highlightedEdge = null;
let highlightedFace = null;
let highlightedCubeFaceIndex = null;

// ハイライトをすべて解除する
function clearHighlight() {
    if (highlightedCubeFaceIndex !== null) {
        cube.material[highlightedCubeFaceIndex] = cubeMaterials[highlightedCubeFaceIndex];
        highlightedCubeFaceIndex = null;
    }

    // 頂点のハイライトを解除
    if (highlightedVertexName !== null) {
        const point = getPointObject(highlightedVertexName);

        if (point) {
            point.material.color.set(0x0000ff);
            point.scale.setScalar(point.userData.addedPoint ? 1.4 : 1);
        }

        highlightedVertexName = null;
    }

    // 辺・線分のハイライトを解除
    if (highlightedEdge !== null) {
        scene.remove(highlightedEdge);
        highlightedEdge.geometry.dispose();
        highlightedEdge.material.dispose();

        highlightedEdge = null;
    }

    // 面のハイライトを解除
    if (highlightedFace !== null) {
        scene.remove(highlightedFace);
        highlightedFace.geometry.dispose();
        highlightedFace.material.dispose();
        highlightedFace = null;
    }
}

// 指定した頂点を強調表示する
function highlightVertex(name) {
    // 前のハイライトを解除
    clearHighlight();

    if (questionPointStates.has(name)) {
        showQuestionPoint(name);
    } else if (midpointStatesByName.has(name)) {
        showMidpointState(midpointStatesByName.get(name));
    }

    const point = getPointObject(name);

    if (!point) return;

    point.material.color.set(0xff0000);
    point.scale.setScalar(point.userData.addedPoint ? 2 : 1.8);

    highlightedVertexName = name;
}

function getPointObject(name) {
    return vertexPointObjects.get(name) ||
        midpointStatesByName.get(name)?.pointObject ||
        questionPointStates.get(name)?.pointObject;
}

function getDefaultMiddlePointMessage() {
    return currentQuestion?.figureGuide?.trim() || DEFAULT_MIDDLE_POINT_MESSAGE;
}

function setMiddleMode(enabled, message = "") {
    clearPointHighlight();
    middleMode = enabled;
    selectedPoints = [];
    middlePointButton.setAttribute(
        "aria-pressed",
        String(enabled)
    );
    setMiddlePointMessage(
    message || getDefaultMiddlePointMessage());
}

function createLabel(
    name,
    position,
    type = "vertex",
    visible = true
) {
    const element = document.createElement("div");
    element.textContent = name;
    element.className = `point-label ${type}-label`;
    element.setAttribute("role", "button");
    element.tabIndex = 0;

    function activateLabel() {
         if (auxiliaryMode) {
            selectedAuxiliaryPoints.push({
                name,
                position: position.clone()
            });

            if (selectedAuxiliaryPoints.length === 1) {
                highlightPointLabel(element);
                setMiddlePointMessage(
                    `点${name}を選択しました。もう1点を選んでください。`);
                return;
            }

            clearPointHighlight();

            createAuxiliaryLine(
                selectedAuxiliaryPoints[0],
                selectedAuxiliaryPoints[1]
            );

            selectedAuxiliaryPoints = [];
            auxiliaryMode = false;
            auxiliaryLineButton.setAttribute("aria-pressed", "false");

            return;
        }

        if (middleMode) {
            if (type !== "vertex") {
                return;
            }

            selectedPoints.push({
                name,
                position: position.clone()
            });

            if (selectedPoints.length === 1) {
                highlightPointLabel(element);
                setMiddlePointMessage(
                    `点${name}を選択しました。もう1点を選んでください。`
                );
                return;
            }

            clearPointHighlight();

            const isValidEdge = createMiddlePoint(
                selectedPoints[0],
                selectedPoints[1]
            );

            selectedPoints = [];

            if (isValidEdge) {
                middleMode = false;
                middlePointButton.setAttribute(
                    "aria-pressed",
                    "false"
                );
            }

            return;
        }

        insertPointName(name);
    }

    element.addEventListener("click", activateLabel);
    element.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            activateLabel();
        }
    });

    const labelObject = new THREE.CSS2DObject(element);
    labelObject.visible = visible;

    const offset = position
        .clone()
        .normalize()
        .multiplyScalar(0.75);

    labelObject.position
        .copy(position)
        .add(offset);

    scene.add(labelObject);
    return labelObject;
}

function createEdgeKey(firstName, secondName) {
    return [firstName, secondName]
        .sort()
        .join("-");
}

function initializeMidpointStates() {
    midpointNames.forEach((name, edgeKey) => {
        // 立方体の4本の対角線は中心を共有する。
        if (midpointStatesByName.has(name)) {
            midpointStates.set(
                edgeKey,
                midpointStatesByName.get(name)
            );
            return;
        }

        const [startName, endName] = edgeKey.split("-");
        const startPosition = vertexPositions.get(startName);
        const endPosition = vertexPositions.get(endName);

        const position = startPosition
            .clone()
            .add(endPosition)
            .multiplyScalar(0.5);

        const labelObject = createLabel(
            name,
            position,
            "midpoint",
            false
        );

        const midpointState = {
            name,
            segmentName: edgeKey.replace("-", ""),
            position,
            labelObject,
            pointObject: null,
            created: false
        };

        midpointStates.set(edgeKey, midpointState);
        midpointStatesByName.set(name, midpointState);
    });
}

function getInitialPointNames(question) {
    return [...(question.cuttingPoints || []), ...(question.initialPoints || [])];
}

function isObjectDisplayed(object) {
    for (let current = object; current; current = current.parent) {
        if (!current.visible) return false;
        if (current === scene) return true;
    }
    return false;
}

function isMidpointDisplayed(name) {
    const state = midpointStatesByName.get(name);
    return Boolean(state &&
        isObjectDisplayed(state.pointObject) &&
        isObjectDisplayed(state.labelObject) &&
        state.pointObject.material.visible &&
        state.pointObject.material.opacity > 0);
}

function showMidpointState(midpointState) {
    if (!midpointState.pointObject) {
        midpointState.pointObject = createPoint(
            midpointState.position,
            0.3
        );
    }

    if (midpointState.pointObject.parent !== scene) scene.add(midpointState.pointObject);
    if (midpointState.labelObject.parent !== scene) scene.add(midpointState.labelObject);
    midpointState.pointObject.visible = true;
    midpointState.pointObject.material.visible = true;
    midpointState.labelObject.visible = true;
    midpointState.created = true;
    const isAdded = !getInitialPointNames(currentQuestion).includes(midpointState.name);
    styleAddedPoint(midpointState, isAdded);
}

function styleAddedPoint(state, isAdded) {
    state.labelObject.element.classList.toggle("added-point", isAdded);
    state.pointObject.userData.addedPoint = isAdded;
    state.pointObject.scale.setScalar(isAdded ? 1.4 : 1);
    state.pointObject.material.opacity = isAdded ? 1 : 0.3;
}

function initializeQuestionPoints(question) {
    (question.auxiliaryPoints || []).forEach(definition => {
        const [startName, endName] = definition.onLine;
        const start = vertexPositions.get(startName) || midpointStatesByName.get(startName)?.position;
        const end = vertexPositions.get(endName) || midpointStatesByName.get(endName)?.position;
        const position = start.clone().lerp(end, definition.fraction);
        questionPointStates.set(definition.name, {
            name: definition.name,
            definition,
            position,
            labelObject: createLabel(definition.name, position, "auxiliary", false),
            pointObject: null,
            created: false,
            manual: false,
            section: false
        });
    });
}

function showQuestionPoint(name, withConstruction = true) {
    const state = questionPointStates.get(name);
    if (!state) return;

    if (withConstruction) {
        (state.definition.requires || []).forEach(pointName => showQuestionPoint(pointName));
        state.manual = true;
    } else {
        state.section = true;
    }

    if (!state.pointObject) state.pointObject = createPoint(state.position);
    state.pointObject.visible = true;
    state.labelObject.visible = true;
    state.created = true;
    styleAddedPoint(state, true);

    if (withConstruction) {
        (state.definition.constructionSegments || []).forEach(([startName, endName]) => {
            const key = createEdgeKey(startName, endName);
            if (questionConstructionLines.has(key)) return;
            const line = createConstructionSegment(getPointPosition(startName), getPointPosition(endName));
            if (line) questionConstructionLines.set(key, line);
        });
    }
    updateRendererSize();
}

function clearQuestionPoints(dispose = false) {
    questionConstructionLines.forEach(line => {
        scene.remove(line);
        line.geometry.dispose();
        line.material.dispose();
    });
    questionConstructionLines.clear();
    questionPointStates.forEach(state => {
        state.created = false;
        state.manual = false;
        state.section = false;
        state.labelObject.visible = false;
        if (state.pointObject) state.pointObject.visible = false;
        if (dispose) {
            scene.remove(state.labelObject);
            state.labelObject.element.remove();
            if (state.pointObject) {
                scene.remove(state.pointObject);
                state.pointObject.geometry.dispose();
                state.pointObject.material.dispose();
            }
        }
    });
    if (dispose) questionPointStates.clear();
    updateRendererSize();
}

function createMiddlePoint(firstPoint, secondPoint) {
    const edgeKey = createEdgeKey(
        firstPoint.name,
        secondPoint.name
    );
    const midpointState = midpointStates.get(edgeKey);

    if (!midpointState) {
        setMiddlePointMessage(
            `点${firstPoint.name}と点${secondPoint.name}の組には中点を設定できません。辺または立方体の対角線の両端を選んでください。`
        );
        return false;
    }

    const wasDisplayed = isMidpointDisplayed(midpointState.name);
    if (addMidpointEdge(edgeKey)) {
        renderMidpointDefinitions();
        rememberMidpointChanges();
    }

    setMiddlePointMessage(wasDisplayed
        ? `中点${midpointState.name}はすでに表示されています。`
        : `点${firstPoint.name}と点${secondPoint.name}の中点${midpointState.name}を表示しました。`
    );
    return true;
}

// 手動設定と復元で同じ図を作る。中心Oを共有する対角線も1本ずつ保持する。
function addMidpointEdge(edgeKey) {
    const state = midpointStates.get(edgeKey);
    if (!state || addedMidpointLines.has(edgeKey)) return false;

    const [start, end] = edgeKey.split("-");
    addedMidpointLines.set(edgeKey, createEdgeLine(start, end));
    showMidpointState(state);
    if (!getInitialPointNames(currentQuestion).includes(state.name) &&
        !addedMidpointDefinitions.has(state.name)) {
        addedMidpointDefinitions.set(state.name, {
            segmentName: start + end,
            pointName: state.name
        });
    }
    return true;
}

function restoreMidpointEdges(edgeKeys) {
    if (!Array.isArray(edgeKeys)) return;
    edgeKeys.forEach(addMidpointEdge);
    renderMidpointDefinitions();
}

function resetMidpointsForQuestion(question) {
    clearHighlight();
    clearSectionIntersections();
    clearQuestionPoints(true);
    addedMidpointDefinitions.clear();

    midpointStates.forEach(midpointState => {
        midpointState.created = false;
        midpointState.labelObject.visible = false;

        if (midpointState.pointObject) {
            midpointState.pointObject.visible = false;
        }
    });

    // 追加した補助線を削除する
    auxiliaryLines.forEach(line => {
        scene.remove(line);
        line.geometry.dispose();
        line.material.dispose();
    });

    auxiliaryLines.length = 0;

    // 中点を設定したときに引いた線を削除する
    addedMidpointLines.forEach(line => {
        scene.remove(line);
        line.geometry.dispose();
        line.material.dispose();
    });

    addedMidpointLines.clear();

    setMiddleMode(false);
    auxiliaryMode = false;
    selectedAuxiliaryPoints = [];
    auxiliaryLineButton.setAttribute("aria-pressed", "false");

    /* 問題の中点と、中心など初期表示を指定した点を表示する。 */
    getInitialPointNames(question).forEach(pointName => {
        const midpointState = midpointStatesByName.get(pointName);

        if (midpointState) {
            showMidpointState(midpointState);
        }
    });

    initializeQuestionPoints(question);
    cutAnimation.prepareForQuestion(question);
    setCuttingVisible(false);
    updateCuttingButtonState();
}

vertexPositions.forEach((position, name) => {
    createLabel(name, position);
    const point = createPoint(position);
    vertexPointObjects.set(name, point);
});
initializeMidpointStates();

const cutAnimation = new CutAnimation({
    scene, 
    cubeSize: SIZE,

    getPointPosition(name) {
        const vertexPosition = vertexPositions.get(name);
        if (vertexPosition) {
            return vertexPosition;
        }

        const midpointState = midpointStatesByName.get(name);
        return midpointState ? midpointState.position : null;
    }
});

function clearSectionIntersections() {
    questionPointStates.forEach(state => {
        state.section = false;
        if (state.manual) return;
        state.created = false;
        state.labelObject.visible = false;
        if (state.pointObject) state.pointObject.visible = false;
    });
    sectionMidpointNames.forEach(name => {
        const isGivenPoint = getInitialPointNames(currentQuestion).includes(name);
        if (isGivenPoint || addedMidpointDefinitions.has(name)) return;

        const midpointState = midpointStatesByName.get(name);
        midpointState.created = false;
        midpointState.labelObject.visible = false;
        midpointState.pointObject.visible = false;
    });
    sectionMidpointNames.clear();
    sectionMidpointDefinitions.clear();

    sectionIntersectionPoints.forEach(point => {
        scene.remove(point);
        point.geometry.dispose();
        point.material.dispose();
    });
    sectionIntersectionPoints.length = 0;
}

function showSectionIntersections() {
    clearSectionIntersections();

    cutAnimation.getSectionPoints().forEach(position => {
        const isVertex = [...vertexPositions.values()].some(vertex =>
            vertex.distanceToSquared(position) < 1e-12
        );
        if (isVertex) return;

        const questionPoint = [...questionPointStates.values()].find(state =>
            state.position.distanceToSquared(position) < 1e-12
        );
        if (questionPoint) {
            showQuestionPoint(questionPoint.name, false);
            return;
        }

        const midpointState = [...midpointStatesByName.values()].find(state =>
            state.position.distanceToSquared(position) < 1e-12
        );

        if (midpointState) {
            sectionMidpointNames.add(midpointState.name);
            sectionMidpointDefinitions.set(midpointState.name, {
                segmentName: midpointState.segmentName,
                pointName: midpointState.name
            });
            showMidpointState(midpointState);
            return;
        }

        // 問題6など、中点以外の位置で辺と交わる場合も点を表示する。
        const point = createPoint(position);
        sectionIntersectionPoints.push(point);
    });
}

function setCuttingVisible(visible) {
    const animationState = cutAnimation.getState();
    const canShow =
        isCurrentQuestionSolved() && animationState.status !== "empty";
    const shouldShow = Boolean(visible && canShow);

    cutAnimation.root.visible = shouldShow;
    frontCubeEdges.visible = shouldShow;
    lineThroughSectionMaterial.visible = shouldShow;
    cuttingButton.setAttribute("aria-pressed", String(shouldShow));
    cuttingButton.textContent = shouldShow
        ? "切断面を非表示にする"
        : "切断面を表示する";

    if (shouldShow) {
        clearHighlight();
        document.querySelectorAll(
            ".clickable-proof-point, .clickable-proof-edge, .clickable-proof-face"
        ).forEach(element => element.classList.remove("selected"));
        showSectionIntersections();
        if (
            animationState.status === "ready" ||
            animationState.status === "paused"
        ) {
            cutAnimation.play();
        }
    } else {
        clearSectionIntersections();
        if (animationState.status === "playing") {
            cutAnimation.pause();
        }
    }
    renderMidpointDefinitions();
}

middlePointButton.addEventListener("click", () => {
     if (auxiliaryMode) {
        auxiliaryMode = false;
        selectedAuxiliaryPoints = [];

        auxiliaryLineButton.setAttribute(
            "aria-pressed",
            "false"
        );
    }
    
    const nextMode = !middleMode;

    setMiddleMode(
        nextMode,
        nextMode
            ? "中点を作る辺または立方体の対角線の両端を選んでください。"
            : ""
    );
});

auxiliaryLineButton.addEventListener("click", () => {
    clearPointHighlight();
    auxiliaryMode = !auxiliaryMode;
    selectedAuxiliaryPoints = [];

    // 中点設定モードを解除する
    if (auxiliaryMode && middleMode) {
        setMiddleMode(false);
    }

    auxiliaryLineButton.setAttribute(
        "aria-pressed",
        String(auxiliaryMode)
    );

    setMiddlePointMessage( auxiliaryMode
        ? "補助線で結ぶ2点を選んでください。"
        : getDefaultMiddlePointMessage());
});

cuttingButton.addEventListener("click", () => {
    if (cuttingButton.disabled) return;
    const isVisible =
        cuttingButton.getAttribute("aria-pressed") === "true";
    setCuttingVisible(!isVisible);
});

function createEdgeLine(startName, endName) {
    const startPosition = vertexPositions.get(startName);
    const endPosition = vertexPositions.get(endName);
    return createConstructionSegment(startPosition, endPosition);
}

function createConstructionSegment(startPosition, endPosition) {
    const line = createAddedSegment(startPosition, endPosition);
    if (!line) return null;

    // 先に描いた線に半透明の切断面を重ね、奥に隠れる部分も薄く残す。
    const lineThroughSection = new THREE.Mesh(line.geometry, lineThroughSectionMaterial);
    lineThroughSection.renderOrder = 1.5;
    line.add(lineThroughSection);
    return line;
}

function createAddedSegment(startPosition, endPosition, color = 0x000000, radius = 0.07) {
    if (!startPosition || !endPosition) return null;
    const direction = endPosition.clone().sub(startPosition);
    const length = direction.length();
    if (length < 1e-6) return null;

    // WebGLの線幅制限に影響されないよう、細い円柱で太線を描く。
    const geometry = new THREE.CylinderGeometry(radius, radius, length, 12);
    const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        depthTest: true,
        depthWrite: false
    });
    const line = new THREE.Mesh(geometry, material);
    line.position.copy(startPosition).add(endPosition).multiplyScalar(0.5);
    line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    line.renderOrder = 3;
    scene.add(line);

    return line;
}


// 指定した2点を結ぶ線分を赤く表示する
function highlightEdge(startName, endName) {

    clearHighlight();
    if (questionPointStates.has(startName)) showQuestionPoint(startName);
    if (questionPointStates.has(endName)) showQuestionPoint(endName);

    const startPosition = getPointPosition(startName);
    const endPosition = getPointPosition(endName);

    if (!startPosition || !endPosition) return;

    highlightedEdge = createAddedSegment(startPosition, endPosition, 0xff0000, 0.08);
    if (highlightedEdge) highlightedEdge.renderOrder = 4;
}

// 指定した面を赤く表示する
function highlightFace(pointNames) {
    clearHighlight();

    const positions = pointNames.map(name =>
        getPointPosition(name)
    );

    if (positions.some(position => !position)) return;

    const cubeFaceIndex = cubeFacePointNames.findIndex(names =>
        pointNames.length === names.length && names.every(name => pointNames.includes(name))
    );
    if (cubeFaceIndex !== -1) {
        // 選択面の青い材質だけを置き換え、残り5面はそのまま表示する。
        cube.material[cubeFaceIndex] = cubeFaceHighlightMaterial;
        highlightedCubeFaceIndex = cubeFaceIndex;
        return;
    }

    // 立方体の表面以外の面は、元の6面を残して追加表示する。
    const geometry = new THREE.BufferGeometry();

    if (positions.length === 3) {
        geometry.setFromPoints(positions);
        geometry.setIndex([0, 1, 2]);
    } else if (positions.length === 4) {
        geometry.setFromPoints([
            positions[0],
            positions[1],
            positions[2],
            positions[0],
            positions[2],
            positions[3]
        ]);

        geometry.setIndex([0, 1, 2, 3, 4, 5]);
    } else {
        return;
    }

    const material = new THREE.MeshBasicMaterial({
        color: 0xff0000,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    highlightedFace = new THREE.Mesh(geometry, material);
    scene.add(highlightedFace);
}

// 頂点または中点の座標を取得する
function getPointPosition(name) {
    const questionPoint = questionPointStates.get(name);
    if (questionPoint?.created) return questionPoint.position;

    if (vertexPositions.has(name)) {
        return vertexPositions.get(name);
    }

    if (midpointStatesByName.has(name)) {
        const midpointState = midpointStatesByName.get(name);

        if (midpointState.labelObject.visible) {
            return midpointState.position;
        }
    }

    return null;
}

// 選択した2点を結ぶ補助線を作成する
function createAuxiliaryLine(firstPoint, secondPoint) {
    const startPosition = getPointPosition(firstPoint.name);
    const endPosition = getPointPosition(secondPoint.name);

    if (!startPosition || !endPosition) {
        setMiddlePointMessage(
            "選択した点の位置を取得できませんでした。"
        );
        return;
    }

    const line = createConstructionSegment(startPosition, endPosition);
    if (!line) {
        setMiddlePointMessage( "異なる2点を選んでください。"
        );
        return;
    }
    auxiliaryLines.push(line);

    setMiddlePointMessage(
        `点${firstPoint.name}と点${secondPoint.name}を補助線で結びました。`
    );
}

function clearAddedElements() {
    clearHighlight();
    setCuttingVisible(false);
    clearQuestionPoints();
    document.querySelectorAll(
        ".clickable-proof-point, .clickable-proof-edge, .clickable-proof-face"
    ).forEach(element => element.classList.remove("selected"));

    // 登録履歴に依存せず、初期表示の点以外は点本体とラベルを必ず消す。
    midpointStatesByName.forEach((midpointState, name) => {
        if (getInitialPointNames(currentQuestion).includes(name)) return;
        midpointState.created = false;
        midpointState.labelObject.visible = false;

        if (midpointState.pointObject) {
            midpointState.pointObject.visible = false;
        }
    });

    // 中点を作成したときに引いた線を削除する
    addedMidpointLines.forEach((line) => {
        scene.remove(line);
        line.geometry.dispose();
        line.material.dispose();
    });

    const hadMidpoints = addedMidpointLines.size > 0;
    addedMidpointLines.clear();
    addedMidpointDefinitions.clear();
    if (hadMidpoints) rememberMidpointChanges();
    renderMidpointDefinitions();

    // 自分で追加した補助線を削除する
    auxiliaryLines.forEach((line) => {
        scene.remove(line);
        line.geometry.dispose();
        line.material.dispose();
    });

    auxiliaryLines.length = 0;

    // 中点設定・補助線追加のモードを解除する
    setMiddleMode(false);
    auxiliaryMode = false;
    selectedAuxiliaryPoints = [];

    auxiliaryLineButton.setAttribute("aria-pressed", "false");

    setMiddlePointMessage( "追加した図形の要素をクリアしました。"
    );
}

allClearButton.addEventListener("click", () => {
    clearAddedElements();
});

window.addEventListener("resize", updateRendererSize);

// 表示領域自体のサイズ変更にも追従する
if (typeof ResizeObserver !== "undefined") {
    const rendererResizeObserver = new ResizeObserver(updateRendererSize);
    rendererResizeObserver.observe(canvasArea);
}

updateRendererSize();
animate();

