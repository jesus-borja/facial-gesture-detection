
import { bindControls, setCounts, setDebug } from './ui.js';
import { Detector } from './detector.js';

async function loadDefaults() {
  // Carga de configuración con fetch
  const res = await fetch('./assets/config.json');
  if (!res.ok) throw new Error('No se pudo cargar assets/config.json');
  const json = await res.json();

  // Si hay override local, usarlo
  const local = localStorage.getItem('face-counter-config');
  if (local) {
    try {
      const cfg = JSON.parse(local);
      json.thresholds = cfg.thresholds ?? json.thresholds;
      json.smoothing  = cfg.smoothing  ?? json.smoothing;
      json.minEventFrames = cfg.minEventFrames ?? json.minEventFrames;
    } catch { /* ignore */ }
  }
  return json;
}

function saveLocalConfig(cfg) {
  localStorage.setItem('face-counter-config', JSON.stringify(cfg));
}

(async () => {
  const defaults = await loadDefaults();

  const ui = bindControls(defaults, partial=>{
    // Al mover sliders actualiza parámetros del detector
    detector?.updateParams({
      blinkEAR: partial.blinkEAR,
      browRaise: partial.browRaise,
      mouthOpen: partial.mouthOpen,
      smoothing: partial.smoothing,
      minEventFrames: partial.minEventFrames
    });
    currentCfg = {
      thresholds: {
        blinkEAR: partial.blinkEAR,
        browRaise: partial.browRaise,
        mouthOpen: partial.mouthOpen
      },
      smoothing: partial.smoothing,
      minEventFrames: partial.minEventFrames
    };
  });

  let currentCfg = {
    thresholds: { ...defaults.thresholds },
    smoothing: defaults.smoothing,
    minEventFrames: defaults.minEventFrames
  };

  const params = {
    blinkEAR: currentCfg.thresholds.blinkEAR,
    browRaise: currentCfg.thresholds.browRaise,
    mouthOpen: currentCfg.thresholds.mouthOpen,
    smoothing: currentCfg.smoothing,
    minEventFrames: currentCfg.minEventFrames
  };

  const detector = new Detector(ui.refs, params);
  detector.onCounts = (c)=> setCounts(ui.refs, c);
  detector.onDebug  = (m)=> setDebug(ui.refs, m);

  // Botones
  ui.on(ui.refs.start, 'click', async ()=>{
    ui.refs.start.disabled = true;
    ui.refs.stop.disabled = false;
    try {
      await detector.start();
    } catch (e) {
      alert('Error al iniciar cámara/detector: '+ e.message);
      ui.refs.start.disabled = false;
      ui.refs.stop.disabled = true;
    }
  });

  ui.on(ui.refs.stop, 'click', ()=>{
    ui.refs.stop.disabled = true;
    ui.refs.start.disabled = false;
    detector.stop();
  });

  ui.on(ui.refs.reset, 'click', ()=>{
    detector.resetCounts();
    setCounts(ui.refs, {blink:0,brow:0,mouth:0});
  });

  ui.on(ui.refs.save, 'click', ()=>{
    saveLocalConfig({
      thresholds: {
        blinkEAR: +ui.refs.rngBlink.value,
        browRaise: +ui.refs.rngBrow.value,
        mouthOpen: +ui.refs.rngMouth.value
      },
      smoothing: +ui.refs.rngSmooth.value,
      minEventFrames: +ui.refs.rngMinFrames.value
    });
    alert('Configuración guardada localmente 👍');
  });
})();