/* Cálculos de Tendencias: series por semana, evolución de sets, cambios fuertes, noticias y Global Challenge. */
import type { Meta } from './core.ts';
import type { Noticia, Serie, Spread } from './tipos.ts';
import { fisher } from './estadistica.ts';
import { disp, esPiedra, spISO, weekKey } from './formato.ts';
import { spreadsVel, type SV } from './pokemon.ts';

export const COLORS = ['var(--accent)', 'var(--sun)', 'var(--up)', 'var(--tr)', 'var(--rain)', 'var(--down)'];
/** Fila de una serie semanal: lo que pinta <Lineas>. */
export type FilaSem = { semana: string; nombre: string; equipos: number; total: number; pct: number };

type SetW = Meta['SETW'];
const EARLY0 = (w: string) => w <= '2026-10-04', LATE0 = (w: string) => w >= '2026-10-18';

export const pfmt = (p: number) => (p < 0.0001 ? '<0.01%' : p < 0.01 ? (p * 100).toFixed(2) + '%' : p < 0.1 ? (p * 100).toFixed(1) + '%' : Math.round(p * 100) + '%');

/* ---------- sets por semana ---------- */
export function setRows(M: Meta, p: string, kind: string, names: string[], W: SetW = M.SETW): FilaSem[] {
	const out: FilaSem[] = [];
	names.forEach((nm) =>
		M.WEEKS.forEach((w) => {
			const t = W.n[p + '|' + w] || 0, e = W.c[kind + '|' + p + '|' + nm + '|' + w] || 0;
			out.push({ semana: w, nombre: nm, equipos: e, total: t, pct: t ? e / t : 0 });
		})
	);
	return out;
}
const SOIX = new WeakMap<SetW, Record<string, Record<string, number>>>();
export function setOpts(p: string, kind: string, W: SetW): [string, number][] {
	let ix = SOIX.get(W);
	if (!ix) {
		const nx: Record<string, Record<string, number>> = {};
		Object.entries(W.c).forEach(([k, v]) => {
			const [kd, pp, nm] = k.split('|');
			const t = (nx[kd + '|' + pp] ||= {});
			t[nm] = (t[nm] || 0) + v;
		});
		SOIX.set(W, nx);
		ix = nx;
	}
	return Object.entries(ix[kind + '|' + p] || {}).sort((a, b) => b[1] - a[1]);
}
function pooled(M: Meta, p: string, kind: string, nm: string, f: (w: string) => boolean, W: SetW = M.SETW) {
	let a = 0, t = 0;
	M.WEEKS.filter(f).forEach((w) => {
		a += W.c[kind + '|' + p + '|' + nm + '|' + w] || 0;
		t += W.n[p + '|' + w] || 0;
	});
	return { v: t ? a / t : 0, t };
}

/* ---------- spreads por semana ---------- */
const bulkOf = (r: Spread) => (+r.hp || 0) + (+r.def_ || 0) + (+r.spd || 0);
export const SPRF = ['Vel. máx (32)', 'Bulk 20+', 'At. Esp. máx', 'Ataque máx', 'Vel. 0 (TR)'];
const sprHas: Record<string, (r: Spread) => boolean> = {
	'Vel. máx (32)': (r) => +r.spe >= 32, 'Bulk 20+': (r) => bulkOf(r) >= 20, 'At. Esp. máx': (r) => +r.spa >= 32, 'Ataque máx': (r) => +r.atk >= 32, 'Vel. 0 (TR)': (r) => +r.spe === 0
};
export const conteoSpreads = (M: Meta) => {
	const c: Record<string, number> = {};
	M.SPd0.forEach((r) => {
		if (r.hp !== '') c[r.forma] = (c[r.forma] || 0) + 1;
	});
	return c;
};
const sprDe = (M: Meta, f: string, w: string) => M.SPd0.filter((r) => r.forma === f && r.hp !== '' && weekKey(spISO(r)) === w);
export function sprRows(M: Meta, f: string, names: string[]): FilaSem[] {
	const out: FilaSem[] = [];
	names.forEach((nm) =>
		M.WEEKS.forEach((w) => {
			const rs = sprDe(M, f, w), e = rs.filter(sprHas[nm]).length;
			out.push({ semana: w, nombre: nm, equipos: e, total: rs.length, pct: rs.length ? e / rs.length : 0 });
		})
	);
	return out;
}
/** Sets (o spreads) de esa forma por fin de semana. */
export const nSemana = (M: Meta, p: string, spreads: boolean) => (w: string) => (spreads ? sprDe(M, p, w).length : M.SETF.n[p + '|' + w] || 0);

