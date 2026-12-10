/* Lo que muestra la pestaña Resumen. */
import type { Meta, NoticiaR } from './core.ts';

export const NIVEL = {
	solida: ['up', 'Dato sólido'],
	probable: ['flat', 'Dato probable'],
	debil: ['down', 'Puede ser azar']
} as const;

export function resumen(M: Meta) {
	const fams = M.rank.filter((r) => !r.otros);

	/* familia que más sube y más baja: últimas 2 semanas vs. el promedio de antes (entre las 12 primeras).
	   Con menos de 3 semanas no hay "antes": no se muestra. */
	const mov = (M.WEEKS.length < 3 ? [] : fams)
		.slice(0, 12)
		.map((r) => {
			const v = M.ARQW(r.arquetipo), n = v.length;
			const rec = (v[n - 1] + v[n - 2]) / 2;
			const old = v.slice(0, n - 2).reduce((a, x) => a + x, 0) / Math.max(1, n - 2);
			return { a: r.arquetipo, d: rec - old, rec, old };
		})
		.sort((a, b) => b.d - a.d);

	const megaMomento = M.tend.filter((o) => o.tipo === 'mega').sort((a, b) => b.reciente - a.reciente)[0];
	const campeon = M.campeones[0];

	/* noticia de la semana: la más reciente que no sea "puede ser azar"; a igual fecha, sólida, prioridad y puntaje */
	const recOf = (e: NoticiaR) => {
		if (!e.s?.length) return 0;
		const v = M.arSeries(e.s[0], e);
		const win = (f: (w: string) => boolean) => {
			const xs = v.filter((x, i): x is number => x != null && f(M.WEEKS[i]));
			return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
		};
		const A = win((w) => w < '2026-10-01'), B = win((w) => w >= '2026-10-01' && w < '2026-10-12'), Cc = win((w) => w >= '2026-10-12');
		if (Cc == null || (A == null && B == null)) return 0;
		const a = A == null ? B! : A, b = B == null ? a : B;
		const d1 = Math.abs(b - a), d2 = Math.abs(Cc - b);
		return d1 + d2 > 0.005 ? d2 / (d1 + d2) : 0;
	};
	const noticias = M.noticias
		.map((e, i) => ({ e, i }))
		.filter((o) => o.e.res && o.e.res.lvl !== 'debil' && o.e.home !== false)
		.map((o) => {
			const r = o.e.res!;
			const size = Math.abs(r.kb / (r.nb || 1) - r.ka / (r.na || 1)), rec = recOf(o.e);
			return { ...o, score: 0.4 * Math.min(1, size / 0.3) + 0.4 * rec + (r.lvl === 'solida' ? 0.2 : 0.1) };
		})
		.sort(
			(a, b) =>
				(a.e.d < b.e.d ? 1 : a.e.d > b.e.d ? -1 : 0) ||
				+(b.e.res!.lvl === 'solida') - +(a.e.res!.lvl === 'solida') ||
				(b.e.pri || 0) - (a.e.pri || 0) ||
				b.score - a.score
		);

	const P = M.tend.filter((o) => o.tipo === 'pokemon');
	return {
		mejor: fams[0] ?? null,
		sube: mov[0] ?? null,
		baja: mov.length ? mov[mov.length - 1] : null,
		megaMomento: megaMomento ?? null,
		campeon: campeon ?? null,
		principal: noticias[0] ?? null,
		otras: noticias.slice(1, 5),
		hayNoticias: M.noticias.length > 0,
		suben: P.slice().sort((a, b) => b.cambio - a.cambio).slice(0, 5),
		bajan: P.slice().sort((a, b) => a.cambio - b.cambio).slice(0, 5)
	};
}
