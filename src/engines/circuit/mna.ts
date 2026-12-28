export interface ResistorConnection {
  a: string;
  b: string;
  resistance: number;
}

export interface VoltageSourceConnection {
  positive: string;
  negative: string;
  voltage: number;
}

export interface DcCircuit {
  nodes: string[];
  resistors: ResistorConnection[];
  sources: VoltageSourceConnection[];
}

export interface DcSolution {
  voltages: Record<string, number>;
  resistorCurrents: number[];
  error?: string;
}

function solveLinear(matrix: number[][], rhs: number[]): number[] | null {
  const n = rhs.length;
  const a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < 1e-12) return null;
    if (pivot !== col) [a[pivot], a[col]] = [a[col], a[pivot]];
    const div = a[col][col];
    for (let j = col; j <= n; j++) a[col][j] /= div;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = a[row][col];
      if (factor === 0) continue;
      for (let j = col; j <= n; j++) a[row][j] -= factor * a[col][j];
    }
  }
  return a.map((row) => row[n]);
}

export function solveDcCircuit(circuit: DcCircuit): DcSolution {
  const nodeSet = new Set<string>();
  for (const r of circuit.resistors) {
    nodeSet.add(r.a);
    nodeSet.add(r.b);
  }
  for (const s of circuit.sources) {
    nodeSet.add(s.positive);
    nodeSet.add(s.negative);
  }
  const nodes = [...nodeSet];
  if (nodes.length === 0) return { voltages: {}, resistorCurrents: [], error: 'empty circuit' };

  for (const r of circuit.resistors) {
    if (!Number.isFinite(r.resistance) || r.resistance <= 0) {
      return { voltages: {}, resistorCurrents: [], error: `invalid resistance ${r.resistance}` };
    }
  }

  const ground = circuit.sources[0]?.negative ?? nodes[0];
  const unknownNodes = nodes.filter((n) => n !== ground);
  const nodeIndex = new Map(unknownNodes.map((n, i) => [n, i]));
  const sourceCount = circuit.sources.length;
  const size = unknownNodes.length + sourceCount;
  if (size === 0) return { voltages: {}, resistorCurrents: [], error: 'nothing to solve' };

  const matrix: number[][] = Array.from({ length: size }, () => Array(size).fill(0));
  const rhs = Array(size).fill(0);

  const stampConductance = (a: string, b: string, g: number) => {
    const ia = nodeIndex.get(a) ?? -1;
    const ib = nodeIndex.get(b) ?? -1;
    if (ia >= 0) matrix[ia][ia] += g;
    if (ib >= 0) matrix[ib][ib] += g;
    if (ia >= 0 && ib >= 0) {
      matrix[ia][ib] -= g;
      matrix[ib][ia] -= g;
    }
  };

  for (const r of circuit.resistors) {
    if (r.a === r.b) continue;
    stampConductance(r.a, r.b, 1 / r.resistance);
  }

  circuit.sources.forEach((s, k) => {
    const col = unknownNodes.length + k;
    const row = col;
    const ip = nodeIndex.get(s.positive) ?? -1;
    const ineg = nodeIndex.get(s.negative) ?? -1;
    if (ip >= 0) matrix[ip][col] += 1;
    if (ineg >= 0) matrix[ineg][col] -= 1;
    if (ip >= 0) matrix[row][ip] += 1;
    if (ineg >= 0) matrix[row][ineg] -= 1;
    rhs[row] = s.voltage;
  });

  const solution = solveLinear(matrix, rhs);
  if (!solution) {
    return { voltages: {}, resistorCurrents: [], error: 'singular circuit' };
  }

  const voltages: Record<string, number> = {};
  for (const n of nodes) voltages[n] = n === ground ? 0 : solution[nodeIndex.get(n)!];

  const resistorCurrents = circuit.resistors.map((r) => {
    if (r.a === r.b) return 0;
    return (voltages[r.a] - voltages[r.b]) / r.resistance;
  });

  return { voltages, resistorCurrents };
}
