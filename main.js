import * as THREE from "https://unpkg.com/three@latest/build/three.module.js";
import { OrbitControls } from "https://unpkg.com/three@latest/examples/jsm/controls/OrbitControls.js";

const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: "default",
  failIfMajorPerformanceCaveat: false,
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.domElement.style.touchAction = "none";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0f14);
scene.fog = new THREE.Fog(0x0b0f14, 4.5, 12);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  40
);
camera.position.set(2.4, 2.2, 2.6);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.mouseButtons = {
  LEFT: THREE.MOUSE.PAN,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.ROTATE,
};
controls.minDistance = 1.8;
controls.maxDistance = 6;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minPolarAngle = Math.PI * 0.22;
controls.target.set(0, 0.05, 0);
controls.update();

const hemiLight = new THREE.HemisphereLight(0xe6f0ff, 0x10131a, 0.7);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
keyLight.position.set(2.4, 3.6, 1.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 12;
keyLight.shadow.camera.left = -4;
keyLight.shadow.camera.right = 4;
keyLight.shadow.camera.top = 4;
keyLight.shadow.camera.bottom = -4;
scene.add(keyLight);

const fillLight = new THREE.PointLight(0x7aa0ff, 0.35, 6);
fillLight.position.set(-2.2, 2, -1.6);
scene.add(fillLight);

const TABLE = {
  playLength: 2.2,
  playWidth: 1.1,
  railWidth: 0.09,
  railHeight: 0.07,
  bedHeight: 0.04,
  baseHeight: 0.18,
  legHeight: 0.48,
};

const BALL_RADIUS = 0.03;
const POCKET_RADIUS = 0.065;
const MAX_SHOT_SPEED = 4.5;
const FRICTION = 0.9;
const RESTITUTION = 0.92;
const CUSHION_RESTITUTION = 0.86;
const STOP_EPS = 0.02;

const surfaceY = 0;
const playBounds = {
  x: TABLE.playLength / 2 - BALL_RADIUS,
  z: TABLE.playWidth / 2 - BALL_RADIUS,
};

const powerFill = document.getElementById("power-fill");
const statusEl = document.getElementById("status");
const ballCountEl = document.getElementById("ball-count");

const textureAnisotropy = renderer.capabilities.getMaxAnisotropy();

function createFeltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1f6b3c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  for (let i = 0; i < 5000; i += 1) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const size = Math.random() * 1.5;
    ctx.fillRect(x, y, size, size);
  }
  ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
  for (let i = 0; i < 2800; i += 1) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    ctx.fillRect(x, y, 1, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  texture.anisotropy = textureAnisotropy;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createWoodTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, "#5a3821");
  gradient.addColorStop(0.5, "#7b4b2a");
  gradient.addColorStop(1, "#3c2414");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  for (let i = 0; i < 40; i += 1) {
    const y = (i / 40) * canvas.height;
    ctx.beginPath();
    ctx.moveTo(0, y + Math.random() * 6);
    ctx.bezierCurveTo(
      canvas.width * 0.25,
      y + Math.random() * 12,
      canvas.width * 0.75,
      y + Math.random() * 12,
      canvas.width,
      y + Math.random() * 6
    );
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.2, 1.2);
  texture.anisotropy = textureAnisotropy;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createBallTexture(number, color, stripe) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#fdfdfd";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (stripe) {
    ctx.fillStyle = color;
    ctx.fillRect(0, canvas.height * 0.35, canvas.width, canvas.height * 0.3);
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(
      canvas.width / 2,
      canvas.height / 2,
      canvas.width / 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.fillStyle = "#fdfdfd";
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 52, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(0,0,0,0.15)";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#1b1b1b";
  ctx.font = "bold 64px 'Arial'";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(number), canvas.width / 2, canvas.height / 2 + 6);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = textureAnisotropy;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const feltTexture = createFeltTexture();
const woodTexture = createWoodTexture();

const feltMaterial = new THREE.MeshStandardMaterial({
  map: feltTexture,
  roughness: 0.9,
  metalness: 0.0,
});

const woodMaterial = new THREE.MeshStandardMaterial({
  map: woodTexture,
  roughness: 0.45,
  metalness: 0.05,
});

const railMaterial = new THREE.MeshStandardMaterial({
  map: woodTexture,
  roughness: 0.4,
  metalness: 0.08,
});

