// Three.js 場景設置
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xfffccc);

// 取得 canvas 容器
const container = document.getElementById('canvas-container');
const containerWidth = container.clientWidth;
const containerHeight = container.clientHeight;

const camera = new THREE.PerspectiveCamera(
    75,
    containerWidth / containerHeight,
    0.1,
    1000
);
camera.position.set(0, 0, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(containerWidth, containerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

// OrbitControls 設置
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.autoRotate = false;
//controls.autoRotateSpeed = 2;

// 燈光設置
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(10, 10, 5);
scene.add(directionalLight);

// Raycaster 用於 Hover 檢測
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let model = null;

// 加載 GLB 模型
function loadGLBModel(path) {
    console.log('開始加載模型:', path);
    const loader = new THREE.GLTFLoader();

    loader.load(
        path,
        (gltf) => {
            console.log('✅ 模型加載成功!');
            model = gltf.scene;
            model.userData.name = 'Flowershop 模型';

            // 自動調整相機和模型位置
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());

            model.position.sub(center);

            const maxDim = Math.max(size.x, size.y, size.z);
            const distance = maxDim * 1;
            camera.position.set(70, 0, distance);
            camera.lookAt(0, 0, 0);
            controls.target.set(-90, 0, 0);
            controls.update();

            model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            scene.add(model);
            console.log('模型已添加到場景');
        },
        (progress) => {
            const percent = (progress.loaded / progress.total * 100).toFixed(0);
            console.log('加載進度:', percent + '%');
        },
        (error) => {
            console.error('❌ 模型加載失敗:', error);
        }
    );
}

// 初始化：加載模型
loadGLBModel('./flowershop_web.glb');
// Tooltip 相關
const tooltip = document.getElementById('tooltip');

function showTooltip(x, y, text) {
    tooltip.textContent = text;
    tooltip.style.display = 'block';
    tooltip.style.left = (x + 10) + 'px';
    tooltip.style.top = (y + 10) + 'px';
}

function hideTooltip() {
    tooltip.style.display = 'none';
}

// 滑鼠移動事件 - Hover 檢測
document.addEventListener('mousemove', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    if (model) {
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObject(model, true);

        if (intersects.length > 0) {
            showTooltip(event.clientX, event.clientY, '✨ ' + model.userData.name);
        } else {
            hideTooltip();
        }
    }
});

// 滑鼠離開窗口時隱藏 Tooltip
document.addEventListener('mouseleave', hideTooltip);

// 動畫循環
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();

// 視窗大小調整
window.addEventListener('resize', () => {
    const container = document.getElementById('canvas-container');
    const width = container.clientWidth;
    const height = container.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
});

console.log('✅ 應用已初始化');
