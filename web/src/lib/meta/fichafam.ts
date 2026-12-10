/* Cálculos de Familias: mejores equipos, control de velocidad, anatomía y sets de la familia. */
import type { Meta } from './core.ts';
import type { SetFila, Spread } from './tipos.ts';
import { baseOf, disp, megaLabel, spISO } from './formato.ts';
import { habilidadVel, ladderDe, setterOf } from './pokemon.ts';

const mvsOf = (r: SetFila) => [r.move1, r.move2, r.move3, r.move4].filter(Boolean);

/* ---------- mejores equipos (agrupa los que llevan los mismos seis) ---------- */
export type Dif = { pk: string; add: string[]; rem: string[]; it?: [string, string] | null; na?: [string, string] | null; fc?: [string, string, string, string] };
export function mejoresEquipos(M: Meta) {
	const SS: Record<string, Record<string, SetFila>> = {};
	M.S.forEach((r) => ((SS[r.team_id] ||= {})[r.pokemon] = r));
	const sig = (r: SetFila) => [r.item, r.nature, r.ability, [r.move1, r.move2, r.move3, r.move4].sort().join('/')].join('|');
	const g: Record<string, (typeof M.indice)[number][]> = {};
	M.indice.forEach((r) => (g[r.mons.split(' / ').map(baseOf).sort().join('|')] ||= []).push(r));
	const stn = (it: string) => (/ite( [XYZ])?$/.test(it || '') && it !== 'Eviolite' ? it : '');
	const fm = (r0: SetFila, st: string) => {
		const l = (st.match(/ ([XYZ])$/) || [])[1];
		return st ? r0.pokemon.replace(/-Eternal$/, '') + '-Mega' + (l ? '-' + l : '') : r0.pokemon;
	};
	return Object.values(g)
		.map((rs) => {
			rs.sort(M.cmpRes);
			const b = rs[0], bs = SS[b.team_id] || {};
			const dd: (Dif[] | null)[] = [[]];
			const difs: string[] = [];
			rs.slice(1).forEach((r) => {
				const o = SS[r.team_id];
				if (!o) {
					difs.push('sin sets de ' + r.event);
					dd.push(null);
					return;
				}
				const d: string[] = [], ds: Dif[] = [];
				Object.keys(bs).forEach((pk) => {
					const x = bs[pk], y = o[pk];
					if (!y || sig(x) === sig(y)) return;
					const mx = [x.move1, x.move2, x.move3, x.move4], my = [y.move1, y.move2, y.move3, y.move4];
					const add = my.filter((m) => m && !mx.includes(m)), rem = mx.filter((m) => m && !my.includes(m));
					const parts: string[] = [];
					if (add.length) parts.push(add.join(', ') + ' en vez de ' + rem.join(', '));
					if (x.item !== y.item) parts.push(y.item + ' en vez de ' + x.item);
					if (x.nature !== y.nature) parts.push(y.nature + ' en vez de ' + x.nature);
					d.push(disp(pk) + ': ' + parts.join('; '));
					if (stn(x.item) !== stn(y.item)) ds.push({ pk, add: [], rem: [], fc: [fm(y, stn(y.item)), fm(x, stn(x.item)), y.item, x.item] });
					else
						ds.push({ pk, add: add.slice().sort(), rem: rem.slice().sort(), it: x.item !== y.item ? [y.item, x.item] : null, na: x.nature !== y.nature ? [y.nature, x.nature] : null });
				});
				dd.push(ds);
				difs.push(d.length ? r.place + '.º ' + r.event + ' — ' + d.join(' · ') : r.place + '.º ' + r.event + ' — idéntico');
			});
			return {
				dd, mons: b.mons, arquetipo: b.arquetipo, indice: b.indice, n: rs.length, paste: b.paste, rs,
				dif: rs.length === 1 ? '—' : difs.every((x) => x.endsWith('idéntico')) ? 'Todos idénticos' : difs.join(' | ')
			};
		})
		.sort((a, b) => M.cmpRes(a.rs[0], b.rs[0]))
		.slice(0, 30);
}
export type Grupo = ReturnType<typeof mejoresEquipos>[number];