const tableGroup = new THREE.Group();
scene.add(tableGroup);

const totalLength = TABLE.playLength + TABLE.railWidth * 2;
const totalWidth = TABLE.playWidth + TABLE.railWidth * 2;

const baseGeometry = new THREE.BoxGeometry(
  totalLength,
  TABLE.baseHeight,
  totalWidth
);
const baseMesh = new THREE.Mesh(baseGeometry, woodMaterial);
baseMesh.position.y = surfaceY - TABLE.bedHeight - TABLE.baseHeight / 2;
baseMesh.castShadow = true;
baseMesh.receiveShadow = true;
tableGroup.add(baseMesh);

const feltGeometry = new THREE.BoxGeometry(
  TABLE.playLength,
  TABLE.bedHeight,
  TABLE.playWidth
);
const feltMesh = new THREE.Mesh(feltGeometry, feltMaterial);
feltMesh.position.y = surfaceY - TABLE.bedHeight / 2;
feltMesh.receiveShadow = true;
tableGroup.add(feltMesh);

const railLongGeometry = new THREE.BoxGeometry(
  TABLE.playLength + TABLE.railWidth * 2,
  TABLE.railHeight,
  TABLE.railWidth
);
const railShortGeometry = new THREE.BoxGeometry(
  TABLE.railWidth,
  TABLE.railHeight,
  TABLE.playWidth
);

const railY = surfaceY + TABLE.railHeight / 2;
const railOffsetZ = TABLE.playWidth / 2 + TABLE.railWidth / 2;
const railOffsetX = TABLE.playLength / 2 + TABLE.railWidth / 2;

const railNorth = new THREE.Mesh(railLongGeometry, railMaterial);
railNorth.position.set(0, railY, railOffsetZ);
railNorth.castShadow = true;
railNorth.receiveShadow = true;
tableGroup.add(railNorth);

const railSouth = new THREE.Mesh(railLongGeometry, railMaterial);
railSouth.position.set(0, railY, -railOffsetZ);
railSouth.castShadow = true;
railSouth.receiveShadow = true;
tableGroup.add(railSouth);

const railEast = new THREE.Mesh(railShortGeometry, railMaterial);
railEast.position.set(railOffsetX, railY, 0);
railEast.castShadow = true;
railEast.receiveShadow = true;
tableGroup.add(railEast);

const railWest = new THREE.Mesh(railShortGeometry, railMaterial);
railWest.position.set(-railOffsetX, railY, 0);
railWest.castShadow = true;
railWest.receiveShadow = true;
tableGroup.add(railWest);

const pocketMaterial = new THREE.MeshStandardMaterial({
  color: 0x050608,
  roughness: 0.85,
  metalness: 0.2,
});

const pockets = [];
const pocketPositions = [
  [TABLE.playLength / 2, TABLE.playWidth / 2],
  [TABLE.playLength / 2, -TABLE.playWidth / 2],
  [-TABLE.playLength / 2, TABLE.playWidth / 2],
  [-TABLE.playLength / 2, -TABLE.playWidth / 2],
  [0, TABLE.playWidth / 2],
  [0, -TABLE.playWidth / 2],
];

for (const [x, z] of pocketPositions) {
  const pocketGeometry = new THREE.CylinderGeometry(
    POCKET_RADIUS,
    POCKET_RADIUS,
    0.04,
    32
  );
  const pocketMesh = new THREE.Mesh(pocketGeometry, pocketMaterial);
  pocketMesh.position.set(x, surfaceY - 0.03, z);
  pocketMesh.receiveShadow = true;
  tableGroup.add(pocketMesh);
  pockets.push(new THREE.Vector3(x, surfaceY, z));
}

const legGeometry = new THREE.CylinderGeometry(0.08, 0.11, TABLE.legHeight, 24);
const legPositions = [
  [totalLength / 2 - 0.18, -totalWidth / 2 + 0.18],
  [totalLength / 2 - 0.18, totalWidth / 2 - 0.18],
  [-totalLength / 2 + 0.18, -totalWidth / 2 + 0.18],
  [-totalLength / 2 + 0.18, totalWidth / 2 - 0.18],
];

