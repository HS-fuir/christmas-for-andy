import { startScene } from './scene.js';

const $ = id => document.getElementById(id);
const status = text => { $('status').textContent = text; };
const stage = $('stage');
const scene = startScene(stage, $('fallback'));
const gifts = [
  ['第一份 · 圣诞祝福', 'Andy大王，圣诞快乐！愿你新的一年吃得开心、睡得踏实，遇到的难题都能顺利解决。希望你永远有做自己喜欢的事的勇气，也有随时休息的自由。'],
  ['第二份 · 好运星河', '送你一整片金色星河！愿好运不只在圣诞节出现，愿每一次努力都有回响，每一个小愿望都慢慢实现。大王的快乐额度，永远不限量！'],
  ['第三份 · 友谊长存', '很开心能和你成为好朋友。希望以后还有很多可以一起分享的快乐、奇奇怪怪的笑点和值得记住的日子。无论多忙，都记得照顾好自己。友谊长存，圣诞快乐！'],
];

let scattered = false;
function setScatter(value) {
  scattered = value;
  scene.scatter(value);
  $('toggle').textContent = value ? '聚合圣诞树' : '散开星河';
}
$('toggle').addEventListener('click', () => setScatter(!scattered));

let pointer;
let lastX;
stage.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  pointer = event.pointerId;
  lastX = event.clientX;
  stage.setPointerCapture(pointer);
  stage.dataset.dragging = '';
});
stage.addEventListener('pointermove', event => {
  if (event.pointerId !== pointer) return;
  scene.rotate((event.clientX - lastX) * .009);
  lastX = event.clientX;
});
stage.addEventListener('lostpointercapture', event => {
  if (event.pointerId !== pointer) return;
  pointer = undefined;
  delete stage.dataset.dragging;
});

const welcome = $('welcome');
const letter = $('letter');
const opened = new Set();
let activeGift;
for (const button of document.querySelectorAll('[data-gift]')) {
  button.addEventListener('click', () => {
    activeGift = Number(button.dataset.gift);
    opened.add(activeGift);
    button.dataset.opened = '';
    const [title, copy] = gifts[activeGift];
    $('giftTitle').textContent = title;
    $('giftText').textContent = copy;
    letter.showModal();
  });
}
$('close').addEventListener('click', () => letter.close());
letter.addEventListener('close', () => {
  if (activeGift === 1) scene.burst();
  status(`已开启 ${opened.size}/3 份礼物`);
});

// Public-domain Jingle Bells melody, synthesized in the browser.
const melody = [64, 64, 64, 0, 64, 64, 64, 0, 64, 67, 60, 62, 64, 0, 0, 0, 65, 65, 65, 65, 65, 64, 64, 64, 64, 62, 62, 64, 62, 0, 67, 0];
const bass = [48, 53, 55, 48];
let audio;
let output;
let timer;
let nextBeat;
let step;

function playNote(midi, time, duration, volume) {
  if (!midi) return;
  for (const [harmonic, amplitude] of [[1, .1], [2, .033], [3, .011]]) {
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12) * harmonic;
    envelope.gain.setValueAtTime(.001, time);
    envelope.gain.exponentialRampToValueAtTime(amplitude * volume, time + .015);
    envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
    oscillator.connect(envelope).connect(output);
    oscillator.start(time);
    oscillator.stop(time + duration + .01);
  }
}

function scheduleMusic() {
  const now = audio.currentTime;
  nextBeat = Math.max(nextBeat, now + .012);
  while (nextBeat < now + .18) {
    playNote(melody[step % melody.length], nextBeat, .56, 1);
    if (step % 4 === 0) playNote(bass[Math.floor(step / 8) % bass.length], nextBeat, 1.1, .52);
    step++;
    nextBeat += .38;
  }
}

function stopMusic() {
  clearInterval(timer);
  timer = undefined;
  if (output) {
    const previousOutput = output;
    previousOutput.gain.setTargetAtTime(0, audio.currentTime, .012);
    setTimeout(() => previousOutput.disconnect(), 90);
    output = undefined;
  }
  if (audio && audio.state === 'running') void audio.suspend().catch(() => {});
  $('music').textContent = '播放音乐';
}

async function startMusic() {
  const button = $('music');
  button.disabled = true;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    await audio.resume();
    output = audio.createGain();
    output.connect(audio.destination);
    step = 0;
    nextBeat = audio.currentTime + .025;
    scheduleMusic();
    timer = setInterval(scheduleMusic, 75);
    button.textContent = '暂停音乐';
  } catch {
    stopMusic();
    status('音乐暂时无法播放，请重试');
  } finally {
    button.disabled = false;
  }
}

