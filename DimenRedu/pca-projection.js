(async () => {
    const byId = id => document.getElementById(id);
    const status = byId('pcaProjectionStatus');
    const viewport = byId('pcaViewport');
    const demo = byId('pcaProjectionDemo');
    function loadScript(url) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = url;
            script.onload = resolve;
            script.onerror = reject;
            document.head.append(script);
        });
    }

    try {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js');
        await loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js');
    } catch {
        status.textContent = '3D 示範載入失敗。請確認網路連線後重新整理。';
        return;
    }
    const Three = window.THREE;

    let renderer;
    try {
        renderer = new Three.WebGLRenderer({ antialias: true });
    } catch {
        status.textContent = '此瀏覽器目前無法啟用 WebGL，請用支援 WebGL 的瀏覽器開啟 3D 示範。';
        return;
    }

    const { Vector3 } = Three;
    const origin = new Vector3();
    const scene = new Three.Scene();
    scene.background = new Three.Color('#101c2f');
    const orbitCamera = new Three.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
    const flatCamera = orbitCamera.clone();
    orbitCamera.position.set(8, 6, -3);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.setAttribute('aria-hidden', 'true');
    viewport.prepend(renderer.domElement);
    const orbit = new Three.OrbitControls(orbitCamera, renderer.domElement);
    orbit.enablePan = false;
    orbit.enableZoom = false;

    // Seeded samples from a tilted, flattened ellipsoid, then centered.
    const random = seededRandom(314);
    const tilt = new Three.Euler(0.58, -0.52, 0.64);
    const radii = new Vector3(4.2, 2.35, 0.86);
    const points = [];
    while (points.length < 48) {
        const point = new Vector3(2 * random() - 1, 2 * random() - 1, 2 * random() - 1);
        if (point.lengthSq() <= 1) {
            points.push(point.multiply(radii).applyEuler(tilt));
        }
    }
    const mean = points.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(points.length);
    points.forEach(point => point.sub(mean));

    const { eigenvectors } = runPCA(points.map(point => point.toArray()), 2);
    // Choose a consistent sign and remove residual numerical non-orthogonality.
    const [pc1, pc2] = eigenvectors.map(axis => {
        const dominant = axis.reduce((best, value) => Math.abs(value) > Math.abs(best) ? value : best, 0);
        return new Vector3(...axis).multiplyScalar(Math.sign(dominant)).normalize();
    });
    pc2.addScaledVector(pc1, -pc2.dot(pc1)).normalize();
    const pc3 = new Vector3().crossVectors(pc1, pc2).normalize();
    const totalSpread = points.reduce((sum, point) => sum + point.lengthSq(), 0);
    const bestLineRatio = points.reduce((sum, point) => sum + point.dot(pc1) ** 2, 0) / totalSpread;

    const blue = '#60a5fa';
    const amber = '#fbbf24';
    const pointTransform = new Three.Matrix4();
    const originals = new Three.InstancedMesh(
        new Three.SphereGeometry(0.071, 12, 8),
        new Three.MeshBasicMaterial({ color: blue }),
        points.length
    );
    const projected = new Three.InstancedMesh(
        new Three.OctahedronGeometry(0.086),
        new Three.MeshBasicMaterial({ color: amber }),
        points.length
    );
    scene.add(originals, projected);
    points.forEach((point, index) => originals.setMatrixAt(index, pointTransform.makeTranslation(...point.toArray())));
    originals.instanceMatrix.needsUpdate = true;

    function lineSegments(vertices, material) {
        const geometry = new Three.BufferGeometry().setFromPoints(vertices);
        const lines = new Three.LineSegments(geometry, material);
        scene.add(lines);
        return lines;
    }

    const featureAxes = [new Vector3(4.5, 0, 0), new Vector3(0, 4.5, 0), new Vector3(0, 0, 4.5)];
    const originalAxes = lineSegments(
        featureAxes.flatMap(axis => [axis.clone().negate(), axis]),
        new Three.LineBasicMaterial({ color: '#54708f', transparent: true, opacity: 0.62 })
    );

    const axisEnd = 4.9;
    const secondAxisEnd = 3.02;
    const targetAxis = lineSegments([origin, origin], new Three.LineBasicMaterial({ color: amber }));
    const secondAxis = lineSegments(
        [pc2.clone().multiplyScalar(-secondAxisEnd), pc2.clone().multiplyScalar(secondAxisEnd)],
        new Three.LineBasicMaterial({ color: amber, transparent: true, opacity: 0.76 })
    );
    const plane = new Three.Mesh(
        new Three.PlaneGeometry(9.4, 5.6),
        new Three.MeshBasicMaterial({
            color: '#699fe1', side: Three.DoubleSide, transparent: true, opacity: 0.15, depthWrite: false
        })
    );
    plane.add(new Three.LineSegments(
        new Three.EdgesGeometry(plane.geometry),
        new Three.LineBasicMaterial({ color: '#699fe1', transparent: true, opacity: 0.65 })
    ));
    plane.quaternion.setFromRotationMatrix(new Three.Matrix4().makeBasis(pc1, pc2, pc3));
    scene.add(plane);

    const drops = lineSegments(
        Array.from({ length: points.length * 2 }, () => origin),
        new Three.LineDashedMaterial({ color: '#becfe3', transparent: true, opacity: 0.44, dashSize: 0.09, gapSize: 0.1 })
    );
    const distances = new Three.BufferAttribute(new Float32Array(points.length * 2), 1);
    drops.geometry.setAttribute('lineDistance', distances);
    drops.frustumCulled = false;
    targetAxis.frustumCulled = false;

    const yaw = byId('pcaYaw');
    const pitch = byId('pcaPitch');
    const lineButton = byId('pcaModeLine');
    const planeButton = byId('pcaModePlane');
    const flatButton = byId('pcaFlatView');
    const direction = new Vector3();
    const flatUp = new Vector3();
    const labelEnd = new Vector3();
    const secondLabelEnd = pc2.clone().multiplyScalar(secondAxisEnd + 0.24);
    const featureLabels = ['pcaAxisX', 'pcaAxisY', 'pcaAxisZ'].map(byId);
    const firstLabel = byId('pcaAxisU');
    const secondLabel = byId('pcaAxisV');
    const spatialKeys = demo.querySelectorAll('.pca-source-key, .pca-line-key');
    const spatialDescription = viewport.getAttribute('aria-label');
    let isPlane = false;
    let isFlat = false;

    function placeLabel(element, point, camera) {
        const screen = point.clone().project(camera);
        element.style.left = `${(screen.x + 1) * 50}%`;
        element.style.top = `${(1 - screen.y) * 50}%`;
    }

    function render() {
        const camera = isFlat ? flatCamera : orbitCamera;
        renderer.render(scene, camera);
        featureAxes.forEach((axis, index) => placeLabel(featureLabels[index], axis.clone().multiplyScalar(1.065), camera));
        placeLabel(firstLabel, labelEnd, camera);
        placeLabel(secondLabel, secondLabelEnd, camera);
    }

    function resize() {
        const width = viewport.clientWidth;
        const height = viewport.clientHeight;
        if (!width || !height) return;
        const aspect = width / height;
        const halfHeight = Math.max(4.6, 6.0 / aspect);
        for (const camera of [orbitCamera, flatCamera]) {
            camera.left = -halfHeight * aspect;
            camera.right = halfHeight * aspect;
            camera.top = halfHeight;
            camera.bottom = -halfHeight;
            camera.updateProjectionMatrix();
        }
        renderer.setSize(width, height, false);
        render();
    }

    function updateProjection() {
        const azimuth = Three.MathUtils.degToRad(Number(yaw.value));
        const elevation = Three.MathUtils.degToRad(Number(pitch.value));
        const aligned = Number(pitch.value) === 0 && Number(yaw.value) % 180 === 0;
        const horizontal = pc1.clone().multiplyScalar(Math.cos(azimuth)).addScaledVector(pc2, Math.sin(azimuth));
        direction.copy(isPlane ? pc1 : horizontal.clone().multiplyScalar(Math.cos(elevation)).addScaledVector(pc3, Math.sin(elevation)));
        flatUp.copy(isPlane ? pc2 : pc3.clone().multiplyScalar(Math.cos(elevation)).addScaledVector(horizontal, -Math.sin(elevation)));

        const axisPositions = targetAxis.geometry.getAttribute('position');
        axisPositions.setXYZ(0, ...direction.clone().multiplyScalar(-axisEnd).toArray());
        axisPositions.setXYZ(1, ...direction.clone().multiplyScalar(axisEnd).toArray());
        axisPositions.needsUpdate = true;
        labelEnd.copy(direction).multiplyScalar(axisEnd + 0.28);

        const dropPositions = drops.geometry.getAttribute('position');
        let keptSpread = 0;
        points.forEach((point, index) => {
            const foot = direction.clone().multiplyScalar(point.dot(direction));
            if (isPlane) foot.addScaledVector(pc2, point.dot(pc2));
            keptSpread += foot.lengthSq();
            projected.setMatrixAt(index, pointTransform.makeTranslation(...foot.toArray()));
            dropPositions.setXYZ(index * 2, ...point.toArray());
            dropPositions.setXYZ(index * 2 + 1, ...foot.toArray());
            distances.setX(index * 2 + 1, point.distanceTo(foot));
        });
        projected.instanceMatrix.needsUpdate = true;
        dropPositions.needsUpdate = true;
        distances.needsUpdate = true;

        const retained = 100 * keptSpread / totalSpread;
        byId('pcaYawValue').value = `${yaw.value}°`;
        byId('pcaPitchValue').value = `${pitch.value}°`;
        byId('pcaVarianceValue').value = `${retained.toFixed(1)}%`;
        byId('pcaVarianceMeter').value = retained;
        byId('pcaProjectionHint').textContent = isPlane
            ? 'PC1 和 PC2 張成投影平面。留下兩個座標，捨去垂直平面的 PC3 座標。'
            : aligned
                ? '這條直線已與 PC1 重合，投影點沿直線散開的程度達到最大。'
                : `角度以 PC1 為基準。試著讓投影點更分散，或按「對準 PC1」查看一維上限 ${(100 * bestLineRatio).toFixed(1)}%。`;

        originals.visible = drops.visible = originalAxes.visible = !isFlat;
        plane.visible = secondAxis.visible = isPlane;
        featureLabels.forEach(label => { label.hidden = isFlat; });
        spatialKeys.forEach(key => { key.parentElement.hidden = isFlat; });
        firstLabel.textContent = isPlane || aligned ? 'PC1' : '投影方向';
        secondLabel.hidden = !isPlane;
        byId('pcaDirectionControls').hidden = isPlane;
        byId('pcaViewName').textContent = isFlat ? (isPlane ? '2D 投影結果' : '1D 投影結果') : '3D 空間';
        viewport.setAttribute('aria-label', isFlat
            ? (isPlane ? 'PC1 與 PC2 平面上的投影點。' : '投影直線上的投影點。')
            : spatialDescription);
        lineButton.setAttribute('aria-pressed', String(!isPlane));
        planeButton.setAttribute('aria-pressed', String(isPlane));
        flatButton.setAttribute('aria-pressed', String(isFlat));
        flatButton.textContent = isFlat ? '返回 3D 視角' : '只看投影結果';
        viewport.classList.toggle('is-flat', isFlat);
        orbit.enabled = !isFlat;

        flatCamera.position.crossVectors(direction, flatUp).multiplyScalar(14);
        flatCamera.up.copy(flatUp);
        flatCamera.lookAt(origin);
        render();
    }

    orbit.addEventListener('change', render);
    yaw.addEventListener('input', updateProjection);
    pitch.addEventListener('input', updateProjection);
    byId('pcaAlign').addEventListener('click', () => {
        yaw.value = pitch.value = 0;
        updateProjection();
    });
    lineButton.addEventListener('click', () => { isPlane = false; updateProjection(); });
    planeButton.addEventListener('click', () => { isPlane = true; updateProjection(); });
    flatButton.addEventListener('click', () => { isFlat = !isFlat; updateProjection(); });

    status.hidden = true;
    demo.hidden = false;
    resize();
    updateProjection();
    new ResizeObserver(resize).observe(viewport);
})();