/* ---------- control de velocidad por familia ---------- */
export function controlVel(M: Meta) {
	type T = { tw: number; tr: number; icy: number; scarf: number; abil: number; st: Record<string, boolean>; abl: SetFila[] };
	const tm: Record<string, T> = {};
	M.S.forEach((r) => {
		const t = (tm[r.team_id] ||= { tw: 0, tr: 0, icy: 0, scarf: 0, abil: 0, st: {}, abl: [] });
		const m = mvsOf(r);
		if (m.includes('Tailwind')) t.tw = 1;
		if (m.includes('Trick Room')) t.tr = 1;
		if (m.includes('Icy Wind') || m.includes('Electroweb')) t.icy = 1;
		if (r.item === 'Choice Scarf') t.scarf = 1;
		const st = setterOf(r.ability, M.formOf(r));
		(Object.keys(st) as (keyof typeof st)[]).forEach((k) => {
			if (st[k]) t.st[k] = true;
		});
		t.abl.push(r);
	});
	Object.values(tm).forEach((t) => (t.abil = t.abl.some((r) => habilidadVel({ ...r, forma: M.formOf(r) }, t.st)) ? 1 : 0));
	type G = { arquetipo: string; equipos: number; tw: number; tr: number; icy: number; scarf: number; abil: number; nada: number };
	const g: Record<string, G> = {};
	Object.entries(tm).forEach(([id, t]) => {
		const a = M.AQA[id];
		if (!a || a.startsWith('Otros')) return;
		const o = (g[a] ||= { arquetipo: a, equipos: 0, tw: 0, tr: 0, icy: 0, scarf: 0, abil: 0, nada: 0 });
		o.equipos++;
		(['tw', 'tr', 'icy', 'scarf', 'abil'] as const).forEach((k) => (o[k] += t[k]));
		if (!t.tw && !t.tr && !t.icy && !t.scarf && !t.abil) o.nada++;
	});
	return Object.values(g)
		.filter((o) => o.equipos >= 5)
		.map((o) => ({
			...o, p_tw: o.tw / o.equipos, p_tr: o.tr / o.equipos, p_icy: o.icy / o.equipos, p_scarf: o.scarf / o.equipos, p_abil: o.abil / o.equipos, p_nada: o.nada / o.equipos
		}))
		.sort((a, b) => b.equipos - a.equipos);
}

/* ---------- anatomía ---------- */
export type Reg = { k: number; t8: number; g: number; w: number; e: number };
export type Op = Reg & {
	f: string; fs?: string[]; combo?: boolean; mega?: boolean; sem?: number[]; rest: Reg; p: number; rol?: string[];
	ej?: { t: string; pl: string; u: string };
	con?: { s: string; p: number }[]; sus?: { s: string }[];
	gana?: Mx[]; pierde?: Mx[];
};
type Mx = { vs: string; g: number; wr: number; gr: number; wrr: number; p: number };
export type Hueco = { tipo: string; label?: string; cover: number | null; ops: Op[]; otros?: Reg };
export type Notable = {
	t: string; pl: string; att?: number; m: string; fs: string[]; n_glob: number; oth?: string[]; anade: string[]; falta: string[];
	clima_mega?: [string, string][]; clima_base?: [string, string][]; dep?: { p: string; mv: string[] }[]; u?: string; place?: number;
};
export type Anat = { a: string; all: Reg; fixed: { f: string; p: number; alt?: string[]; rol?: string[] }[]; slots: Hueco[]; sem?: number[]; wk: string[]; notables?: Notable[] };

export const adjOf = (o: Reg | undefined) => (o && o.g ? (o.w - o.e) / o.g : 0);
export const pD = (a: Reg, b: Reg) => {
	if (!a.g || !b.g) return 1;
	const d = adjOf(a) - adjOf(b), se = Math.sqrt(0.375 / a.g + 0.375 / b.g), z = Math.abs(d) / se, t = 1 / (1 + (0.3275911 * z) / Math.SQRT2),
		y = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
	return y * Math.exp((-z * z) / 2);
};
export const pTxt = (p: number) => (p < 0.001 ? 'p<0.1%' : 'p=' + (p < 0.1 ? (p * 100).toFixed(1) : Math.round(p * 100)) + '%');
export const comboName = (fs: string[]) => (!fs.length ? 'Sin mega' : fs.length === 1 ? 'Solo ' + megaLabel(fs[0]) : fs.map(megaLabel).join(' + '));
export const relName = (f: string) => (f.includes('-Mega') ? megaLabel(f) : disp(f));
const optName = (f: string, slot: Hueco, fixed: Anat['fixed']) => {
	if (f.includes('-Mega')) return megaLabel(f);
	const hasMega = slot.ops.some((x) => x.f.startsWith(f + '-Mega')) || fixed.some((x) => x.f.startsWith(f + '-Mega'));
	return disp(f) + (hasMega ? ' (sin mega)' : '');
};
export const CLIMA: Record<string, string> = { sol: 'sol', nieve: 'nieve', lluvia: 'lluvia', arena: 'arena' };