for (const [x, z] of legPositions) {
  const leg = new THREE.Mesh(legGeometry, woodMaterial);
  leg.position.set(
    x,
    surfaceY - TABLE.bedHeight - TABLE.baseHeight - TABLE.legHeight / 2,
    z
  );
  leg.castShadow = true;
  leg.receiveShadow = true;
  tableGroup.add(leg);
}

const floorGeometry = new THREE.PlaneGeometry(20, 20);
const floorMaterial = new THREE.MeshStandardMaterial({
  color: 0x0c0f14,
  roughness: 0.95,
  metalness: 0,
});
const floor = new THREE.Mesh(floorGeometry, floorMaterial);
floor.rotation.x = -Math.PI / 2;
floor.position.y =
  surfaceY - TABLE.bedHeight - TABLE.baseHeight - TABLE.legHeight;
floor.receiveShadow = true;
scene.add(floor);

const BALL_SET = [
  { number: 1, color: "#f6c445", stripe: false },
  { number: 2, color: "#2474ff", stripe: false },
  { number: 3, color: "#ef4b4b", stripe: false },
  { number: 4, color: "#6a4cff", stripe: false },
  { number: 5, color: "#ff8c2a", stripe: false },
  { number: 6, color: "#36c96c", stripe: false },
  { number: 7, color: "#8b2f2f", stripe: false },
  { number: 8, color: "#1c1c1c", stripe: false },
  { number: 9, color: "#f6c445", stripe: true },
  { number: 10, color: "#2474ff", stripe: true },
  { number: 11, color: "#ef4b4b", stripe: true },
  { number: 12, color: "#6a4cff", stripe: true },
  { number: 13, color: "#ff8c2a", stripe: true },
  { number: 14, color: "#36c96c", stripe: true },
  { number: 15, color: "#8b2f2f", stripe: true },
];

const balls = [];

