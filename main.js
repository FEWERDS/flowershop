import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// ---------- three.js setup ----------
const canvas = document.getElementById('c');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xfff3d7);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
camera.position.set(0, 80, 220);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true
});
renderer.setPixelRatio(window.devicePixelRatio || 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0, 0);

// Limit vertical rotation (can't see bottom)
controls.maxPolarAngle = Math.PI / 2 - 0.05;

// Limit horizontal rotation (270 degrees total range: -135 to +135)
// 3 * PI / 4 = 135 degrees
controls.minAzimuthAngle = -3 * Math.PI / 4;
controls.maxAzimuthAngle = 3 * Math.PI / 4;

controls.update();

scene.add(new THREE.AmbientLight(0xffffff, 0.7));
const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
keyLight.position.set(120, 180, 140);
scene.add(keyLight);

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let model = null;

function fitCameraToObject(object) {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  object.position.sub(center); // center the model at origin

  const maxDim = Math.max(size.x, size.y, size.z);
  const distance = maxDim * 1.6;

  camera.position.set(distance * 0.8, distance * 0.6, distance);
  controls.target.set(0, 0, 0);
  controls.update();
}

function loadModel() {
  const loader = new GLTFLoader();
  loader.load(
    './flowershop_web.glb', // this is p code.
    (gltf) => {
      model = gltf.scene;
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      fitCameraToObject(model);
      scene.add(model);
      console.info('Model loaded');
    },
    undefined,
    (error) => {
      console.error('Failed to load GLB', error);
    }
  );
}

function resizeRenderer() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const needResize = canvas.width !== width || canvas.height !== height;
  if (needResize) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
}

function render() {
  requestAnimationFrame(render);
  resizeRenderer();
  controls.update();
  if (typeof animateParticles === 'function') animateParticles();
  renderer.render(scene, camera);
}



// ---------- Floral Particles ----------
function createPetalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');

  // Draw a petal shape
  ctx.beginPath();
  ctx.moveTo(16, 32);
  ctx.bezierCurveTo(4, 20, 0, 10, 16, 0);
  ctx.bezierCurveTo(32, 10, 28, 20, 16, 32);
  ctx.fillStyle = '#b03449ff'; // base pink
  ctx.fill();

  // Gradient overlay
  const grd = ctx.createLinearGradient(0, 0, 0, 32);
  grd.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
  grd.addColorStop(1, 'rgba(106, 25, 67, 0.6)');
  ctx.fillStyle = grd;
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

const petalCount = 150;
const petalGeometry = new THREE.BufferGeometry();
const petalPositions = new Float32Array(petalCount * 3);
const petalSpeeds = [];
const petalOffsets = [];

for (let i = 0; i < petalCount; i++) {
  // Random start positions
  petalPositions[i * 3] = (Math.random() - 0.5) * 400;     // x
  petalPositions[i * 3 + 1] = Math.random() * 200 + 50;    // y
  petalPositions[i * 3 + 2] = (Math.random() - 0.5) * 400; // z

  petalSpeeds.push(0.2 + Math.random() * 0.3);
  petalOffsets.push(Math.random() * Math.PI * 2);
}

petalGeometry.setAttribute('position', new THREE.BufferAttribute(petalPositions, 3));

const petalMaterial = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 3,
  map: createPetalTexture(),
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
  sizeAttenuation: true
});

const petalSystem = new THREE.Points(petalGeometry, petalMaterial);
scene.add(petalSystem);

function animateParticles() {
  const positions = petalGeometry.attributes.position.array;
  const time = Date.now() * 0.001;

  for (let i = 0; i < petalCount; i++) {
    // Move down
    positions[i * 3 + 1] -= petalSpeeds[i];

    // Horizontal sway
    positions[i * 3] += Math.sin(time + petalOffsets[i]) * 0.1;
    positions[i * 3 + 2] += Math.cos(time + petalOffsets[i] * 0.5) * 0.1;

    // Reset if too low
    if (positions[i * 3 + 1] < -50) {
      positions[i * 3 + 1] = 200;
      positions[i * 3] = (Math.random() - 0.5) * 400;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 400;
    }
  }
  petalGeometry.attributes.position.needsUpdate = true;

  // Rotate entire system slightly
  petalSystem.rotation.y += 0.001;
}



