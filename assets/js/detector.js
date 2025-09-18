// assets/js/detector.js
// MediaPipe FaceLandmarker (Tasks Vision)

import { VEC, ear, browRaise, mouthOpen, expSmooth, hysteresis } from './metrics.js';

// 1) Ruta del runtime WASM (sí va a /wasm)
const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.12/wasm';

// 2) Ruta CORRECTA del modelo .task (NO está en /wasm)
//   Usamos el bucket oficial de modelos de MediaPipe:
// const MODEL_URL = 'https://storage.googleapis.com/.../face_landmarker.task';
const MODEL_URL = './assets/models/face_landmarker.task';

// (Opcional) fallback local si quieres poner el modelo en tu proyecto:
//  - Descárgalo y colócalo en: ./assets/models/face_landmarker.task
//  - Luego cambia MODEL_URL a: './assets/models/face_landmarker.task'

export class Detector {
  constructor(uiRefs, params) {
    this.refs = uiRefs;
    this.params = params;
    this.running = false;

    this.video = uiRefs.video;
    this.canvas = uiRefs.overlay;
    this.ctx = this.canvas.getContext('2d');
    this.resizeObserver = null;

    // Estados y contadores
    this.state = {
      earSm: null, browSm: null, mouthSm: null,
      blink: { value: 0 }, brow: { value: 0 }, mouth: { value: 0 },
      blinkHys: { flag:false, hold:0, minFrames: params.minEventFrames },
      browHys:  { flag:false, hold:0, minFrames: params.minEventFrames },
      mouthHys: { flag:false, hold:0, minFrames: params.minEventFrames }
    };
  }

  async init() {
    const { FaceLandmarker, FilesetResolver } =
      await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.12');

    // El resolver solo necesita el root del WASM, NO del modelo
    const files = await FilesetResolver.forVisionTasks(WASM_BASE);

    this.landmarker = await FaceLandmarker.createFromOptions(files, {
      baseOptions: {
        modelAssetPath: MODEL_URL,   // <- modelo correcto (no dentro de /wasm)
        delegate: 'GPU'              // intenta WebGL; cae a CPU si no puede
      },
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFaceBlendshapes: false
    });
  }

  async start() {
    if (!this.landmarker) await this.init();
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user' }, audio: false
    });
    this.video.srcObject = stream;
    await this.video.play();

    this.running = true;
    this._adaptCanvas();

    this.resizeObserver = new ResizeObserver(()=>this._adaptCanvas());
    this.resizeObserver.observe(this.canvas);

    this._loop();
  }

  stop() {
    this.running = false;
    if (this.resizeObserver) this.resizeObserver.disconnect();
    const stream = this.video.srcObject;
    if (stream) stream.getTracks().forEach(t=>t.stop());
    this.video.srcObject = null;
    this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
  }

  resetCounts() {
    this.state.blink.value = 0;
    this.state.brow.value  = 0;
    this.state.mouth.value = 0;
  }

  updateParams(p) {
    this.params = { ...this.params, ...p };
    this.state.blinkHys.minFrames = this.params.minEventFrames;
    this.state.browHys.minFrames  = this.params.minEventFrames;
    this.state.mouthHys.minFrames = this.params.minEventFrames;
  }

  _adaptCanvas() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.round(rect.width);
    this.canvas.height = Math.round(rect.height);
  }

  _loop = () => {
    if (!this.running) return;
    const now = performance.now();
    const res = this.landmarker.detectForVideo(this.video, now);

    const w = this.canvas.width, h = this.canvas.height;

    if (res.faceLandmarks && res.faceLandmarks.length) {
      const lm = res.faceLandmarks[0]; // 468 puntos [0..1]
      // Métricas instantáneas
      const earR = ear(lm, 'R'), earL = ear(lm, 'L');
      const earAvg = (earR + earL) / 2;
      const brow = browRaise(lm);
      const mouth = mouthOpen(lm);

      // Suavizado exponencial
      this.state.earSm   = expSmooth(this.state.earSm,   earAvg, this.params.smoothing);
      this.state.browSm  = expSmooth(this.state.browSm,  brow,   this.params.smoothing);
      this.state.mouthSm = expSmooth(this.state.mouthSm, mouth,  this.params.smoothing);

      // Histeresis + conteo
      const blinkActive = this.state.earSm < this.params.blinkEAR;
      const browActive  = this.state.browSm > this.params.browRaise;
      const mouthActive = this.state.mouthSm > this.params.mouthOpen;

      hysteresis(this.state.blink, blinkActive, this.state.blinkHys);
      hysteresis(this.state.brow,  browActive,  this.state.browHys);
      hysteresis(this.state.mouth, mouthActive, this.state.mouthHys);

      // Overlay
      this.ctx.clearRect(0,0,w,h);
      this.ctx.fillStyle = 'rgba(0,255,180,.35)';
      for (let i=0; i<lm.length; i+=4) {
        const p = lm[i];
        this.ctx.fillRect(p.x * w - 1, p.y * h - 1, 2, 2);
      }

      // Callbacks UI
      this.onDebug?.({
        ear: this.state.earSm ?? earAvg,
        brow: this.state.browSm ?? brow,
        mouth: this.state.mouthSm ?? mouth
      });
      this.onCounts?.({
        blink: this.state.blink.value,
        brow:  this.state.brow.value,
        mouth: this.state.mouth.value
      });
    } else {
      this.ctx.clearRect(0,0,w,h);
    }

    requestAnimationFrame(this._loop);
  }
}