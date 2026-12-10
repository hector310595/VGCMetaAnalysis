/* Cálculos de Torneos: fichas de cada torneo, detalle, cuadro final y tabla de equipos. */
import type { Meta } from './core.ts';

export const OTROS5 = 'Otros (menos de 5 equipos)';
export const famDe = (M: Meta, tid: string) => M.AQA[tid] || OTROS5;

/** Torneos del periodo, el más reciente primero. */
export const listaTorneos = (M: Meta) => [...new Set(M.E.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).map((r) => r.event))];

/** Tarjeta de cada torneo: datos, campeón y las 3 megas más usadas. */
export function fichasTorneo(M: Meta, evs: string[]) {
	return evs.map((ev) => {
		const ts = M.E.filter((r) => r.event === ev), r0 = ts[0], ch = ts.find((r) => +r.place === 1) || null;
		const mc: Record<string, number> = {};
		ts.forEach((t) => [t.mega1, t.mega2].filter(Boolean).forEach((m) => (mc[m] = (mc[m] || 0) + 1)));
		return { ev, r0, ch, megas: Object.entries(mc).sort((a, b) => b[1] - a[1]).slice(0, 3) };
	});
}

/** Detalle de un torneo (toda la regulación, sin filtro de periodo). */
export function detalleTorneo(M: Meta, ev: string) {
	const ts = M.E0.filter((r) => r.event === ev).sort((a, b) => +a.place - +b.place);
	const F = M.mx.ev?.[ev];
	let campo: { a: string; field: number; t32: number; k: number; t: number; wr: number | null; g: number; w: number }[] | null = null;
	let top32: { a: string; k: number }[] | null = null;
	if (F) {
		campo = Object.entries(F.fam)
			.filter(([a, v]) => a !== 'Otros' && v[0] >= 3)
			.map(([a, v]) => ({ a, field: v[0] / F.n, t32: v[1] / 32, k: v[0], t: v[1], wr: v[4] ? v[3] / v[4] : null, g: v[4], w: v[3] }))
			.sort((x, y) => y.t32 - x.t32 || y.field - x.field);
	} else {
		const c: Record<string, number> = {};
		ts.forEach((r) => {
			const a = famDe(M, r.team_id);
			c[a] = (c[a] || 0) + 1;
		});
		top32 = Object.entries(c).filter(([a]) => !a.startsWith('Otros')).sort((x, y) => y[1] - x[1]).map(([a, k]) => ({ a, k }));
	}
	return { ts, r0: ts[0], n: F?.n ?? 0, campo, top32, br: M.mx.br?.[ev] ?? null };
}

/* ---------- cuadro final ---------- */
type Nodo = { ri: number; m?: [number, number, number]; bye?: number; ch: Nodo[]; y: number };
/** Árbol reconstruido desde la final; los byes quedan como "pasa directo". */
export function cuadro(BRd: [number, number, number][]) {
	const R = [...new Set(BRd.map((m) => m[0]))].sort((a, b) => a - b), nR = R.length, LB = ['Final', 'Semifinales', 'Cuartos', 'Octavos'];
	const byR = R.map((j) => BRd.filter((m) => m[0] === j));
	const find = (ri: number, p: number) => (ri < 0 ? null : byR[ri].find((m) => m[1] === p) || null);
	const build = (ri: number, m: [number, number, number]): Nodo => {
		const node: Nodo = { ri, m, ch: [], y: 0 };
		if (ri > 0)
			[m[1], m[2]].forEach((p) => {
				const c = find(ri - 1, p);
				node.ch.push(c ? build(ri - 1, c) : { ri: ri - 1, bye: p, ch: [], y: 0 });
			});
		return node;
	};
	const root = build(nR - 1, byR[nR - 1][0]);
	const BH = 58, GAP = 12, CW = 232, CG = 44, PAD = 26;
	let leaf = 0;
	const nodes: Nodo[] = [];
	const place = (n: Nodo) => {
		if (!n.ch.length) {
			n.y = leaf * (BH + GAP);
			leaf++;
		} else {
			n.ch.forEach(place);
			n.y = (n.ch[0].y + n.ch[n.ch.length - 1].y) / 2;
		}
		nodes.push(n);
	};
	place(root);
	const H = leaf * (BH + GAP) - GAP, W = nR * CW + (nR - 1) * CG;
	const size = byR[0].length * 2 + nodes.filter((n) => n.bye).length;
	const X = (ri: number) => ri * (CW + CG);
	const hayBye = nodes.some((n) => n.bye);
	return {
		W, H: H + PAD, CW, BH, PAD, X, nodes, nR,
		cabeceras: R.map((_, ri) => ({ x: X(ri), t: ri === 0 && hayBye ? 'Primera ronda · Top ' + size : LB[nR - 1 - ri] || 'Ronda' })),
		lineas: nodes.flatMap((n) =>
			n.ch.map((c) => {
				const x1 = X(c.ri) + CW, y1 = PAD + c.y + BH / 2, x2 = X(n.ri), y2 = PAD + n.y + BH / 2, xm = x1 + CG / 2;
				return 'M' + x1 + ' ' + y1 + ' H' + xm + ' V' + y2 + ' H' + x2;
			})
		)
	};
}

/** Tabla de todos los equipos (filtro por torneo y búsqueda). */
export const filasEquipos = (M: Meta, ev: string, q: string) => {
	const qq = q.toLowerCase();
	return M.E.filter((r) => (!ev || r.event === ev) && (!qq || (r.player + ' ' + r.mons).toLowerCase().includes(qq)))
		.map((r) => ({ ...r, arquetipo: M.AQA[r.team_id] || '' }))
		.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.event.localeCompare(b.event) || +a.place - +b.place));
};
