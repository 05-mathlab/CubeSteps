(function (global) {
    "use strict";

    const CUBE_EDGE_PAIRS = [
        ["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"],
        ["E", "F"], ["F", "G"], ["G", "H"], ["H", "E"],
        ["A", "E"], ["B", "F"], ["C", "G"], ["D", "H"],
    ];

    const EPSILON = 1e-6;

    function clamp(value, minimum, maximum) {
        return Math.min(Math.max(value, minimum), maximum);
    }

    function easeOutCubic(value) {
        return 1 - Math.pow(1 - value, 3);
    }

    /*
    立方体の切断平面を表示するアニメーション。
    geometry.js が所有する scene や点データを直接参照せず、コンストラクタで受け取ることでファイル間の依存を限定する。
     */
    class CutAnimation {
        constructor(options = {}) {
            if (!global.THREE) {
                throw new Error("CutAnimation の利用には Three.js が必要です。");
            }

            if (!options.scene || !options.scene.isScene) {
                throw new Error("CutAnimation に Three.js の scene を渡してください。");
            }

            if (typeof options.getPointPosition !== "function") {
                throw new Error(
                    "CutAnimation に getPointPosition(name) を渡してください。"
                );
            }

            this.scene = options.scene;
            this.getPointPosition = options.getPointPosition;
            this.cubeSize = options.cubeSize || 5;
            this.duration = options.duration || 1600;
            this.color = options.color === undefined
                ? 0xff6b35
                : options.color;

            this.root = new THREE.Group();
            this.root.name = "cut-animation";
            this.scene.add(this.root);

            this.cuttingPointNames = [];
            this.sectionPoints = [];
            this.planeNormal = null;
            this.sectionCenter = null;
            this.movingPlane = null;
            this.sectionMesh = null;
            this.sectionOutline = null;

            this.progress = 0;
            this.status = "empty";
            this.previousTimestamp = null;
        }

        /**
         * 問題データからアニメーションを準備する。
         */
        prepareForQuestion(question) {
            if (!question || !Array.isArray(question.cuttingPoints)) {
                this.clear();
                return false;
            }

            return this.setCuttingPoints(question.cuttingPoints);
        }

        /**
         * 切断平面を決める3点を設定し、表示物を生成する。
         */
        setCuttingPoints(pointNames) {
            if (!Array.isArray(pointNames) || pointNames.length !== 3) {
                throw new Error("切断平面を決める3点を指定してください。");
            }

            const points = pointNames.map(name => {
                const position = this.getPointPosition(name);

                if (!position || !position.isVector3) {
                    throw new Error(`点${name}の座標を取得できませんでした。`);
                }

                return position.clone();
            });

            const firstDirection = points[1].clone().sub(points[0]);
            const secondDirection = points[2].clone().sub(points[0]);
            const normal = firstDirection.cross(secondDirection);

            if (normal.lengthSq() < EPSILON * EPSILON) {
                throw new Error("指定された3点が一直線上にあるため、切断平面を作れません。");
            }

            normal.normalize();

            const sectionPoints = this.findSectionPoints(points[0], normal);

            if (sectionPoints.length < 3) {
                throw new Error("立方体と切断平面の交点を求められませんでした。");
            }

            const orderedSectionPoints = this.orderSectionPoints(
                sectionPoints,
                normal
            );

            this.clearVisuals();
            this.cuttingPointNames = [...pointNames];
            this.sectionPoints = orderedSectionPoints.map(point => point.clone());
            this.planeNormal = normal;
            this.sectionCenter = this.getCenter(orderedSectionPoints);

            this.createMovingPlane();
            this.createSection(orderedSectionPoints);

            this.progress = 0;
            this.previousTimestamp = null;
            this.status = "ready";
            this.applyProgress();
            this.emitStateChange();

            return true;
        }

        /**
         * geometry.js の描画ループから毎フレーム呼び出す。
         */
        update(timestamp) {
            if (this.status !== "playing") {
                return;
            }

            if (!Number.isFinite(timestamp)) {
                return;
            }

            if (this.previousTimestamp === null) {
                this.previousTimestamp = timestamp;
                return;
            }

            const elapsed = Math.min(timestamp - this.previousTimestamp, 100);
            this.previousTimestamp = timestamp;
            this.progress = clamp(
                this.progress + elapsed / this.duration,
                0,
                1
            );

            this.applyProgress();

            if (this.progress >= 1) {
                this.status = "finished";
                this.previousTimestamp = null;
                this.emitStateChange();
            }
        }

        play() {
            if (this.status === "empty") {
                return false;
            }

            if (this.status === "finished") {
                this.progress = 0;
                this.applyProgress();
            }

            if (
                global.matchMedia &&
                global.matchMedia("(prefers-reduced-motion: reduce)").matches
            ) {
                this.finish();
                return true;
            }

            this.status = "playing";
            this.previousTimestamp = null;
            this.emitStateChange();
            return true;
        }

        pause() {
            if (this.status !== "playing") {
                return false;
            }

            this.status = "paused";
            this.previousTimestamp = null;
            this.emitStateChange();
            return true;
        }

        reset() {
            if (this.status === "empty") {
                return false;
            }

            this.progress = 0;
            this.previousTimestamp = null;
            this.status = "ready";
            this.applyProgress();
            this.emitStateChange();
            return true;
        }

        finish() {
            if (this.status === "empty") {
                return false;
            }

            this.progress = 1;
            this.previousTimestamp = null;
            this.status = "finished";
            this.applyProgress();
            this.emitStateChange();
            return true;
        }

        clear() {
            this.clearVisuals();
            this.cuttingPointNames = [];
            this.planeNormal = null;
            this.sectionCenter = null;
            this.progress = 0;
            this.previousTimestamp = null;
            this.status = "empty";
            this.emitStateChange();
        }

        destroy() {
            this.clearVisuals();
            this.scene.remove(this.root);
            this.status = "empty";
        }

        getState() {
            return {
                status: this.status,
                progress: this.progress,
                cuttingPointNames: [...this.cuttingPointNames]
            };
        }

        getSectionPoints() {
            return this.sectionPoints.map(point => point.clone());
        }

        findSectionPoints(planePoint, planeNormal) {
            const sectionPoints = [];

            CUBE_EDGE_PAIRS.forEach(([startName, endName]) => {
                const start = this.getPointPosition(startName);
                const end = this.getPointPosition(endName);

                if (!start || !start.isVector3 || !end || !end.isVector3) {
                    throw new Error(
                        `立方体の辺${startName}${endName}の座標を取得できませんでした。`
                    );
                }

                const startDistance = planeNormal.dot(
                    start.clone().sub(planePoint)
                );
                const endDistance = planeNormal.dot(
                    end.clone().sub(planePoint)
                );

                if (
                    Math.abs(startDistance) < EPSILON &&
                    Math.abs(endDistance) < EPSILON
                ) {
                    this.addUniquePoint(sectionPoints, start);
                    this.addUniquePoint(sectionPoints, end);
                    return;
                }

                const denominator = startDistance - endDistance;

                if (Math.abs(denominator) < EPSILON) {
                    return;
                }

                const ratio = startDistance / denominator;

                if (ratio < -EPSILON || ratio > 1 + EPSILON) {
                    return;
                }

                const intersection = start.clone().lerp(
                    end,
                    clamp(ratio, 0, 1)
                );
                this.addUniquePoint(sectionPoints, intersection);
            });

            return sectionPoints;
        }

        addUniquePoint(points, candidate) {
            const alreadyExists = points.some(point => {
                return point.distanceToSquared(candidate) < EPSILON * EPSILON;
            });

            if (!alreadyExists) {
                points.push(candidate.clone());
            }
        }

        orderSectionPoints(points, normal) {
            const center = this.getCenter(points);
            const helperAxis = Math.abs(normal.y) < 0.9
                ? new THREE.Vector3(0, 1, 0)
                : new THREE.Vector3(1, 0, 0);
            const horizontalAxis = helperAxis
                .clone()
                .cross(normal)
                .normalize();
            const verticalAxis = normal
                .clone()
                .cross(horizontalAxis)
                .normalize();

            return [...points].sort((first, second) => {
                const firstFromCenter = first.clone().sub(center);
                const secondFromCenter = second.clone().sub(center);
                const firstAngle = Math.atan2(
                    firstFromCenter.dot(verticalAxis),
                    firstFromCenter.dot(horizontalAxis)
                );
                const secondAngle = Math.atan2(
                    secondFromCenter.dot(verticalAxis),
                    secondFromCenter.dot(horizontalAxis)
                );

                return firstAngle - secondAngle;
            });
        }

        getCenter(points) {
            const center = new THREE.Vector3();

            points.forEach(point => center.add(point));
            return center.multiplyScalar(1 / points.length);
        }

        createMovingPlane() {
            const geometry = new THREE.PlaneGeometry(
                this.cubeSize * 2,
                this.cubeSize * 2
            );
            const material = new THREE.MeshBasicMaterial({
                color: this.color,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.2,
                depthWrite: false
            });

            this.movingPlane = new THREE.Mesh(geometry, material);
            this.movingPlane.visible = false;
            this.movingPlane.name = "cutting-plane";
            this.movingPlane.renderOrder = 1;
            this.movingPlane.quaternion.setFromUnitVectors(
                new THREE.Vector3(0, 0, 1),
                this.planeNormal
            );
            this.root.add(this.movingPlane);
        }

        createSection(points) {
            const triangleVertices = [];

            points.forEach((point, index) => {
                const nextPoint = points[(index + 1) % points.length];

                triangleVertices.push(
                    this.sectionCenter.x,
                    this.sectionCenter.y,
                    this.sectionCenter.z,
                    point.x,
                    point.y,
                    point.z,
                    nextPoint.x,
                    nextPoint.y,
                    nextPoint.z
                );
            });

            const sectionGeometry = new THREE.BufferGeometry();
            sectionGeometry.setAttribute(
                "position",
                new THREE.Float32BufferAttribute(triangleVertices, 3)
            );
            sectionGeometry.computeVertexNormals();

            const sectionMaterial = new THREE.MeshBasicMaterial({
                color: this.color,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0,
                depthWrite: true,
                polygonOffset: true,
                polygonOffsetFactor: -1
            });

            this.sectionMesh = new THREE.Mesh(
                sectionGeometry,
                sectionMaterial
            );
            this.sectionMesh.name = "cut-section";
            this.sectionMesh.renderOrder = 2;

            const outlineGeometry = new THREE.BufferGeometry()
                .setFromPoints(points);
            const outlineMaterial = new THREE.LineBasicMaterial({
                color: 0x990000,
                transparent: true,
                opacity: 0,
                depthTest: false
            });

            this.sectionOutline = new THREE.LineLoop(
                outlineGeometry,
                outlineMaterial
            );
            this.sectionOutline.name = "cut-section-outline";
            this.sectionOutline.renderOrder = 3;

            this.root.add(this.sectionMesh, this.sectionOutline);
        }

        applyProgress() {
            if (!this.movingPlane || !this.sectionCenter) {
                return;
            }

            const easedProgress = easeOutCubic(this.progress);
            const startDistance = this.cubeSize * 1.5;

            this.movingPlane.position
                .copy(this.sectionCenter)
                .addScaledVector(
                    this.planeNormal,
                    startDistance * (1 - easedProgress)
                );

            const sectionProgress = clamp(
                (this.progress - 0.72) / 0.28,
                0,
                1
            );
            this.sectionMesh.material.opacity = 0.8 * sectionProgress;
            this.sectionOutline.material.opacity = sectionProgress;
            this.movingPlane.material.opacity =
                0.12 + 0.08 * (1 - sectionProgress);
        }

        clearVisuals() {
            [
                this.movingPlane,
                this.sectionMesh,
                this.sectionOutline
            ].forEach(object => {
                if (!object) {
                    return;
                }

                this.root.remove(object);

                if (object.geometry) {
                    object.geometry.dispose();
                }

                if (object.material) {
                    object.material.dispose();
                }
            });

            this.movingPlane = null;
            this.sectionMesh = null;
            this.sectionOutline = null;
            this.sectionPoints = [];
        }

        emitStateChange() {
            if (typeof global.CustomEvent !== "function") {
                return;
            }

            global.dispatchEvent(new CustomEvent(
                "cutanimationstatechange",
                { detail: this.getState() }
            ));
        }
    }

    global.CutAnimation = CutAnimation;
})(window);