$('music').addEventListener('click', () => {
  if (timer) stopMusic();
  else void startMusic();
});
$('start').addEventListener('click', () => {
  welcome.close();
  void startMusic();
});
$('quiet-start').addEventListener('click', () => welcome.close());
welcome.addEventListener('close', () => $('toggle').focus({preventScroll: true}), {once: true});
welcome.showModal();

const cameraButton = $('camera');
const video = $('video');
let cameraSession;
let modelPromise;

function getHandModel() {
  modelPromise ??= (async () => {
    const {HandLandmarker, FilesetResolver} = await import('./vendor/vision_bundle.mjs');
    const runtimePath = new URL('./vendor/', import.meta.url).href.replace(/\/$/, '');
    const files = await FilesetResolver.forVisionTasks(runtimePath);
    return HandLandmarker.createFromOptions(files, {
      baseOptions: {modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},
      runningMode: 'VIDEO',
      numHands: 1,
    });
  })().catch(error => {
    modelPromise = undefined;
    throw error;
  });
  return modelPromise;
}

function stopCamera(message) {
  const session = cameraSession;
  cameraSession = undefined;
  if (session) {
    cancelAnimationFrame(session.frame);
    session.stream?.getTracks().forEach(track => track.stop());
  }
  video.srcObject = null;
  video.hidden = true;
  cameraButton.textContent = '开启手势';
  if (message) status(message);
}

function detectHand(session, model) {
  let lastTime = -1;
  let lastHand;
  let lastGesture;
  let stable = 0;
  function detect(now) {
    if (cameraSession !== session) return;
    try {
      if (video.readyState >= 2 && video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        const [hand] = model.detectForVideo(video, now).landmarks;
        if (hand) {
          const distance = i => Math.hypot(hand[i].x - hand[0].x, hand[i].y - hand[0].y, hand[i].z - hand[0].z);
          const fingers = [8, 12, 16, 20].filter(tip => distance(tip) > distance(tip - 2) * 1.18).length;
          const gesture = fingers >= 3 ? 'open' : fingers <= 1 ? 'fist' : 'other';
          stable = gesture === lastGesture ? stable + 1 : 1;
          lastGesture = gesture;
          if (stable === 4 && gesture !== 'other') setScatter(gesture === 'open');
          if (lastHand !== undefined) scene.rotate((lastHand - hand[9].x) * 4);
          lastHand = hand[9].x;
        } else {
          lastHand = lastGesture = undefined;
          stable = 0;
        }
      }
      session.frame = requestAnimationFrame(detect);
    } catch {
      stopCamera('手势识别中断，仍可拖动星树');
    }
  }
  session.frame = requestAnimationFrame(detect);
}

async function startCamera() {
  if (cameraSession) {
    stopCamera('手势已关闭');
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    status('请在 HTTPS 或 localhost 页面使用手势');
    return;
  }
  const session = {};
  cameraSession = session;
  cameraButton.textContent = '取消开启';
  status('正在请求摄像头权限…');
  let loadingModel = false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {facingMode: 'user', width: {ideal: 320}, height: {ideal: 240}}, audio: false,
    });
    if (cameraSession !== session) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    session.stream = stream;
    for (const track of stream.getTracks()) {
      track.addEventListener('ended', () => {
        if (cameraSession === session) stopCamera('摄像头已断开，仍可拖动星树');
      }, {once: true});
    }
    loadingModel = true;
    status('正在加载手势模型…');
    const model = await getHandModel();
    if (cameraSession !== session) return;
    video.srcObject = stream;
    await video.play();
    if (cameraSession !== session) return;
    video.hidden = false;
    cameraButton.textContent = '关闭手势';
    status('握拳聚合 · 张掌散开 · 移动手掌旋转');
    detectHand(session, model);
  } catch (error) {
    if (cameraSession !== session) return;
    let message = '摄像头无法开启';
    if (loadingModel) message = '手势模型暂时无法加载';
    else if (error.name === 'NotAllowedError') message = '摄像头权限未开启';
    else if (error.name === 'NotFoundError') message = '没有找到摄像头';
    stopCamera(`${message}，仍可拖动星树`);
  }
}
cameraButton.addEventListener('click', startCamera);
addEventListener('pagehide', () => {
  stopCamera();
  stopMusic();
});