/* ---------- los cambios más fuertes (septiembre frente a lo reciente) ---------- */
export type Cambio = { p: string; k: string; nm: string; e: number; l: number; et: number; lt: number; d: number; pv: number };
export function cambiosFuertes(M: Meta, SCNT: Record<string, number>): Cambio[] {
	const out: Omit<Cambio, 'pv'>[] = [];
	Object.keys(M.FCNT).forEach((p) =>
		['m', 'i'].forEach((k) =>
			setOpts(p, k, M.SETF)
				.filter(([nm]) => !(k === 'i' && esPiedra(nm)))
				.forEach(([nm]) => {
					const e = pooled(M, p, k, nm, EARLY0, M.SETF), l = pooled(M, p, k, nm, LATE0, M.SETF);
					if (e.t >= 8 && l.t >= 8 && Math.abs(l.v - e.v) >= 0.25) out.push({ p, k, nm, e: e.v, l: l.v, et: e.t, lt: l.t, d: l.v - e.v });
				})
		)
	);
	const base = out
		.sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
		.slice(0, 14)
		.map((x) => ({ ...x, pv: M.testAB({ t: x.k as 'm' | 'i', p: x.p, n: x.nm, f: 1 }).p }))
		.filter((x) => x.pv < 0.05);
	const add: Cambio[] = [];
	Object.keys(SCNT).forEach((f) =>
		SPRF.forEach((nm) => {
			const rs = M.SPd0.filter((r) => r.forma === f && r.hp !== '');
			const A = rs.filter((r) => spISO(r) <= '2026-10-05'), B = rs.filter((r) => spISO(r) >= '2026-10-12');
			if (A.length < 8 || B.length < 8) return;
			const ka = A.filter(sprHas[nm]).length, kb = B.filter(sprHas[nm]).length, e = ka / A.length, l = kb / B.length, pv = fisher(ka, A.length - ka, kb, B.length - kb);
			if (Math.abs(l - e) >= 0.25 && pv < 0.05) add.push({ p: f, k: 's', nm, e, l, et: A.length, lt: B.length, d: l - e, pv });
		})
	);
	return base.concat(add).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 16);
}

/* ---------- noticias ---------- */
/** Proporción temprana y tardía de una serie (lo que se lee como "antes → ahora"). */
export function arPooled(M: Meta, x: Serie, e: Noticia): [number, number] {
	const LE = e.d ? weekKey(e.d) : null;
	const EARLY = (w: string) => (e.ew ? w >= weekKey(e.ew[0]) && w <= weekKey(e.ew[1]) : EARLY0(w));
	const LATE = (w: string) => (e.lw ? w >= weekKey(e.lw) : LATE0(w)) && (!LE || w <= LE);
	if (x.t === 'mega') {
		const f = (g: (w: string) => boolean) => {
			let a = 0, t = 0;
			M.WEEKS.filter(g).forEach((w) => {
				const r = M.semana.find((r) => r.tipo === 'mega' && r.nombre === x.n && r.semana === w);
				a += r ? r.equipos : 0;
				t += M.semana.find((r) => r.semana === w)?.total || 0;
			});
			return t ? a / t : 0;
		};
		return [f(EARLY), f(LATE)];
	}
	if (x.t === 'arq') {
		const f = (g: (w: string) => boolean) => {
			const rs = M.E0.filter((r) => g(weekKey(r.date)));
			return rs.length ? rs.filter((r) => M.AQA[r.team_id] === x.n).length / rs.length : 0;
		};
		return [f(EARLY), f(LATE)];
	}
	if (x.t === 'famhas') {
		const f = (g: (w: string) => boolean) => {
			const rs = M.E0.filter((r) => g(weekKey(r.date)) && M.AQA[r.team_id] === x.a);
			return rs.length ? rs.filter((r) => M.famHas(r, x)).length / rs.length : 0;
		};
		return [f(EARLY), f(LATE)];
	}
	if (x.t === 'bulk' || x.t === 'spemax') {
		const t = M.testAB({ ...x, cut: x.cut || '2026-10-01' }, e.d);
		return [t.ka / (t.na || 1), t.kb / (t.nb || 1)];
	}
	const W = x.f ? M.SETF : M.SETW;
	return [pooled(M, x.p!, x.t, x.n!, EARLY, W).v, pooled(M, x.p!, x.t, x.n!, LATE, W).v];
}

