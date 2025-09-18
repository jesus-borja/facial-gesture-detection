
// Manejo de UI (sliders, contadores, overlay)

export function bindControls(defaults, onChange) {
  const $ = (id)=>document.getElementById(id);

  const refs = {
    blink: $('rngBlink'),
    brow: $('rngBrow'),
    mouth: $('rngMouth'),
    smooth: $('rngSmooth'),
    minFrames: $('rngMinFrames'),
    lblBlink: $('lblBlinkThr'),
    lblBrow: $('lblBrowThr'),
    lblMouth: $('lblMouthThr'),
    start: $('btnStart'),
    stop: $('btnStop'),
    reset: $('btnReset'),
    save: $('btnGuardarConfig'),
    debug: $('debugBox'),
    blinkCount: $('blinkCount'),
    browCount: $('browCount'),
    mouthCount: $('mouthCount'),
    video: $('video'),
    overlay: $('overlay')
  };

  // Inicializa sliders con defaults
  refs.blink.value = defaults.thresholds.blinkEAR;
  refs.brow.value  = defaults.thresholds.browRaise;
  refs.mouth.value = defaults.thresholds.mouthOpen;
  refs.smooth.value = defaults.smoothing;
  refs.minFrames.value = defaults.minEventFrames;

  const syncLabels = () => {
    refs.lblBlink.textContent = (+refs.blink.value).toFixed(3);
    refs.lblBrow.textContent  = (+refs.brow.value).toFixed(3);
    refs.lblMouth.textContent = (+refs.mouth.value).toFixed(3);
  };
  syncLabels();

  // Escucha cambios
  [refs.blink, refs.brow, refs.mouth, refs.smooth, refs.minFrames].forEach(el=>{
    el.addEventListener('input', ()=>{
      syncLabels();
      onChange({
        blinkEAR: +refs.blink.value,
        browRaise: +refs.brow.value,
        mouthOpen: +refs.mouth.value,
        smoothing: +refs.smooth.value,
        minEventFrames: +refs.minFrames.value
      });
    });
  });

  // Botones
  const on = (el, ev, fn)=>el.addEventListener(ev, fn);
  return { refs, on };
}

export function drawOverlay(ctx, w, h, landmarks) {
  ctx.clearRect(0,0,w,h);
  if (!landmarks) return;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,255,180,.8)';
  ctx.fillStyle = 'rgba(0,255,180,.25)';
  // Dibuja puntos (muestreo para no saturar)
  for (let i=0; i<landmarks.length; i+=4) {
    const p = landmarks[i];
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, 1.5, 0, Math.PI*2);
    ctx.fill();
  }
}

export function setCounts(refs, {blink, brow, mouth}) {
  refs.blinkCount.textContent = blink;
  refs.browCount.textContent  = brow;
  refs.mouthCount.textContent = mouth;
}

export function setDebug(refs, {ear, brow, mouth}) {
  refs.debug.textContent = `EAR: ${ear.toFixed(3)}  ·  Cejas: ${brow.toFixed(3)}  ·  Boca: ${mouth.toFixed(3)}`;
}