function createBall({ number, color, stripe, isCue }) {
  const geometry = new THREE.SphereGeometry(BALL_RADIUS, 40, 40);
  let material;
  if (isCue) {
    material = new THREE.MeshPhysicalMaterial({
      color: 0xfdfdfd,
      roughness: 0.22,
      metalness: 0.0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
  } else {
    const texture = createBallTexture(number, color, stripe);
    material = new THREE.MeshPhysicalMaterial({
      map: texture,
      roughness: 0.22,
      metalness: 0.0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    });
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.position.y = BALL_RADIUS;
  scene.add(mesh);
  const ball = {
    mesh,
    velocity: new THREE.Vector3(),
    number,
    inPocket: false,
    isCue: Boolean(isCue),
    sinkTime: 0,
  };
  balls.push(ball);
  return ball;
}

const cueBall = createBall({ number: 0, color: "#ffffff", isCue: true });
cueBall.mesh.position.set(-0.75, BALL_RADIUS, 0);

const rackStartX = 0.55;
const rackGap = BALL_RADIUS * 2.05;
let ballIndex = 0;

for (let row = 0; row < 5; row += 1) {
  for (let col = 0; col <= row; col += 1) {
    const ballInfo = BALL_SET[ballIndex];
    if (!ballInfo) {
      continue;
    }
    const ball = createBall(ballInfo);
    const x = rackStartX + row * rackGap;
    const z = (col - row / 2) * rackGap * 1.02;
    ball.mesh.position.set(x, BALL_RADIUS, z);
    ballIndex += 1;
  }
}

const aimMaterial = new THREE.LineDashedMaterial({
  color: 0x82d2ff,
  dashSize: 0.08,
  gapSize: 0.06,
  linewidth: 1,
});
const aimGeometry = new THREE.BufferGeometry();
const aimPositions = new Float32Array(6);
aimGeometry.setAttribute("position", new THREE.BufferAttribute(aimPositions, 3));
const aimLine = new THREE.Line(aimGeometry, aimMaterial);
aimLine.visible = false;
scene.add(aimLine);

const cueGeometry = new THREE.CylinderGeometry(0.01, 0.014, 1.15, 14);
const cueMaterial = new THREE.MeshStandardMaterial({
  color: 0xcbb38a,
  roughness: 0.4,
  metalness: 0.1,
});
const cueStick = new THREE.Mesh(cueGeometry, cueMaterial);
cueStick.castShadow = true;
cueStick.visible = false;
scene.add(cueStick);

let isAiming = false;
let aimPower = 0;
const aimDirection = new THREE.Vector3(1, 0, 0);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

let cueBallNeedsReset = false;

function getPointerPoint(event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = new THREE.Vector3();
  const intersect = raycaster.ray.intersectPlane(tablePlane, hit);
  return intersect ? hit : null;
}

function updateAim(point) {
  const cuePos = cueBall.mesh.position;
  const dir = new THREE.Vector3().subVectors(point, cuePos);
  dir.y = 0;
  const distance = dir.length();
  if (distance < 0.001) {
    return;
  }
  aimDirection.copy(dir.normalize());
  const maxDrag = 0.6;
  aimPower = Math.min(1, Math.max(0, (distance - BALL_RADIUS) / maxDrag));
}

function updateAimVisuals() {
  if (!isAiming) {
    aimLine.visible = false;
    cueStick.visible = false;
    powerFill.style.width = "0%";
    return;
  }

  const cuePos = cueBall.mesh.position;
  const lineEnd = cuePos
    .clone()
    .addScaledVector(aimDirection, 0.7 + aimPower * 0.6);

  aimPositions[0] = cuePos.x;
  aimPositions[1] = cuePos.y;
  aimPositions[2] = cuePos.z;
  aimPositions[3] = lineEnd.x;
  aimPositions[4] = lineEnd.y;
  aimPositions[5] = lineEnd.z;
  aimGeometry.attributes.position.needsUpdate = true;
  aimLine.computeLineDistances();
  aimLine.visible = true;

  const cueOffset = 0.45 + aimPower * 0.25;
  const cueDir = aimDirection.clone().multiplyScalar(-1);
  cueStick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cueDir);
  cueStick.position
    .copy(cuePos)
    .addScaledVector(aimDirection, -cueOffset);
  cueStick.position.y = BALL_RADIUS + 0.02;
  cueStick.visible = true;

  powerFill.style.width = `${Math.round(aimPower * 100)}%`;
}

function isTableStable() {
  return balls.every(
    (ball) => ball.inPocket || ball.velocity.lengthSq() < STOP_EPS * STOP_EPS
  );
}

function sinkBall(ball) {
  ball.inPocket = true;
  ball.sinkTime = 0;
  ball.velocity.set(0, 0, 0);
  if (ball.isCue) {
    cueBallNeedsReset = true;
  }
}

function resetCueBall() {
  cueBall.inPocket = false;
  cueBall.sinkTime = 0;
  cueBall.mesh.visible = true;
  cueBall.mesh.position.set(-0.75, BALL_RADIUS, 0);
  cueBall.velocity.set(0, 0, 0);
  cueBallNeedsReset = false;
}

function resolveBallCollisions() {
  for (let i = 0; i < balls.length; i += 1) {
    const ballA = balls[i];
    if (ballA.inPocket) {
      continue;
    }
    for (let j = i + 1; j < balls.length; j += 1) {
      const ballB = balls[j];
      if (ballB.inPocket) {
        continue;
      }
      const delta = new THREE.Vector3().subVectors(
        ballB.mesh.position,
        ballA.mesh.position
      );
      delta.y = 0;
      const distance = delta.length();
      const minDistance = BALL_RADIUS * 2;
      if (distance > 0 && distance < minDistance) {
        const normal = delta.divideScalar(distance);
        const overlap = minDistance - distance;
        ballA.mesh.position.addScaledVector(normal, -overlap / 2);
        ballB.mesh.position.addScaledVector(normal, overlap / 2);

        const relativeVelocity = new THREE.Vector3().subVectors(
          ballB.velocity,
          ballA.velocity
        );
        const separatingSpeed = relativeVelocity.dot(normal);
        if (separatingSpeed < 0) {
          const impulse =
            (-(1 + RESTITUTION) * separatingSpeed) / 2;
          ballA.velocity.addScaledVector(normal, -impulse);
          ballB.velocity.addScaledVector(normal, impulse);
        }
      }
    }
  }
}

function updatePhysics(deltaTime) {
  for (const ball of balls) {
    if (ball.inPocket) {
      ball.sinkTime += deltaTime;
      ball.mesh.position.y = Math.max(
        -0.2,
        BALL_RADIUS - ball.sinkTime * 0.25
      );
      if (ball.sinkTime > 0.6) {
        ball.mesh.visible = false;
      }
      continue;
    }

    ball.mesh.position.addScaledVector(ball.velocity, deltaTime);
    ball.mesh.position.y = BALL_RADIUS;

    const speed = ball.velocity.length();
    if (speed > 0) {
      const newSpeed = Math.max(0, speed - FRICTION * deltaTime);
      if (newSpeed < STOP_EPS) {
        ball.velocity.set(0, 0, 0);
      } else {
        ball.velocity.multiplyScalar(newSpeed / speed);
      }
    }

    for (const pocket of pockets) {
      const dx = ball.mesh.position.x - pocket.x;
      const dz = ball.mesh.position.z - pocket.z;
      const dist = Math.hypot(dx, dz);
      if (dist < POCKET_RADIUS - BALL_RADIUS * 0.25) {
        sinkBall(ball);
        break;
      }
    }

    if (ball.inPocket) {
      continue;
    }

    if (Math.abs(ball.mesh.position.x) > playBounds.x) {
      ball.mesh.position.x = Math.sign(ball.mesh.position.x) * playBounds.x;
      ball.velocity.x *= -CUSHION_RESTITUTION;
    }
    if (Math.abs(ball.mesh.position.z) > playBounds.z) {
      ball.mesh.position.z = Math.sign(ball.mesh.position.z) * playBounds.z;
      ball.velocity.z *= -CUSHION_RESTITUTION;
    }
  }

  resolveBallCollisions();

  if (cueBallNeedsReset && isTableStable()) {
    resetCueBall();
  }
}

function updateUI() {
  const remaining = balls.filter(
    (ball) => !ball.isCue && !ball.inPocket
  ).length;
  ballCountEl.textContent = `Object balls remaining: ${remaining}`;

  if (isAiming) {
    statusEl.textContent = "Release to shoot";
  } else if (cueBallNeedsReset) {
    statusEl.textContent = "Cue ball pocketed. Resetting.";
  } else if (isTableStable()) {
    statusEl.textContent = "Drag from the cue ball to shoot";
  } else {
    statusEl.textContent = "Balls in motion...";
  }
}

renderer.domElement.addEventListener(
  "pointerdown",
  (event) => {
    if (event.button !== 0) {
      return;
    }
    if (!isTableStable()) {
      return;
    }
    if (cueBallNeedsReset || cueBall.inPocket) {
      return;
    }
    const point = getPointerPoint(event);
    if (!point) {
      return;
    }
    const cuePos = cueBall.mesh.position;
    const planarDistance = Math.hypot(
      point.x - cuePos.x,
      point.z - cuePos.z
    );
    if (planarDistance > 0.18) {
      return;
    }
    isAiming = true;
    controls.enabled = false;
    updateAim(point);
    updateAimVisuals();
    event.preventDefault();
    event.stopPropagation();
  },
  { capture: true }
);

window.addEventListener("pointermove", (event) => {
  if (!isAiming) {
    return;
  }
  const point = getPointerPoint(event);
  if (!point) {
    return;
  }
  updateAim(point);
  updateAimVisuals();
});

window.addEventListener("pointerup", (event) => {
  if (!isAiming) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  isAiming = false;
  controls.enabled = true;

  if (aimPower > 0.02) {
    const shotSpeed = aimPower * MAX_SHOT_SPEED;
    cueBall.velocity.addScaledVector(aimDirection, shotSpeed);
  }
  aimPower = 0;
  updateAimVisuals();
});

renderer.domElement.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let animationFrameId = 0;

function isPageVisible() {
  return document.visibilityState === "visible";
}

function animate() {
  animationFrameId = 0;
  if (!isPageVisible()) {
    return;
  }
  const deltaTime = Math.min(clock.getDelta(), 0.033);
  updatePhysics(deltaTime);
  updateUI();
  if (!isAiming) {
    controls.update();
  }
  renderer.render(scene, camera);
  animationFrameId = requestAnimationFrame(animate);
}

function resumeLoop() {
  if (!animationFrameId && isPageVisible()) {
    clock.getDelta();
    animationFrameId = requestAnimationFrame(animate);
  }
}

document.addEventListener("visibilitychange", () => {
  if (isPageVisible()) {
    resumeLoop();
    return;
  }
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
  }
});

renderer.domElement.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
  }
});

renderer.domElement.addEventListener("webglcontextrestored", () => {
  resumeLoop();
});

updateUI();
resumeLoop();