/** Velocidades que superan por poco a una versión común de otro Pokémon (para las noticias con bench). */
export function benchLinks(M: Meta) {
	const SVs = spreadsVel(M);
	const SVF: Record<string, SV[]> = {};
	SVs.forEach((s) => (SVF[s.f] ||= []).push(s));
	const byV: Record<string, SV[]> = {};
	SVs.forEach((s) => (byV[s.ver] ||= []).push(s));
	type Anc = { f: string; ver: string; v: number; k: number; n: number };
	const anch: Anc[] = [];
	Object.entries(byV).forEach(([ver, arr]) => {
		if (arr.length < 4) return;
		const c: Record<number, number> = {};
		arr.forEach((s) => (c[s.eff] = (c[s.eff] || 0) + 1));
		Object.entries(c).forEach(([v, k]) => {
			if (k >= 4 && k / arr.length >= 0.3) anch.push({ f: arr[0].f, ver, v: +v, k, n: arr.length });
		});
	});
	const raw: { s: SV; sc: string; t: Anc }[] = [];
	SVs.forEach((s) => {
		if (s.sp >= 32 || s.sp < 2) return;
		const n1 = anch.filter((a) => a.f !== s.f && a.v < s.eff && s.eff <= a.v + 3).sort((a, b) => b.v - a.v)[0];
		if (n1) raw.push({ s, sc: 'neutral', t: n1 });
		if (s.tw && !s.tr && s.sp >= 4) {
			const e2 = s.eff * 2;
			const n2 = anch.filter((a) => a.f !== s.f && a.v < e2 && e2 <= a.v + 4).sort((a, b) => b.v - a.v)[0];
			if (n2) raw.push({ s, sc: 'tw', t: n2 });
		}
	});
	const g: Record<string, { f: string; sc: string; t: Anc; k: number; v: number[] }> = {};
	raw.forEach((x) => {
		const o = (g[x.s.f + '|' + x.sc + '|' + x.t.ver + '|' + x.t.v] ||= { f: x.s.f, sc: x.sc, t: x.t, k: 0, v: [] });
		o.k++;
		o.v.push(x.s.raw);
	});
	return Object.values(g)
		.filter((o) => o.k >= 2)
		.map((o) => ({ ...o, vs: Math.min(...o.v) === Math.max(...o.v) ? String(o.v[0]) : Math.min(...o.v) + '–' + Math.max(...o.v) }));
}
export type BenchLink = ReturnType<typeof benchLinks>[number];
export const verName = (M: Meta, v: string) => {
	const [f, l] = v.split('|');
	return M.formName(f) + (l ? ' · ' + l : '');
};

/* ---------- Global Challenge II ---------- */
export type GC = { place: string; rating: string; player: string; post: string; mons: string; familia: string; sets: string; sp: string };
const bs = (m: string) => m.trim().replace(/-Mega(-[XYZ])?$/, '').replace(/-Eternal$/, '');
export type Pesa = { n: string; img: string; t: number; g: number; tip: string; o?: boolean };
export function globalChallenge(M: Meta, G: GC[]) {
	const N = G.length;
	const T = M.E0.filter((r) => r.date >= M.W2), NT = T.length;
	const fc: Record<string, number> = {}, tc: Record<string, number> = {};
	G.forEach((r) => (fc[r.familia] = (fc[r.familia] || 0) + 1));
	T.forEach((r) => {
		let a = M.AQA[r.team_id] || 'Otros';
		if (a.startsWith('Otros')) a = 'Otros';
		tc[a] = (tc[a] || 0) + 1;
	});
	const fams: Pesa[] = [...new Set([...Object.keys(fc), ...Object.keys(tc)])]
		.map((a) => ({
			n: a === 'Otros' ? 'Fuera de las familias' : arqN(a), img: a === 'Otros' ? '' : M.FORM_A(a), t: (tc[a] || 0) / NT, g: (fc[a] || 0) / N,
			tip: (fc[a] || 0) + ' de ' + N + ' en el GC · ' + (tc[a] || 0) + ' de ' + NT + ' en torneos', o: a === 'Otros'
		}))
		.filter((r) => r.t >= 0.03 || r.g >= 0.03)
		.sort((x, y) => +!!x.o - +!!y.o || y.g - x.g || y.t - x.t);
	const oc: Record<string, number> = {};
	G.filter((r) => r.familia === 'Otros').forEach((r) => r.mons.split(' / ').forEach((m) => (oc[bs(m)] = (oc[bs(m)] || 0) + 1)));
	const no = fc.Otros || 0;
	const otros = no ? 'Lo más repetido en los ' + no + ' equipos fuera de familias: ' + Object.entries(oc).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([m, c]) => disp(m) + ' ' + c).join(', ') + '.' : '';
	const gp: Record<string, number> = {}, tp: Record<string, number> = {};
	G.forEach((r) => new Set(r.mons.split(' / ').map(bs)).forEach((m) => (gp[m] = (gp[m] || 0) + 1)));
	T.forEach((r) => new Set(r.mons.split(' / ').map(bs)).forEach((m) => (tp[m] = (tp[m] || 0) + 1)));
	const pks: Pesa[] = [...new Set([...Object.keys(gp), ...Object.keys(tp)])]
		.map((m) => ({ n: disp(m), img: m, t: (tp[m] || 0) / NT, g: (gp[m] || 0) / N, tip: (gp[m] || 0) + ' de ' + N + ' en el GC · ' + (tp[m] || 0) + ' de ' + NT + ' en torneos' }))
		.filter((r) => r.g >= 0.15 || r.t >= 0.15)
		.sort((x, y) => y.g - y.t - (x.g - x.t));
	/* núcleo de cada familia con y sin mega, para el brillo dorado */
	const nucleo = (a: string) => (M.CORE[a] ? new Set([...M.CORE[a]].flatMap((x) => [x, bs(x)])) : undefined);
	return { N, NT, conSets: G.filter((r) => +r.sets).length, conSP: G.filter((r) => +r.sp).length, fams, otros, pks, nucleo };
}
import { arqName as arqN } from './familias.ts';
