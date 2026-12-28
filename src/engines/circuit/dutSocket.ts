import type { Wire } from '../../core/types';

export type DutOrientation = 'forward' | 'reverse' | 'short' | 'open';

class TinyDsu {
  private parent = new Map<string, string>();
  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x);
    let root = x;
    while (this.parent.get(root) !== root) root = this.parent.get(root)!;
    let cur = x;
    while (this.parent.get(cur) !== cur) {
      const next = this.parent.get(cur)!;
      this.parent.set(cur, root);
      cur = next;
    }
    return root;
  }
  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

export function analyzeDutSocket(wires: Wire[]): { orientation: DutOrientation; connected: boolean } {
  const ids = ['IN', 'OUT', 'A', 'K'];
  const dsu = new TinyDsu();
  for (const id of ids) dsu.find(id);
  const allowed = new Set(ids);
  for (const w of wires) {
    if (allowed.has(w.a) && allowed.has(w.b)) dsu.union(w.a, w.b);
  }
  const n = (id: string) => dsu.find(id);
  if (n('A') === n('K') || n('IN') === n('OUT')) return { orientation: 'short', connected: false };
  if (n('A') === n('IN') && n('K') === n('OUT')) return { orientation: 'forward', connected: true };
  if (n('A') === n('OUT') && n('K') === n('IN')) return { orientation: 'reverse', connected: true };
  const any = wires.some((w) => allowed.has(w.a) && allowed.has(w.b));
  return { orientation: any ? 'open' : 'open', connected: false };
}