// ---------- UI: panels & menus ----------
const panels = {
  main: document.getElementById('panelMain'),
  about: document.getElementById('panelAbout'),
  product: document.getElementById('panelProduct'),
  news: document.getElementById('panelNews')
};

function switchPage(page) {
  Object.entries(panels).forEach(([key, el]) => {
    el.classList.toggle('show', key === page);
  });
}

const navButtons = document.querySelectorAll('.pill.nav[data-page]');
navButtons.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    navButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const page = btn.dataset.page || 'main';
    switchPage(page);

    // Trigger floral burst
    spawnFloralBurst(e.clientX, e.clientY);
  });
});

function spawnFloralBurst(x, y) {
  const flowers = ['🌸', '🌺', '🌹', '🌻', '🌼', '🌷'];
  const count = 12;

  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.textContent = flowers[Math.floor(Math.random() * flowers.length)];
    el.style.position = 'fixed';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.fontSize = Math.random() * 10 + 15 + 'px'; // 15-25px
    el.style.pointerEvents = 'none';
    el.style.userSelect = 'none';
    el.style.zIndex = '9999';
    document.body.appendChild(el);

    // Random destination
    const angle = Math.random() * Math.PI * 2;
    const velocity = Math.random() * 80 + 50; // distance
    const tx = Math.cos(angle) * velocity;
    const ty = Math.sin(angle) * velocity;

    const rotation = Math.random() * 360;

    const anim = el.animate([
      { transform: `translate(0, 0) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${tx}px, ${ty}px) rotate(${rotation}deg)`, opacity: 0 }
    ], {
      duration: Math.random() * 500 + 500, // 500-1000ms
      easing: 'cubic-bezier(0, .9, .57, 1)'
    });

    anim.onfinish = () => el.remove();
  }
}

// Canvas Water Splash
const canvasEl = document.getElementById('c');
if (canvasEl) {
  canvasEl.addEventListener('click', (e) => {
    spawnWaterSplash(e.clientX, e.clientY);
  });
}

// Mobile Nav Toggle
const navToggle = document.getElementById('navToggle');
const topbar = document.querySelector('.topbar');
if (navToggle && topbar) {
  navToggle.addEventListener('click', () => {
    topbar.classList.toggle('expanded');
  });
}

function spawnWaterSplash(x, y) {
  playWaterSound(); // Trigger sound

  const count = 30; // More particles
  for (let i = 0; i < count; i++) {
    const drop = document.createElement('div');
    drop.style.position = 'fixed';
    drop.style.left = x + 'px';
    drop.style.top = y + 'px';
    // Bigger size: 8px to 23px
    drop.style.width = Math.random() * 15 + 8 + 'px';
    drop.style.height = drop.style.width;
    drop.style.borderRadius = '50%';
    drop.style.background = `rgba(100, 200, 255, ${Math.random() * 0.4 + 0.6})`;
    drop.style.pointerEvents = 'none';
    drop.style.zIndex = '9999';
    drop.style.boxShadow = '0 2px 5px rgba(0,0,0,0.1)'; // Slight shadow for depth
    document.body.appendChild(drop);

    // Physics vars
    const angle = Math.random() * Math.PI * 2;
    // Wider spread
    const speed = Math.random() * 150 + 50;
    const tx = Math.cos(angle) * speed;
    let ty = Math.sin(angle) * speed;

    // Animate
    const anim = drop.animate([
      { transform: `translate(0, 0) scale(1)`, opacity: 1 },
      { transform: `translate(${tx}px, ${ty + 150}px) scale(0)`, opacity: 0 }
    ], {
      duration: Math.random() * 500 + 400,
      easing: 'cubic-bezier(0.25, 1, 0.5, 1)'
    });

    anim.onfinish = () => drop.remove();
  }
}

