/* Cálculos de Matchups: resumen por familia, conversión al Top 32, cruces y colores. */
import type { Meta } from './core.ts';
import type { Cruce } from './tipos.ts';

/** "Llega al Top 32": Top 32 reales / esperados por tamaño, frente a la media de las familias. */
export function conversionFam(M: Meta) {
	const cv = M.mx.conv || {};
	let T = 0, X = 0;
	Object.entries(cv).forEach(([k, v]) => {
		if (k !== 'Otros') {
			T += v.t32;
			X += v.e32;
		}
	});
	const base = X ? T / X : 1;
	const o: Record<string, { field: number; t32: number; e32: number; rel: number }> = {};
	Object.entries(cv).forEach(([k, v]) => (o[k] = { ...v, rel: v.e32 ? v.t32 / v.e32 / base : 0 }));
	return o;
}

export type MxS = { a: string; n: number; wr: number; adj: number; eq: number; conv: number | null };
/** Partidas, win rate y puntos sobre lo esperado de cada familia (sin espejos), todo el campo. */
export function resumenMx(M: Meta, CONV: ReturnType<typeof conversionFam>): MxS[] {
	const t: Record<string, { a: string; n: number; w: number; e: number }> = {};
	M.mx.m.forEach(([a, b, n, w, e]) => {
		if (a === b) return;
		const o = (t[a] ||= { a, n: 0, w: 0, e: 0 });
		o.n += n;
		o.w += w;
		o.e += e;
	});
	return Object.values(t)
		.map((o) => ({ a: o.a, n: o.n, wr: o.w / o.n, adj: (o.w - o.e) / o.n, eq: M.mx.cnt[o.a] || 0, conv: CONV[o.a] && o.a !== 'Otros' ? CONV[o.a].rel : null }))
		.sort((x, y) => y.n - x.n);
}

export const statDe = (m: Cruce[], a: string) => {
	let n = 0, w = 0, e = 0;
	m.forEach((x) => {
		if (x[0] === a && x[1] !== a) {
			n += x[2];
			w += x[3];
			e += x[4];
		}
	});
	return n ? { n, wr: w / n, adj: (w - e) / n } : null;
};

export const mxZ = (wr: number, n: number) => (wr - 0.5) / Math.sqrt(0.25 / n) / Math.sqrt(1.5);
export const mxColor = (wr: number, n: number) => {
	const z = mxZ(wr, n), p = Math.min(1, Math.abs(z) / 3) * 80;
	return 'color-mix(in srgb,' + (z > 0 ? 'var(--up)' : 'var(--down)') + ' ' + p.toFixed(0) + '%,var(--panel-2))';
};

/** Cruces de una familia contra cada rival, con margen de error. */
export const barrasMx = (m: Cruce[], a: string, min: number) =>
	m
		.filter((x) => x[0] === a && x[1] !== a && x[2] >= min)
		.map(([, b, n, w, e]) => {
			const wr = w / n;
			return { b, n, w, adj: (w - e) / n, ci: 1.96 * Math.sqrt(Math.max(0.05, wr * (1 - wr)) / n) * Math.sqrt(1.5) };
		})
		.sort((x, y) => y.adj - x.adj);

export const sppMx = (v: number) => (v > 0 ? '+' : '') + (v * 100).toFixed(1) + ' pts';
export const veces = (v: number) => v.toFixed(1).replace('.', ',') + '×';
