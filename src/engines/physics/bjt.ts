// Simplified Ebers-Moll BJT model (npn sign convention; p-n-p uses mirrored
// voltages). Includes a first-order Early effect via earlyVoltageV.
// Parameters are assumptions where the PDF gives no datasheet values.

import { THERMAL_VOLTAGE } from './diode';

export interface BjtParams {
  isA: number;
  betaF: number;
  betaR: number;
  earlyVoltageV: number;
}

export interface BjtCurrents {
  ib: number;
  ic: number;
  ie: number; // current flowing INTO the emitter terminal (negative for npn active)
}

// BD137 (Si NPN): Is/beta/earlyV are assumptions — the PDF gives no
// datasheet; values chosen so UBE≈0.57 V and the CE stage lands near the
// PDF operating point and gains.
export const BD137: BjtParams = {
  isA: 1e-13,
  betaF: 100,
  betaR: 1,
  earlyVoltageV: 100,
};

export const MP42: BjtParams = {
  isA: 3e-8,
  betaF: 30,
  betaR: 1,
  earlyVoltageV: 30,
};

function safeExp(x: number): number {
  return Math.exp(Math.max(-100, Math.min(80, x)));
}

export function bjtCurrents(vbe: number, vbc: number, p: BjtParams): BjtCurrents {
  const vt = THERMAL_VOLTAGE;
  const ef = safeExp(vbe / vt) - 1;
  const er = safeExp(vbc / vt) - 1;
  const is = p.isA;
  const vce = vbe - vbc;
  const early = 1 + vce / p.earlyVoltageV;
  const ic = is * (ef - er) * early - (is * er) / p.betaR;
  const ib = (is * ef) / p.betaF + (is * er) / p.betaR;
  return { ib, ic, ie: -(ib + ic) };
}

// ---- DC operating point of a common-emitter stage ----
// Vcc -- Rc -- C, B driven by divider R1 (to Vcc) / R2 (to gnd), E -- Re -- gnd.

export interface CeStageParams {
  vcc: number;
  r1: number;
  r2: number;
  rc: number;
  re: number; // DC emitter resistance (Re; the Ce branch is open at DC)
  reVar: number; // AC-only parallel branch: Rv in series with Ce≈short at f
  bjt: BjtParams;
}

export interface CeOpPoint {
  vbe: number;
  vbc: number;
  vce: number;
  ib: number;
  ic: number;
  ie: number;
  vb: number;
  vc: number;
  ve: number;
}

function solve2(
  f: (x: number, y: number) => [number, number],
  x0: number,
  y0: number,
): [number, number] | null {
  let x = x0;
  let y = y0;
  for (let iter = 0; iter < 60; iter += 1) {
    const [fx, fy] = f(x, y);
    if (Math.abs(fx) < 1e-12 && Math.abs(fy) < 1e-9) return [x, y];
    const h = 1e-6;
    const [fxx, fxy] = f(x + h, y);
    const [fyx, fyy] = f(x, y + h);
    const j11 = (fxx - fx) / h;
    const j12 = (fyx - fx) / h;
    const j21 = (fxy - fy) / h;
    const j22 = (fyy - fy) / h;
    const det = j11 * j22 - j12 * j21;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-30) return null;
    let dx = (-fx * j22 + fy * j12) / det;
    let dy = (-fy * j11 + fx * j21) / det;
    const step = Math.max(Math.abs(dx), Math.abs(dy));
    if (step > 0.5) {
      dx *= 0.5 / step;
      dy *= 0.5 / step;
    }
    x += dx;
    y += dy;
    if (Math.abs(dx) < 1e-10 && Math.abs(dy) < 1e-10) return [x, y];
  }
  return [x, y];
}

export function solveCeOperatingPoint(s: CeStageParams): CeOpPoint {
  const p = s.bjt;
  const f = (vbe: number, vbc: number): [number, number] => {
    const c = bjtCurrents(vbe, vbc, p);
    const ieOut = c.ib + c.ic; // current leaving emitter into Re
    const ve = ieOut * s.re;
    const vc = s.vcc - c.ic * s.rc;
    const vb = ve + vbe;
    const baseKcl = c.ib - ((s.vcc - vb) / s.r1 - vb / s.r2);
    const vbcCons = vbc - (vb - vc);
    return [baseKcl, vbcCons];
  };
  const sol = solve2(f, 0.6, -4);
  const vbe = sol?.[0] ?? 0.6;
  const vbc = sol?.[1] ?? -4;
  const c = bjtCurrents(vbe, vbc, p);
  const ieOut = c.ib + c.ic;
  const ve = ieOut * s.re;
  const vc = s.vcc - c.ic * s.rc;
  const vb = ve + vbe;
  return { vbe, vbc, vce: vbe - vbc, ib: c.ib, ic: c.ic, ie: c.ie, vb, vc, ve };
}

// ---- Small-signal voltage gain ----
// Input: generator Ue (source resistance rGen) -> coupling cap -> base node.
// Bias divider R1||R2 is an AC load to ground. Bypass cap shorts Re for AC.

export interface CeGainResult {
  gm: number;
  rpi: number;
  ro: number;
  rth: number;
  rin: number;
  gain: number; // |dVc|/|dUe|
}

export function ceSmallSignalGain(s: CeStageParams, op: CeOpPoint, rGen = 50): CeGainResult {
  const p = s.bjt;
  const h = 1e-4;
  // gm = dIc/dVbe at constant Vbc
  const cp = bjtCurrents(op.vbe + h, op.vbc, p);
  const cm = bjtCurrents(op.vbe - h, op.vbc, p);
  const gm = (cp.ic - cm.ic) / (2 * h);
  // rpi = dVbe/dIb at constant Vbc
  const rib = (cp.ib - cm.ib) / (2 * h);
  const rpi = Math.abs(rib) > 1e-15 ? 1 / rib : Infinity;
  // ro = dVce/dIc at constant Ib (approx: perturb vce via vbc with vbe fixed)
  const co = bjtCurrents(op.vbe, op.vbc - h, p);
  const co2 = bjtCurrents(op.vbe, op.vbc + h, p);
  const dIcDvc = (co.ic - co2.ic) / (2 * h); // dIc/d(-vbc) ~ dIc/dVce
  const ro = Math.abs(dIcDvc) > 1e-15 ? 1 / Math.abs(dIcDvc) : Infinity;

  const rcEq = 1 / (1 / s.rc + (Number.isFinite(ro) ? 1 / ro : 0));
  const rth = 1 / (1 / s.r1 + 1 / s.r2);
  // AC emitter impedance: Re || Rv (the 470 µF Ce is ~short at audio freq).
  const reAc = s.reVar <= 0 ? 0 : 1 / (1 / s.re + 1 / s.reVar);
  const betaEff = Math.max(p.betaF, 1);
  const rinTransistor = rpi + (betaEff + 1) * reAc;
  const rin = 1 / (1 / rth + 1 / rinTransistor);
  const vbFactor = rin / (rGen + rin);
  const degeneration = 1 / (1 + ((betaEff + 1) * reAc) / Math.max(rpi, 1e-9));
  const gain = Math.abs(gm) * rcEq * vbFactor * degeneration;
  return { gm, rpi, ro, rth, rin, gain };
}
