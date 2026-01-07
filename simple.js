// 極簡版 Three.js - 只加載模型
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a2a3e);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 2, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// OrbitControls（鎖定不旋轉、不縮放、不平移）
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.autoRotate = false;

controls.enableZoom = false;
controls.enablePan = false;
controls.enabled = false; // 完全鎖定

// 燈光
const light1 = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(light1);

const light2 = new THREE.DirectionalLight(0xffffff, 1);
light2.position.set(5, 10, 5);
scene.add(light2);

// 加載 GLB 模型
const loader = new THREE.GLTFLoader();
loader.load(
    './flowershop_web.glb',
    function (gltf) {
        const model = gltf.scene;

        // 自動調整模型位置和相機
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        const scaleFactor = 2.5; // 放大模型倍數
        model.scale.setScalar(scaleFactor);
        model.position.sub(center);
        model.rotation.z = Math.PI / 2; // Z 軸旋轉 90 度

        const maxSize = Math.max(size.x, size.y, size.z) * scaleFactor;
        const distance = maxSize * 2.2; // 調整攝影機距離
        camera.position.set(0, maxSize * 0.5, distance);
        camera.lookAt(0, 0, 0);

        scene.add(model);
        console.log('✅ 模型加載成功!');
    },
    function (xhr) {
        console.log((xhr.loaded / xhr.total * 100) + '% 已加載');
    },
    function (error) {
        console.error('❌ 模型加載失敗:', error);
    }
);

// 動畫
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();

// 視窗調整
window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
