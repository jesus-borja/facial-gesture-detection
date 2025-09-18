// Cálculos geométricos de métricas y utilidades

export const VEC = {
  dist(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y;
    return Math.hypot(dx, dy);
  },
  avg(points) {
    const n = points.length;
    const s = points.reduce((acc, p)=>({x: acc.x + p.x, y: acc.y + p.y}), {x:0,y:0});
    return { x: s.x / n, y: s.y / n };
  }
};

// Índices de landmarks (MediaPipe Face Mesh 468 pts)
const IDX = {
  // Ojo derecho (de la persona)
  R: { c1: 33, c2: 133, up1: 160, up2: 159, lo1: 144, lo2: 145 },
  // Ojo izquierdo
  L: { c1: 362, c2: 263, up1: 385, up2: 386, lo1: 374, lo2: 380 },
  // Boca
  M: { left: 61, right: 291, up: 13, down: 14 },
  // Cejas (centros aproximados)
  B: { R: [295, 285, 282], L: [65, 55, 52] }
};

function pick(ls, i){ const p = ls[i]; return {x: p.x, y: p.y}; }

export function ear(landmarks, side) {
  const eye = IDX[side];
  const p1 = pick(landmarks, eye.c1), p4 = pick(landmarks, eye.c2);
  const p2 = pick(landmarks, eye.up1), p3 = pick(landmarks, eye.up2);
  const p6 = pick(landmarks, eye.lo1), p5 = pick(landmarks, eye.lo2);
  const vert = VEC.dist(p2,p6) + VEC.dist(p3,p5);
  const horiz = VEC.dist(p1,p4) * 2.0;
  return vert / horiz; // Eye Aspect Ratio
}

export function browRaise(landmarks) {
  // Distancia vertical normalizada entre ceja y centro del ojo (promediando ambos ojos)
  const rEyeCenter = VEC.avg([pick(landmarks, IDX.R.c1), pick(landmarks, IDX.R.c2)]);
  const lEyeCenter = VEC.avg([pick(landmarks, IDX.L.c1), pick(landmarks, IDX.L.c2)]);
  const rBrowCenter = VEC.avg(IDX.B.R.map(i=>pick(landmarks, i)));
  const lBrowCenter = VEC.avg(IDX.B.L.map(i=>pick(landmarks, i)));

  const eyeWidthR = VEC.dist(pick(landmarks, IDX.R.c1), pick(landmarks, IDX.R.c2));
  const eyeWidthL = VEC.dist(pick(landmarks, IDX.L.c1), pick(landmarks, IDX.L.c2));

  // y crece hacia abajo → elevación = (y_ojos - y_cejas) / ancho_ojos
  const r = (rEyeCenter.y - rBrowCenter.y) / eyeWidthR;
  const l = (lEyeCenter.y - lBrowCenter.y) / eyeWidthL;
  return (r + l) / 2;
}

export function mouthOpen(landmarks) {
  const L = pick(landmarks, IDX.M.left), R = pick(landmarks, IDX.M.right);
  const U = pick(landmarks, IDX.M.up),   D = pick(landmarks, IDX.M.down);
  const vert = VEC.dist(U,D);
  const horiz = VEC.dist(L,R);
  return vert / horiz; // apertura normalizada
}

export function expSmooth(prev, curr, alpha) {
  return prev === null ? curr : (alpha * curr + (1 - alpha) * prev);
}

export function hysteresis(counter, isActive, state) {
  // Control de flanco: al pasar de falso→verdadero y sostener >= minFrames, cuenta
  if (isActive) {
    state.hold++;
    if (!state.flag && state.hold >= state.minFrames) {
      state.flag = true;
      counter.value++;
    }
  } else {
    state.hold = 0;
    state.flag = false;
  }
}