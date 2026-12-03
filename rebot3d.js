/* ── REBOT EM 3D ──
   O modelo do robô (o mesmo do rebot.spinup.fail) com a vista explodida: a barra embaixo
   monta e desmonta o robô. Arrastar no desenho gira o robô. Este arquivo só é carregado
   na página do REBOT (o script.js o importa quando o projeto abre).

   Os materiais e as direções em que cada peça se afasta seguem o site original:
   cada peça tem três deslocamentos (r = para os lados, v = na vertical, s = espalhar)
   e peças maiores saem um pouco depois das menores. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const comeca = (nome, ...prefixos) => prefixos.some(p => nome.startsWith(p));

// textura de fibra de carbono (quadradinhos com degradê), desenhada num canvas
function texturaCarbono() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#0a0b0d';
  g.fillRect(0, 0, 128, 128);
  for (let l = 0; l < 8; l++) for (let k = 0; k < 8; k++) {
    const par = (k + l) % 2 === 0;
    const grad = g.createLinearGradient(k * 16, l * 16, par ? k * 16 + 16 : k * 16, par ? l * 16 : l * 16 + 16);
    grad.addColorStop(0, '#22252a'); grad.addColorStop(0.5, '#0c0d0f'); grad.addColorStop(1, '#1d2025');
    g.fillStyle = grad;
    g.fillRect(k * 16 + 1, l * 16 + 1, 14, 14);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const carbono = texturaCarbono();
const MATERIAIS = {
  carbon: () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: carbono, bumpMap: carbono, bumpScale: 1.2, metalness: 0.2, roughness: 0.55 }),
  body: () => new THREE.MeshStandardMaterial({ color: 0x5a5e65, roughness: 0.88, metalness: 0 }),
  tpu: () => new THREE.MeshStandardMaterial({ color: 0xc3141c, roughness: 0.88, metalness: 0 }),
  tpu2: () => new THREE.MeshStandardMaterial({ color: 0xe5161c, roughness: 0.85, metalness: 0 }),
  rubber: () => new THREE.MeshStandardMaterial({ color: 0xa8121a, roughness: 0.93, metalness: 0 }),
  rim: () => new THREE.MeshStandardMaterial({ color: 0xd3161e, roughness: 0.7, metalness: 0.05 }),
  alu: () => new THREE.MeshStandardMaterial({ color: 0xc9cdd6, roughness: 0.55, metalness: 1 }),
  steel: () => new THREE.MeshStandardMaterial({ color: 0x8b9099, roughness: 0.5, metalness: 1 }),
  hardox: () => new THREE.MeshStandardMaterial({ color: 0x6d737c, roughness: 0.6, metalness: 0.9 }),
  chrome: () => new THREE.MeshStandardMaterial({ color: 0xe3e6ea, roughness: 0.28, metalness: 1 }),
  anod: () => new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5, metalness: 0.85 }),
  motor: () => new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.45, metalness: 0.85 }),
  vyta: () => new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.82, metalness: 0 }),
  elec: () => new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.75, metalness: 0.15 }),
  batt: () => new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.8, metalness: 0.05 })
};
function materialDe(n) {
  return comeca(n, 'ChevronChassis') ? 'body'
    : comeca(n, 'WheelProtection', 'MirrorWheelProtection') ? 'tpu'
    : comeca(n, 'Ratcheted') ? 'tpu2'
    : comeca(n, 'TopPannel', 'MotorHolderPannel', '1xV2BottomPannel', '6xAxisSupport', '6xDriveSupport') ? 'carbon'
    : comeca(n, 'AluminiumStandoff') ? 'alu'
    : comeca(n, 'GanchoUnidente') ? 'hardox'
    : comeca(n, 'WeaponWheel') ? 'vyta'
    : comeca(n, 'TangentialDrivenPulley') ? 'anod'
    : comeca(n, 'Rolamento', 'WeaponNeedle', 'WeaponMainBearing', 'DriveBearing') ? 'chrome'
    : comeca(n, 'EixoArmaCabeca', 'hex_thin', 'socket_head', 'DriveNut') ? 'steel'
    : comeca(n, 'WeaponMotor', 'invertediFlight') ? 'motor'
    : comeca(n, 'RubberWheel') ? 'rubber'
    : comeca(n, 'SimpleWheelHub') ? 'rim'
    : comeca(n, 'Battery') ? 'batt' : 'elec';
}
// fibra de carbono: coordenadas de textura projetadas pela face dominante de cada triângulo
function uvPlano(geo, escala) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (az >= ax && az >= ay) { u = p.getX(i); v = p.getY(i); }
    else if (ay >= ax) { u = p.getX(i); v = p.getZ(i); }
    else { u = p.getY(i); v = p.getZ(i); }
    uv[i * 2] = u * escala; uv[i * 2 + 1] = v * escala;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// para onde cada peça vai na vista explodida (em mm, eixo Z para cima), como no site original
const CENTRO = [-69.5, 0, 16];
function deslocamentos(nome, c) {
  const lado = Math.sign(c.y) || 1, ay = Math.abs(c.y);
  let r;
  if (comeca(nome, 'invertediFlight', 'SimpleWheelHub', 'RubberWheel', '6xDriveSupport', 'DriveBearing')) r = [0, 0, 0];
  else if (comeca(nome, 'WheelProtection', 'MirrorWheelProtection')) r = [0, lado * 58, 0];
  else if (comeca(nome, 'socket_head')) r = [0, lado * 128, 0];
  else if (comeca(nome, 'DriveNut')) r = ay < 105 ? [0, lado * -34, 0] : [0, 0, 0];
  else r = [(c.x - CENTRO[0]) * 0.9, c.y * 0.7, (c.z - CENTRO[2]) * 1.6 + 30];
  const ALTURA = { GanchoUnidente: -80, WeaponMainBearing: -50, TangentialDrivenPulley: -16, WeaponWheel: -16, WeaponNeedleBearing: -16, WeaponMotor: -16, RatchetedWeaponDrivePulleyTangential: -16, EixoArmaCabeca: -40, hex_thin_nut: 58, '6xAxisSupport': 70, TopPannel: 56, MotorHolderPannel: 60, '1xV2BottomPannel': -122, ChevronChassis: 30, AluminiumStandoff: 14 };
  let z = null;
  for (const k in ALTURA) if (nome.startsWith(k)) z = ALTURA[k];
  if (comeca(nome, 'RolamentoAxial')) z = 8 + (c.z - 7.2) * 7;
  if (z === null) z = (c.z - CENTRO[2]) * 2.2 + 40;
  const ESPALHA = { '1xV2BottomPannel': -55, ChevronChassis: 0, AluminiumStandoff: 58, TopPannel: 96, MotorHolderPannel: 96, '6xAxisSupport': 96 };
  let e = 0;
  for (const k in ESPALHA) if (nome.startsWith(k)) e = ESPALHA[k];
  let s = [0, 0, e];
  if (comeca(nome, '6xDriveSupport')) s = [0, lado * 26, 0];
  if (comeca(nome, 'WheelProtection', 'MirrorWheelProtection')) s = [0, lado * 30, 0];
  return { r, v: [0, 0, z], s };
}
const ATRASO = 0.32;  // quanto as peças que andam mais demoram para começar
const suave = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const etapa = (t, atraso) => suave((t - atraso) / (1 - ATRASO));

export function criarRobo3D(caixa, { glb, explodido = 1, rotulos = {} } = {}) {
  const palco = document.createElement('div');
  palco.className = 'robo3d-palco';
  palco.setAttribute('data-lenis-prevent', '');  // a rodinha do mouse dá zoom no robô em vez de rolar a página
  const barra = document.createElement('div');
  barra.className = 'robo3d-barra';
  barra.innerHTML = `<span>${rotulos.montar || 'Montar'}</span><input type="range" min="0" max="1000" value="${explodido * 1000}" aria-label="${rotulos.aria || 'Montar e explodir o robô'}"><span>${rotulos.explodir || 'Explodir'}</span>`;
  const carregando = document.createElement('div');
  carregando.className = 'robo3d-carregando';
  caixa.append(palco, barra, carregando);
  const faixa = barra.querySelector('input');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  palco.appendChild(renderer.domElement);

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.45;
  const luz = (cor, forca, x, y, z) => { const l = new THREE.DirectionalLight(cor, forca); l.position.set(x, y, z); cena.add(l); };
  luz(0xffffff, 2.6, -0.6, 1.2, 0.9);
  luz(0xff2a30, 1.1, 0.9, 0.18, -0.8);   // luz vermelha de recorte, como no site (mais fraca)
  luz(0xbcd0ff, 1.4, -1, 0.3, -0.7);
  luz(0xffffff, 0.6, 0.8, -0.2, 1);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
  const controles = new OrbitControls(camera, renderer.domElement);
  controles.enableZoom = true;   // rodinha do mouse aproxima e afasta
  controles.zoomSpeed = 0.8;
  controles.enablePan = false;
  controles.enableDamping = true;
  controles.autoRotate = true;
  controles.autoRotateSpeed = 0.6;
  // no celular: arrastar para o lado gira o robô, arrastar para cima/baixo continua rolando
  // a página, e o movimento de pinça dá zoom
  controles.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
  renderer.domElement.style.touchAction = 'pan-y';

  const robo = new THREE.Group();
  robo.rotation.x = -Math.PI / 2;  // o modelo vem com Z para cima
  cena.add(robo);
  const pecas = [];
  let precisaDesenhar = true;

  function posicionar() {
    const t = faixa.value / 1000;
    // as três etapas se sobrepõem: primeiro abre para os lados, depois sobe/desce, depois espalha
    const eR = suave(t / 0.6), eV = suave((t - 0.2) / 0.6), eS = suave((t - 0.4) / 0.6);
    for (const p of pecas) {
      const a = etapa(eR, p.d.r), b = etapa(eV, p.d.v), c = etapa(eS, p.d.s);
      p.malha.position.set(
        (a * p.off.r[0] + b * p.off.v[0] + c * p.off.s[0]) * 0.001,
        (a * p.off.r[1] + b * p.off.v[1] + c * p.off.s[1]) * 0.001,
        (a * p.off.r[2] + b * p.off.v[2] + c * p.off.s[2]) * 0.001);
    }
    precisaDesenhar = true;
  }

  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(glb, gltf => {
    gltf.scene.updateMatrixWorld(true);
    const malhas = [];
    gltf.scene.traverse(o => { if (o.isMesh) malhas.push(o); });
    for (const m of malhas) {
      // passa a peça para coordenadas do mundo (os vértices vêm comprimidos)
      const pos = m.geometry.attributes.position, arr = new Float32Array(pos.count * 3), v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); arr.set([v.x, v.y, v.z], i * 3); }
      let geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      if (m.geometry.index) geo.setIndex(Array.from(m.geometry.index.array));
      geo = toCreasedNormals(geo, 0.6);
      geo.computeBoundingBox();
      const c = geo.boundingBox.getCenter(new THREE.Vector3()).multiplyScalar(1000);
      const nome = m.name.replace(/#\d+$/, '');
      const tipo = materialDe(nome);
      if (tipo === 'carbon') uvPlano(geo, 1 / 0.04);
      const malha = new THREE.Mesh(geo, MATERIAIS[tipo]());
      robo.add(malha);
      pecas.push({ malha, off: deslocamentos(nome, c) });
    }
    // atraso de cada peça: proporcional ao quanto ela anda (as que andam mais saem depois)
    for (const k of ['r', 'v', 's']) {
      const dist = pecas.map(p => Math.hypot(...p.off[k])), max = Math.max(...dist) || 1;
      pecas.forEach((p, i) => { (p.d = p.d || {})[k] = ATRASO * dist[i] / max; });
    }
    // enquadra o robô explodido inteiro (a câmera fica fixa enquanto ele monta e desmonta)
    const valor = faixa.value;
    faixa.value = 1000; posicionar();
    const caixaRobo = new THREE.Box3().setFromObject(robo);
    faixa.value = valor; posicionar();
    const centro = caixaRobo.getCenter(new THREE.Vector3());
    const raio = caixaRobo.getBoundingSphere(new THREE.Sphere()).radius;
    controles.target.copy(centro);
    const dist = raio / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.68;
    camera.position.copy(centro).add(new THREE.Vector3(-0.55, 0.62, 0.9).normalize().multiplyScalar(dist));
    controles.minDistance = dist * 0.3;   // limites do zoom
    controles.maxDistance = dist * 1.6;
    controles.update();
    carregando.remove();
    caixa.classList.add('pronto');
  }, undefined, erro => { console.error(erro); carregando.textContent = '×'; });

  faixa.addEventListener('input', () => { posicionar(); controles.autoRotate = false; });
  controles.addEventListener('start', () => { controles.autoRotate = false; });
  controles.addEventListener('change', () => { precisaDesenhar = true; });

  // tamanho do desenho acompanha a caixa
  const ajustar = () => {
    const w = palco.clientWidth, h = palco.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    precisaDesenhar = true;
  };
  new ResizeObserver(ajustar).observe(palco);

  // só anima quando está na tela
  let visivel = false, quadro = 0;
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel && !quadro) quadro = requestAnimationFrame(desenhar);
  }).observe(caixa);
  function desenhar() {
    quadro = 0;
    if (!caixa.isConnected) { renderer.dispose(); return; }  // a página do projeto foi trocada
    controles.update();
    if (controles.autoRotate) precisaDesenhar = true;
    if (precisaDesenhar && pecas.length) { renderer.render(cena, camera); precisaDesenhar = false; }
    if (visivel) quadro = requestAnimationFrame(desenhar);
  }
}