export type OpV = Op & { d: number; name: string; sg: boolean; best: boolean; tend: { vals: number[]; lab: string; title: string } | null };
/** Cada hueco con su veredicto y sus opciones listas para pintar. */
export function huecos(M: Meta, o: Anat) {
	const A = o.all;
	return o.slots.map((sl, i) => {
		const ops0 = sl.ops.map((x) => ({ ...x, d: adjOf(x) - adjOf(x.rest), name: x.combo ? comboName(x.fs || []) : optName(x.f, sl, o.fixed) }));
		const pop = ops0.slice().sort((a, b) => b.k - a.k)[0];
		const ok = ops0.filter((x) => x.k >= 8);
		let best: (typeof ops0)[number] | null = null;
		let veredicto = '', vtitle = '';
		if (sl.tipo === 'mega') {
			veredicto = 'Más usada: <b>' + pop.name + '</b> (' + pct0(pop.k / A.k) + ').';
			const cand = ok.length > 1 ? ok.slice().sort((a, b) => (b.d * b.g) / (b.g + 60) - (a.d * a.g) / (a.g + 60))[0] : null;
			if (cand && cand !== pop && cand.d - pop.d >= 0.03) {
				const p = pD(cand, pop);
				vtitle = 'Diferencia entre ambas: ' + pTxt(p);
				if (p < 0.05) {
					best = cand;
					veredicto += ' <b>' + cand.name + '</b> rinde mejor (' + spp(cand.d) + ' frente a ' + spp(pop.d) + ') y la diferencia es clara.';
				} else veredicto += ' <b>' + cand.name + '</b> tiene mejores números, pero son ' + cand.k + ' equipos: puede ser azar.';
			} else if (pop.k >= 8 && pop.p < 0.05) {
				if (pop.d > 0) best = pop;
				veredicto += ' Y rinde ' + (pop.d > 0 ? 'mejor' : 'peor') + ' que las demás (' + spp(pop.d) + ').';
			} else if (ok.length > 1) veredicto += ' Ninguna rinde claramente mejor que otra.';
		} else {
			const sig = ops0.filter((x) => x.k >= 8 && x.p < 0.05).sort((a, b) => a.p - b.p);
			if (sig.length) veredicto = 'Diferencia clara: ' + sig.map((x) => '<b>' + x.name + '</b> (' + spp(x.d) + ')').join(', ') + '.';
		}
		const ops: OpV[] = ops0.map((x) => {
			const sg = x.k >= 8 && x.p < 0.05;
			let tend: OpV['tend'] = null;
			if (x.sem && o.sem) {
				const sem = o.sem;
				const vals = x.sem.map((v, j) => (sem[j] >= 3 ? v / sem[j] : 0));
				const L = o.wk.map((w) => w >= M.CORTE_ANAT), sum = (arr: number[], f: (j: number) => boolean) => arr.reduce((a, v, j) => a + (f(j) ? v : 0), 0);
				const lA = sum(sem, (j) => L[j]), eA = sum(sem, (j) => !L[j]), lK = sum(x.sem, (j) => L[j]), eK = sum(x.sem, (j) => !L[j]);
				let lab = 'estable';
				if (lA >= 8 && eA >= 8) {
					const d = lK / lA - eK / eA;
					lab = d >= 0.15 ? '▲ en alza' : d <= -0.15 ? '▼ a la baja' : 'estable';
				} else lab = 'poco historial';
				const mxw = Math.max(...x.sem);
				if (x.k >= 5 && mxw / x.k >= 0.75 && x.sem.filter((v) => v > 0).length <= 2) lab = 'casi todo en un fin de semana';
				tend = { vals, lab, title: 'Uso dentro de la familia por fin de semana: ' + o.wk.map((w, j) => fmtD(w) + ' ' + x.sem![j] + '/' + sem[j]).join(' · ') };
			}
			return { ...x, sg, best: (x === best || (sl.tipo !== 'mega' && sg)) && x.d > 0, tend };
		});
		const cv = sl.tipo === 'mega' ? 'cada equipo lleva una' : sl.tipo === 'frecuente' ? '50–85% de los equipos · se suman, no compiten' : sl.tipo === 'variable' ? 'menos del 50% · se suman, no compiten' : 'se llena en el ' + pct0(sl.cover) + ' de los equipos';
		return { sl, titulo: sl.label || 'Hueco ' + (i + 1), cv, veredicto, vtitle, ops };
	});
}