function playWaterSound() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  // "Water Drop" sound: Pitch bends UP (Minnaert resonance)
  osc.type = 'sine';
  osc.frequency.setValueAtTime(600, audioCtx.currentTime); // Start freq
  osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1); // End freq (chirp up)

  gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + 0.15);
}

// ---------- Audio Feedback ----------
let audioCtx = null;
function playClickSound() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(600, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.1); // drop pitch

  gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + 0.15);
}

// Global click sound listener
document.addEventListener('click', (e) => {
  if (e.target.closest('button') || e.target.closest('.card')) {
    playClickSound();
  }
});

// ---------- News Cycle Animation ----------
function startNewsCycle() {
  const stack = document.querySelector('.news-stack');
  if (!stack) return;
  const cards = stack.querySelectorAll('.infoCard');
  if (cards.length < 2) return;

  let currentIndex = 0;
  setInterval(() => {
    cards[currentIndex].classList.remove('active');
    currentIndex = (currentIndex + 1) % cards.length;
    cards[currentIndex].classList.add('active');
  }, 3000);
}
startNewsCycle();

// product button is handled via data-page nav

// ---------- product filters (index embedded panel) ----------
const productPanel = document.getElementById('panelProduct');
if (productPanel) {
  const buttons = productPanel.querySelectorAll('.zone-btn[data-filter]');
  const cards = Array.from(productPanel.querySelectorAll('.products .card'));

  const filters = {
    all: null,
    seasonal: ['Lilies in Light'],
    classic: ['Rose Reverie', 'Sunny Day', 'Daisy Dream'],
    gifts: ['Daisy Dream', 'Rose Reverie', 'Peony Blush', 'Lilies in Light']
  };

  function applyFilter(key) {
    const allowed = filters[key];
    cards.forEach((card) => {
      const name = card.getAttribute('data-name');
      const show = !allowed || allowed.includes(name);
      card.style.display = show ? '' : 'none';
    });
    buttons.forEach((b) => b.classList.toggle('active', b.dataset.filter === key));
  }

  buttons.forEach((btn) => btn.addEventListener('click', () => applyFilter(btn.dataset.filter)));
  // default view
  applyFilter('all');

  // ---------- add-to-cart (index embedded product) ----------
  function getCart() {
    try { return JSON.parse(localStorage.getItem('cartItems') || '[]'); } catch { return []; }
  }
  function saveCart(items) { localStorage.setItem('cartItems', JSON.stringify(items)); }

  // Unified function to update cart
  function updateCartItem(name, price, change) {
    let items = getCart();
    const existing = items.find(i => i.name === name);

    if (existing) {
      existing.qty += change;
      if (existing.qty <= 0) {
        items = items.filter(i => i.name !== name);
      }
    } else if (change > 0) {
      items.push({ name, price, qty: change });
    }

    saveCart(items);
    renderCartList();
    updateCardDisplays(); // sync main page cards
  }

  // Remove item completely
  function removeCartItem(name) {
    let items = getCart();
    items = items.filter(i => i.name !== name);
    saveCart(items);
    renderCartList();
    updateCardDisplays();
  }

  // Sync numbers on the product cards (Browse page)
  function updateCardDisplays() {
    const items = getCart();
    cards.forEach(card => {
      const name = card.getAttribute('data-name');
      const qtySpan = card.querySelector('.card-qty');
      if (!name || !qtySpan) return;

      const found = items.find(i => i.name === name);
      qtySpan.textContent = found ? found.qty : '0';
    });
  }

  // Updated Modal Render
  function renderCartList() {
    const container = document.getElementById('cartList');
    if (!container) return;

    let items = getCart();

    // Self-healing: Ensure all items have a valid price (lookup from DOM if missing)
    let needsSave = false;
    items = items.map(item => {
      if (!item.price) {
        // Try to find the product card on the page to retrieve the current price
        const card = document.querySelector(`.card[data-name="${item.name}"]`);
        if (card) {
          const priceEl = card.querySelector('.price');
          if (priceEl) {
            item.price = Number(priceEl.textContent.replace(/[^0-9.]/g, ''));
          } else {
            item.price = Number(card.getAttribute('data-price') || 0);
          }
          if (item.price) needsSave = true;
        }
      }
      return item;
    });

    if (needsSave) {
      saveCart(items);
    }

    if (items.length === 0) {
      container.innerHTML = `
        <div class="cart-empty-state" style="text-align:center; padding:40px; color:#888;">
          <p style="font-size:18px; margin-bottom:10px;">🛒</p>
          <p>Your cart is empty.</p>
        </div>`;
      return;
    }

    // Calculate total
    let total = 0;
    const rows = items.map(item => {
      const subtotal = item.price * item.qty;
      total += subtotal;
      return `
        <tr>
          <td>
            <div class="cart-item-name">${item.name}</div>
            <div class="cart-item-price">$${item.price} / unit</div>
          </td>
          <td>
            <div class="cart-controls-mini">
              <button class="cart-btn-mini minus" data-name="${item.name}" data-price="${item.price}">−</button>
              <div class="cart-qty-mini">${item.qty}</div>
              <button class="cart-btn-mini plus" data-name="${item.name}" data-price="${item.price}">+</button>
            </div>
          </td>
          <td style="text-align:right; font-weight:700; color:#555;">
            $${subtotal}
          </td>
          <td style="text-align:right;">
             <button class="cart-remove-btn" data-name="${item.name}">Remove</button>
          </td>
        </tr>
      `;
    }).join('');

    container.innerHTML = `
      <table class="cart-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Quantity</th>
            <th style="text-align:right">Subtotal</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
      <div class="cart-footer">
        <span class="cart-total-label">Total</span>
        <span class="cart-total-price">$${total}</span>
      </div>
    `;

    // Attach events for cart internal controls
    container.querySelectorAll('.cart-btn-mini.minus').forEach(btn => {
      btn.addEventListener('click', () => updateCartItem(btn.dataset.name, Number(btn.dataset.price), -1));
    });
    container.querySelectorAll('.cart-btn-mini.plus').forEach(btn => {
      btn.addEventListener('click', () => updateCartItem(btn.dataset.name, Number(btn.dataset.price), 1));
    });
    container.querySelectorAll('.cart-remove-btn').forEach(btn => {
      btn.addEventListener('click', () => removeCartItem(btn.dataset.name));
    });
  }

  // Attach click events on Product Cards (Main Page)
  cards.forEach(card => {
    const name = card.getAttribute('data-name');

    // Priority: Try to get price from visible text (user edits), fallback to data-attribute
    let price = 0;
    const priceEl = card.querySelector('.price');
    if (priceEl) {
      price = Number(priceEl.textContent.replace(/[^0-9.]/g, ''));
    }
    if (!price) {
      price = Number(card.getAttribute('data-price') || 0);
    }

    const minusBtn = card.querySelector('.minus');
    const plusBtn = card.querySelector('.plus');

    if (minusBtn) {
      minusBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        updateCartItem(name, price, -1);
      });
    }

    // Plus button
    if (plusBtn) {
      plusBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        updateCartItem(name, price, 1);
      });
    }
  });

  // render on open cart
  const btnCart = document.getElementById('btnCart');
  btnCart?.addEventListener('click', () => {
    renderCartList();
  });

  // initial sync
  updateCardDisplays();
}

// ---------- modals ----------
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('show');
}
function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('show');
}

const btnCart = document.getElementById('btnCart');
const btnLogin = document.getElementById('btnLogin');
btnCart?.addEventListener('click', () => openModal('cartModal'));
btnLogin?.addEventListener('click', () => openModal('loginModal'));

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-close');
    closeModal(target);
  });
});

// clicking outside modal closes it
['cartModal', 'loginModal'].forEach((id) => {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('show');
    }
  });
});

document.addEventListener('keyup', (e) => {
  if (e.key === 'Escape') {
    closeModal('cartModal');
    closeModal('loginModal');
  }
});

// ---------- init ----------
window.addEventListener('resize', resizeRenderer);


loadModel();
resizeRenderer();
render();
console.info('App booted');