/* ---------- sets de la familia (solo lo publicado) ---------- */
type Cnt = [string, number][];
const cnt = (arr: string[]): Cnt => {
	const c: Record<string, number> = {};
	arr.forEach((v) => {
		if (v) c[v] = (c[v] || 0) + 1;
	});
	return Object.entries(c).sort((x, y) => y[1] - x[1]);
};
const mvs = (r: SetFila) => [...new Set(mvsOf(r))];

/** Miembros de la familia (formas en el 10%+ de sus equipos) y la ventana de tiempo usada. */
export function miembros(M: Meta, a: string) {
	const tids = new Set(M.AQ.filter((r) => r.arquetipo === a).map((r) => r.team_id));
	const all = M.S0.filter((r) => tids.has(r.team_id));
	const tN = (c: string) => new Set(all.filter((r) => r.date >= c).map((r) => r.team_id)).size;
	const WC = tN(M.W2) >= 10 ? M.W2 : tN(M.SPCUT) >= 10 ? M.SPCUT : '';
	const rs = WC ? all.filter((r) => r.date >= WC) : all;
	const nt = new Set(rs.map((r) => r.team_id)).size;
	const g: Record<string, SetFila[]> = {};
	rs.forEach((r) => (g[M.formOf(r)] ||= []).push(r));
	const mem = Object.entries(g)
		.map(([f, L]) => ({ f, L, te: new Set(L.map((r) => r.team_id)).size }))
		.filter((o) => o.te / nt >= 0.1)
		.sort((x, y) => y.te - x.te);
	return { tids, WC, nt, mem };
}
export type Miembro = ReturnType<typeof miembros>['mem'][number];

const KS = ['hp', 'atk', 'def_', 'spa', 'spd', 'spe'] as const;
export const LS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];

/** Todo lo que muestra la tarjeta de un miembro. */
export function fichaMiembro(M: Meta, a: string, tids: Set<string>, WC: string, nt: number, { f, L, te }: Miembro) {
	const n = L.length;
	const inWin = (r: SetFila) => !WC || r.date >= WC;
	const SPRC = M.SPW;
	const sps = SPRC.filter((r) => r.familia === a && r.hp !== '');
	const spWin = (arr: Spread[]): [Spread[], string] => {
		const a2 = arr.filter((r) => spISO(r) >= M.SPCUT);
		return a2.length >= 3 ? [a2, M.SPCUT] : [arr, ''];
	};
	const op = (e: Cnt) => e.filter(([, k]) => k / n >= 0.05).slice(0, 3).map(([x, k], i) => ({ x, k, alt: i > 0, pc: k < n ? Math.round((k / n) * 100) + '%' : '' }));
	const it = cnt(L.map((r) => r.item)), ab = cnt(L.map((r) => r.ability)), na = cnt(L.map((r) => r.nature));
	/* set exacto más repetido, para copiar */
	const key = (r: SetFila) => [r.item, r.ability, r.nature, ...mvs(r).sort()].join('|');
	const [mk, mv] = cnt(L.map(key))[0];
	const ex = L.find((r) => key(r) === mk)!;
	const spF = sps.filter((r) => r.forma === f);
	const exS = spF.filter((r) => r.nature === ex.nature && r.item === ex.item);
	const spr = cnt(exS.map((r) => r.spread))[0];
	const src = spr ? exS.find((r) => r.spread === spr[0]) : null;
	const copia = {
		title: 'Set exacto que más se repite (' + mv + ' de ' + n + ') en formato Showdown' + (src ? ', con el spread publicado más común para ese objeto y naturaleza' : ', sin stat points publicados para este set'),
		set: { ...ex, forma: f, ...(src ? { hp: src.hp, atk: src.atk, def_: src.def_, spa: src.spa, spd: src.spd, spe: src.spe } : { hp: '0', atk: '0', def_: '0', spa: '0', spd: '0', spe: '0' }) } as unknown as Spread
	};
	/* movimientos: fijos (90%+) y los huecos que quedan */
	const mc = cnt(L.flatMap(mvs));
	const fx = mc.filter(([, k]) => k / n >= 0.9).slice(0, 4).map(([v, k]) => ({ v, k, pc: k < n ? Math.round((k / n) * 100) + '%' : '' }));
	const flex = mc.filter(([, k]) => k / n < 0.9 && k / n >= 0.05).slice(0, 8).map(([v, k]) => ({ v, k, p: k / n }));
	const free = 4 - fx.length;
	/* distinto a la misma forma en otras familias */
	const rest = M.S0.filter((r) => !tids.has(r.team_id) && M.formOf(r) === f && inWin(r));
	const nr = rest.length;
	let dx: { v: string; pa: number; pb: number }[] = [];
	if (nr >= 8) {
		const share = (arr: string[], v: string) => arr.filter((x) => x === v).length;
		const diffs: [string, number, number][] = [];
		[[L.map((r) => r.item), rest.map((r) => r.item)], [L.map((r) => r.nature), rest.map((r) => r.nature)]].forEach(([A, B]) =>
			cnt(A.concat(B)).forEach(([v]) => {
				const pa = share(A, v) / n, pb = share(B, v) / nr;
				if (Math.abs(pa - pb) >= 0.2) diffs.push([v, pa, pb]);
			})
		);
		const MA = L.map(mvs), MB = rest.map(mvs);
		cnt(MA.flat().concat(MB.flat())).forEach(([v]) => {
			const pa = MA.filter((x) => x.includes(v)).length / n, pb = MB.filter((x) => x.includes(v)).length / nr;
			if (Math.abs(pa - pb) >= 0.2) diffs.push([v, pa, pb]);
		});
		diffs.sort((x, y) => Math.abs(y[1] - y[2]) - Math.abs(x[1] - x[2]));
		dx = diffs.slice(0, 5).map(([v, pa, pb]) => ({ v, pa, pb }));
	}
	/* stat points */
	const allF = SPRC.filter((r) => r.forma === f && r.hp !== '');
	const [pool0, pw0] = spWin(spF), own = pool0.length >= 1;
	const [pool, pw] = own ? [pool0, pw0] : spWin(allF);
	const oth = allF.filter((r) => spISO(r) >= pw && !pool.includes(r));
	const LF = ladderDe(M, f);
	const lad1 = LF && LF.rows.length ? [LF.rows[0].p, ...LF.rows[0].v.map(String)] : null;
	const av = (rs2: Spread[]) => KS.map((k) => rs2.reduce((s2, r) => s2 + (+r[k] || 0), 0) / rs2.length);
	const A = pool.length ? av(pool) : null, B = own && oth.length >= 3 ? av(oth) : null, Lv = lad1 ? lad1.slice(1).map(Number) : null;
	const sv = pool.map((r) => +r.spe_f).filter((x) => x > 0).sort((x, y) => x - y);
	let vel: { med: number; lo: number; hi: number; pct: number } | null = null;
	if (sv.length) {
		const med = sv[Math.floor(sv.length / 2)];
		const ALL = M.SPW.map((r) => +r.spe_f).filter((x) => x > 0).sort((x, y) => x - y);
		let lo = 0;
		while (lo < ALL.length && ALL[lo] < med) lo++;
		vel = { med, lo: sv[0], hi: sv[sv.length - 1], pct: Math.round((100 * lo) / ALL.length) };
	}
	const top = cnt(pool.map((r) => r.nature + '|' + r.spread)).slice(0, 3).map(([k, v]) => {
		const [nat, s2] = k.split('|');
		const ex2 = pool.find((r) => r.nature === nat && r.spread === s2)!;
		const iguales = pool.filter((r) => r.nature === nat && r.spread === s2);
		const nref = iguales.filter((r) => r.tipo === 'Referencia').length;
		return {
			nat, vals: s2.split('/'), v, spe: ex2.spe_f || '–',
			sub: v + ' de ' + pool.length + (nref ? ' · ' + (nref === v ? 'equipo de referencia' : nref + ' de ref.') : ''),
			title: (ex2.hp_f !== '' ? 'Stats: ' + [ex2.hp_f, ex2.atk_f, ex2.def_f, ex2.spa_f, ex2.spd_f, ex2.spe_f].join(' / ') + '. ' : '') + 'Equipos: ' +
				[...new Set(iguales.map((r) => (r.puesto ? r.puesto + '.º ' : '') + r.event + ' (' + fmtD(spISO(r)) + ')'))].slice(0, 6).join(' · ')
		};
	});
	return {
		f, n, te, nt, it: op(it), ab: ab.length ? op(ab) : null, na: op(na), copia, fx, flex, free, dx, nr,
		sp: { pool, pw, own, oth, A, B, Lv, lad1, LF, vel, top }
	};
}
export type FichaMiembro = ReturnType<typeof fichaMiembro>;

/* formato local (evita importar ciclos) */
import { fmtDate as fmtD, pct0 } from './formato.ts';
export const spp = (v: number) => (v > 0 ? '+' : '') + (v * 100).toFixed(1) + ' pts';
