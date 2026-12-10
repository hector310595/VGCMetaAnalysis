/* Cálculos de la pestaña Pokémon: ficha (sets, roles, opciones, compañeros, spreads) y velocidad (escalera y duelo). */
import type { Meta } from './core.ts';
import type { SetFila, Spread } from './tipos.ts';
import { baseOf, disp, fmtDate, num, pct0, spISO, tierRank } from './formato.ts';
import BASES from '#lib/generated/bases.json';
import { t8dir } from './t8.ts';

const movs = (r: { move1: string; move2: string; move3: string; move4: string }) => [r.move1, r.move2, r.move3, r.move4].filter(Boolean);

/* ======================= ficha ======================= */

/** Sets por Pokémon (Top 32 y Top 8). */
export function conteoSets(M: Meta) {
	const n: Record<string, number> = {}, n8: Record<string, number> = {};
	M.S.forEach((r) => {
		n[r.pokemon] = (n[r.pokemon] || 0) + 1;
		if (+r.place <= 8) n8[r.pokemon] = (n8[r.pokemon] || 0) + 1;
	});
	return { n, n8, lista: Object.keys(n).sort((a, b) => n[b] - n[a]) };
}

export type Opcion = { cat: string; opcion: string; veces: number; v8: number; pct: number; pct_top8: number | null };
/** % de sets con cada movimiento, objeto, habilidad y naturaleza. */
export function filasSet(sets: SetFila[]): Opcion[] {
	const n = sets.length, n8 = sets.filter((r) => +r.place <= 8).length, c: Record<string, Omit<Opcion, 'pct' | 'pct_top8'>> = {};
	sets.forEach((r) => {
		const t8 = +r.place <= 8;
		const add = (cat: string, v: string) => {
			if (!v) return;
			const o = (c[cat + '|' + v] ||= { cat, opcion: v, veces: 0, v8: 0 });
			o.veces++;
			if (t8) o.v8++;
		};
		movs(r).forEach((m) => add('Movimiento', m));
		add('Objeto', r.item);
		add('Habilidad', r.ability);
		add('Naturaleza', r.nature);
	});
	return Object.values(c).map((o) => ({ ...o, pct: o.veces / n, pct_top8: n8 ? o.v8 / n8 : null })).sort((a, b) => b.veces - a.veces);
}

/** "Fijos" (80%+) y "flexibles" (15–80%) de los movimientos. */
export const nucleoSet = (rs: Opcion[]) => {
	const m = rs.filter((r) => r.cat === 'Movimiento');
	return {
		fijos: m.filter((r) => r.pct >= 0.8).map((r) => r.opcion).join(', ') || 'ninguno',
		flex: m.filter((r) => r.pct < 0.8 && r.pct >= 0.15).map((r) => r.opcion + ' ' + pct0(r.pct)).join(', ') || '—'
	};
};

const tiene = (r: SetFila, c: string, o: string) =>
	c === 'Movimiento' ? movs(r).includes(o) : c === 'Objeto' ? r.item === o : c === 'Habilidad' ? r.ability === o : r.nature === o;

/** Cambio de 12+ puntos entre antes y después del corte medio (solo con 8+ sets en cada lado). */
export function tendenciaOpcion(M: Meta, sel: SetFila[]) {
	const SE = sel.filter((r) => r.date < M.MID), SL = sel.filter((r) => r.date >= M.MID);
	return (r: Opcion) => {
		if (SE.length < 8 || SL.length < 8) return null;
		const a = SE.filter((x) => tiene(x, r.cat, r.opcion)).length / SE.length, b = SL.filter((x) => tiene(x, r.cat, r.opcion)).length / SL.length;
		if (Math.abs(b - a) < 0.12) return null;
		return { a, b, dir: b > a ? 'up' : 'down', title: 'antes del ' + fmtDate(M.MID) + ' ' + pct0(a) + ' → desde el ' + fmtDate(M.MID) + ' ' + pct0(b) };
	};
}

export type Tech = { pokemon: string; cat: string; opcion: string; pct_top8: number; pct_resto: number; dif: number; z: number; senal: 'Fuerte' | 'Moderada' | 'Débil' };
/** Qué lleva más (o menos) en el Top 8 que en el 9.º–32.º; fusiona opciones que van casi siempre juntas. */
export function techsDe(g: Record<string, SetFila[]>): Tech[] {
	const out: Tech[] = [];
	Object.entries(g).forEach(([p, rs]) => {
		const t8 = rs.filter((r) => +r.place <= 8), re = rs.filter((r) => +r.place > 8);
		if (rs.length < 15 || t8.length < 5 || re.length < 5) return;
		const c: Record<string, { cat: string; opcion: string; a: number; b: number; m: Set<number> }> = {};
		const add = (cat: string, v: string, top: boolean, i: number) => {
			if (!v) return;
			const o = (c[cat + '|' + v] ||= { cat, opcion: v, a: 0, b: 0, m: new Set() });
			if (top) o.a++;
			else o.b++;
			o.m.add(i);
		};
		rs.forEach((r, i) => {
			const top = +r.place <= 8;
			movs(r).forEach((m) => add('Movimiento', m, top, i));
			add('Objeto', r.item, top, i);
			add('Naturaleza', r.nature, top, i);
			add('Habilidad', r.ability, top, i);
		});
		const loc: (Tech & { m: Set<number> })[] = [];
		Object.values(c).forEach((o) => {
			if (o.a + o.b < 3) return;
			const p1 = o.a / t8.length, p2 = o.b / re.length, pp = (o.a + o.b) / rs.length;
			const se = Math.sqrt(pp * (1 - pp) * (1 / t8.length + 1 / re.length)), z = se > 0 ? (p1 - p2) / se : 0;
			if (Math.abs(p1 - p2) < 0.08) return;
			if (o.cat !== 'Movimiento' && p1 < p2) return;
			if (p1 > 0.97 && p2 > 0.97) return;
			loc.push({ pokemon: p, cat: o.cat, opcion: o.opcion, m: o.m, pct_top8: p1, pct_resto: p2, dif: p1 - p2, z,
				senal: Math.abs(z) >= 1.96 ? 'Fuerte' : Math.abs(z) >= 1.28 ? 'Moderada' : 'Débil' });
		});
		loc.sort((x, y) => Math.abs(y.z) - Math.abs(x.z));
		const kept: typeof loc = [];
		const jac = (a: Set<number>, b: Set<number>) => {
			let i = 0;
			a.forEach((v) => b.has(v) && i++);
			return i / (a.size + b.size - i);
		};
		loc.forEach((o) => {
			const k = kept.find((x) => x.dif > 0 === o.dif > 0 && jac(x.m, o.m) >= 0.75);
			if (k) {
				k.opcion += ' + ' + o.opcion;
				if (k.cat !== o.cat && !k.cat.includes(o.cat)) k.cat += ' + ' + o.cat;
			} else kept.push(o);
		});
		kept.forEach(({ m: _m, ...o }) => out.push(o));
	});
	return out.sort((x, y) => Math.abs(y.z) - Math.abs(x.z));
}
export function techsTodos(M: Meta) {
	const g: Record<string, SetFila[]> = {};
	M.S.forEach((r) => (g[r.pokemon] ||= []).push(r));
	return techsDe(g);
}

/** Sets completos (objeto + naturaleza + movimientos) que se repiten. */
export function combinaciones(M: Meta, sel: SetFila[]) {
	const c: Record<string, { item: string; nature: string; moves: string; veces: number; top8: number; br: SetFila | null; ejemplo: string }> = {};
	sel.forEach((r) => {
		const mv = movs(r).sort();
		const o = (c[r.item + '|' + r.nature + '|' + mv.join(', ')] ||= { item: r.item, nature: r.nature, moves: mv.join(', '), veces: 0, top8: 0, br: null, ejemplo: '' });
		o.veces++;
		if (+r.place <= 8) o.top8++;
		if (!o.br || M.cmpRes(r, o.br) < 0) {
			o.br = r;
			o.ejemplo = r.place + '.º ' + r.event + ' (' + r.player + ')';
		}
	});
	return Object.values(c)
		.sort((a, b) => b.veces - a.veces || b.top8 - a.top8)
		.map(({ br: _b, ...o }) => o);
}

/** Compañeros más comunes en los equipos de esos sets. */
export function companeros(M: Meta, sel: SetFila[], b: string) {
	const ids = new Set(sel.map((r) => r.team_id));
	const ts = M.E.filter((r) => ids.has(r.team_id));
	const n = ts.length, n8 = ts.filter((r) => +r.place <= 8).length;
	const c: Record<string, [number, number]> = {};
	ts.forEach((r) => {
		const t8 = +r.place <= 8;
		new Set(r.mons.split(' / ').map(baseOf)).forEach((x) => {
			if (x === baseOf(b)) return;
			const o = (c[x] ||= [0, 0]);
			o[0]++;
			if (t8) o[1]++;
		});
	});
	return {
		n,
		filas: Object.entries(c)
			.sort((a, b2) => b2[1][0] - a[1][0])
			.slice(0, 20)
			.map(([x, [k, k8]]) => ({ x, k, k8, a: k / n, t: n8 ? k8 / n8 : null }))
	};
}

/** Datos de cabecera de la ficha: uso, Top 8, win rate, títulos, formas y familias. */
export function cabecera(M: Meta, p: string) {
	const b = baseOf(p);
	const u = M.uso.find((r) => r.pokemon === b);
	let wi = 0, lo = 0;
	M.WR.forEach((r) => {
		if (r.pokemon === b) {
			wi += +r.wins;
			lo += +r.losses;
		}
	});
	const w = wi + lo ? { winrate: wi / (wi + lo), partidas: wi + lo } : null;
	const titulos = M.E.filter((r) => +r.place === 1 && r.mons.split(' / ').some((m) => baseOf(m) === b)).length;
	const fc: Record<string, number> = {};
	M.E.forEach((r) => r.mons.split(' / ').forEach((m) => baseOf(m) === b && (fc[m] = (fc[m] || 0) + 1)));
	const ft = Object.values(fc).reduce((a, c) => a + c, 0);
	const fam: Record<string, number> = {};
	let nt = 0;
	M.E.forEach((r) => {
		if (r.mons.split(' / ').some((m) => baseOf(m) === b)) {
			nt++;
			const a = M.AQA[r.team_id] || 'Otros';
			fam[a] = (fam[a] || 0) + 1;
		}
	});
	return {
		u: u ? { ...u, dir: t8dir(u.pct, u.pct_top8) } : null,
		w,
		titulos,
		formas: Object.entries(fc).sort((a, b2) => b2[1] - a[1]).map(([f, c]) => ({ f, p: c / ft })),
		familias: Object.entries(fam)
			.filter(([a]) => !a.startsWith('Otros'))
			.sort((x, y) => y[1] - x[1])
			.slice(0, 5)
			.map(([a, c]) => ({ a, p: c / nt }))
	};
}

/* ---------- campo completo (ff.json) ---------- */
const zdiff = (w1: number, g1: number, w2: number, g2: number) => {
	const p1 = w1 / g1, p2 = w2 / g2, p = (w1 + w2) / (g1 + g2);
	const se = Math.sqrt(p * (1 - p) * (1 / g1 + 1 / g2)) * Math.sqrt(1.5);
	return se ? (p1 - p2) / se : 0;
};

/** Variantes de la forma (por naturaleza o movimientos clave) con su uso y win rate. */
export function roles(M: Meta, f: string) {
	const o = M.ff[f];
	if (!o?.roles?.groups.length) return null;
	const R = o.roles, avg = o.W / (o.W + o.L);
	return {
		avg, n: o.n,
		title: 'Variantes según ' + R.dims.map((d) => (d.t === 'N' ? 'la naturaleza' : 'si lleva ' + d.v)).join(' y ') + '. Win rate de todas las rondas.',
		grupos: R.groups.map((g) => {
			const lab = g.vals.map((v, i) => (R.dims[i].t === 'N' ? v : (v === '1' ? 'con ' : 'sin ') + R.dims[i].v)).join(' · ');
			const G = g.W + g.L, wr = G ? g.W / G : 0, z = zdiff(g.W, G, o.W - g.W, o.W + o.L - G);
			return { lab, uso: g.n / o.n, wr, G, clara: Math.abs(z) >= 1.96, part: g.part, fam: g.fam };
		})
	};
}

/** Win rate con cada opción frente a sin ella. */
export function opciones(M: Meta, f: string) {
	const o = M.ff[f];
	if (!o) return null;
	const G = o.W + o.L;
	const CAT: Record<string, string> = { m: 'Movimientos', i: 'Objeto', n: 'Naturaleza', a: 'Habilidad' };
	return {
		G, avg: o.W / G,
		cats: ['m', 'i', 'n', 'a']
			.map((c) => ({
				cat: CAT[c],
				filas: o.opts
					.filter((x) => x[0] === c && x[2] / o.n >= 0.05 && x[2] / o.n <= 0.95)
					.map(([, v, n, w, l]) => {
						const g = w + l, g2 = G - g, w2 = o.W - w;
						const wr2 = g2 ? w2 / g2 : null, z = g2 ? zdiff(w, g, w2, g2) : 0;
						const lv = Math.abs(z) >= 2.58 ? 'clara' : Math.abs(z) >= 1.96 ? 'probable' : '';
						return { v, n, w, l, wr: w / g, wr2, d: g2 ? w / g - w2 / g2 : 0, lv, uso: n / o.n, wo: o.W - w, lo: o.L - l };
					})
					.filter((r): r is typeof r & { wr2: number } => r.wr2 != null)
					.sort((a, b) => b.d - a.d)
			}))
			.filter((x) => x.filas.length)
	};
}

/** Forma con más sets de un Pokémon (para roles y opciones cuando no hay filtro de forma). */
export const formaPrincipal = (M: Meta, sets: SetFila[]) => {
	const c: Record<string, number> = {};
	sets.forEach((r) => {
		const f = M.formOf(r);
		c[f] = (c[f] || 0) + 1;
	});
	return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
};

/* ---------- spreads ---------- */
const ND: Record<string, number> = { Brave: 1, Relaxed: 1, Quiet: 1, Sassy: 1 };
export type Vel = ReturnType<typeof velocidades>[number];
/** Velocidad final por forma: rango, moda, distribución y sus spreads. */
export function velocidades(M: Meta) {
	const g: Record<string, Spread[]> = {};
	M.SPd.forEach((r) => r.spe_f !== '' && (g[r.forma] ||= []).push(r));
	return Object.entries(g)
		.map(([f, rs]) => {
			const v = rs.map((r) => +r.spe_f), c: Record<number, number> = {};
			v.forEach((x) => (c[x] = (c[x] || 0) + 1));
			const top = Object.entries(c).sort((a, b) => b[1] - a[1]);
			return {
				forma: f, n: rs.length, base: +rs[0].spe_base, min: Math.min(...v), moda: +top[0][0], max: Math.max(...v),
				pct_max: rs.filter((r) => +r.spe >= 30).length / rs.length,
				pct_tr: rs.filter((r) => +r.spe === 0 && ND[r.nature]).length / rs.length,
				dist: Object.entries(c).map(([k, n]) => ({ vel: +k, sets: n })).sort((a, b) => a.vel - b.vel),
				rs
			};
		})
		.filter((r) => r.n >= 3)
		.sort((a, b) => b.moda - a.moda);
}

/** Spreads repetidos por forma (naturaleza + stat points) con su mejor resultado. */
export function spreadsTop(M: Meta) {
	const c: Record<string, { forma: string; nature: string; sp: string; stats: string; veces: number; it: Record<string, number>; best: Spread }> = {};
	M.SPd.forEach((r) => {
		const o = (c[r.forma + '|' + r.nature + '|' + r.spread] ||= {
			forma: r.forma, nature: r.nature, sp: r.spread,
			stats: r.hp_f === '' ? '—' : [r.hp_f, r.atk_f, r.def_f, r.spa_f, r.spd_f, r.spe_f].join(' / '), veces: 0, it: {}, best: r
		});
		if (o.veces) {
			const a = tierRank('', r.event), b = tierRank('', o.best.event);
			if (a < b || (a === b && +r.puesto < +o.best.puesto)) o.best = r;
		}
		o.veces++;
		o.it[r.item] = (o.it[r.item] || 0) + 1;
	});
	return Object.values(c)
		.map((o) => ({
			forma: o.forma, nature: o.nature, sp: o.sp, stats: o.stats, veces: o.veces,
			items: Object.entries(o.it).sort((a, b) => b[1] - a[1]).map((e) => e[0] + (e[1] > 1 ? ' (' + e[1] + ')' : '')).join(', '),
			mejor: o.best.tipo === 'Referencia'
				? o.best.event + ' (equipo de referencia, ' + fmtDate(spISO(o.best)) + ')'
				: o.best.resultado + ' · ' + o.best.event + (o.best.owner ? ' (' + o.best.owner + ')' : ''),
			paste: o.best.paste, best: o.best
		}))
		.sort((a, b) => b.veces - a.veces);
}

/** Set en formato Showdown (1 stat point = 8 EVs). */
export function setShowdown(r: Spread) {
	const L = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'], K = ['hp', 'atk', 'def_', 'spa', 'spd', 'spe'] as const;
	const ev = K.map((k, i) => [Math.min(252, (+r[k] || 0) * 8), L[i]] as const).filter((x) => x[0] > 0).map((x) => x[0] + ' ' + x[1]).join(' / ');
	let b = String(r.forma || '').split('-Mega')[0];
	if (b === 'Floette') b = 'Floette-Eternal';
	return disp(b) + (r.item ? ' @ ' + r.item : '') + '\n' + (r.ability ? 'Ability: ' + r.ability + '\n' : '') + 'Level: 50\n' + (ev ? 'EVs: ' + ev + '\n' : '') +
		(r.nature ? r.nature + ' Nature\n' : '') + movs(r).map((m) => '- ' + m).join('\n') + '\n';
}

/* ---------- ladder in-game ---------- */
export const NATX: Record<string, [string, string]> = {
	Lonely: ['Atk', 'Def'], Brave: ['Atk', 'Spe'], Adamant: ['Atk', 'SpA'], Naughty: ['Atk', 'SpD'], Bold: ['Def', 'Atk'], Relaxed: ['Def', 'Spe'],
	Impish: ['Def', 'SpA'], Lax: ['Def', 'SpD'], Timid: ['Spe', 'Atk'], Hasty: ['Spe', 'Def'], Jolly: ['Spe', 'SpA'], Naive: ['Spe', 'SpD'],
	Modest: ['SpA', 'Atk'], Mild: ['SpA', 'Def'], Quiet: ['SpA', 'Spe'], Rash: ['SpA', 'SpD'], Calm: ['SpD', 'Atk'], Gentle: ['SpD', 'Def'],
	Sassy: ['SpD', 'Spe'], Careful: ['SpD', 'SpA']
};
/* La ladder junta las formas de cada especie; donde la inversión las distingue, a cada forma solo se le asignan los repartos de su lado.
   k: tipos de reparto que van a esa forma; nat: naturalezas que se muestran; rapido: solo (true) o sin (false) repartos 32 ataque / 32 Spe. */
type Kind = 'phys' | 'spec' | 'mixed' | 'bulk';
const LADRULE: Record<string, { k: Kind[]; nat?: string[]; rapido?: boolean }> = {
	'Charizard-Mega-X': { k: ['phys', 'mixed'] }, 'Charizard-Mega-Y': { k: ['spec', 'bulk'] },
	'Raichu-Mega-X': { k: ['phys'], nat: ['Jolly'] }, 'Raichu-Mega-Y': { k: ['bulk'], nat: ['Timid'] },
	'Garchomp-Mega-Z': { k: ['spec'] }, 'Garchomp-Mega': { k: ['phys'] }, Garchomp: { k: ['phys'] },
	'Dragonite-Mega': { k: ['spec'] }, Dragonite: { k: ['phys'] },
	'Heatran-Mega': { k: ['spec', 'bulk'], rapido: false },
	Glimmora: { k: ['spec'], rapido: true },
	'Salamence-Mega': { k: ['spec', 'mixed', 'bulk'] }
};
export const ladKey = (f: string) => {
	const k = String(f).replace(/-Mega.*$/, '');
	return k === 'Floette' ? 'Floette-Eternal' : k;
};
const spKind = (v: number[]): Kind => (v[1] >= 10 && v[3] >= 10 ? 'mixed' : v[1] >= 20 ? 'phys' : v[3] >= 20 ? 'spec' : 'bulk');
/* stats finales a nivel 50 (misma fórmula que scripts/spreads_ref.py): IV 31, cada stat point suma 1 */
const ST6 = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
const baseDe = (f: string): number[] | null => {
	const B = BASES as Record<string, number[]>, id = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
	const k = id(f);
	if (B[k]) return B[k];
	const b = id(f.split('-Mega')[0]), suf = k.slice(b.length);  // Tatsugiri-Mega → tatsugiricurlymega
	const alt = suf && Object.keys(B).find((x) => x.startsWith(b) && x.endsWith(suf));
	return alt ? B[alt] : null;
};
export function statsFinales(f: string, v: number[], nat: string) {
	const bs = baseDe(f);
	if (!bs) return '—';
	const [up, dn] = NATX[nat] || ['', ''];
	return bs.map((b, i) => {
		const x = Math.floor((2 * b + 31) / 2) + v[i];
		return i === 0 ? x + 60 : Math.floor((x + 5) * (ST6[i] === up ? 1.1 : ST6[i] === dn ? 0.9 : 1));
	}).join(' / ');
}
const spRapido = (v: number[]) => v[5] >= 28 && Math.max(v[1], v[3]) >= 28;

export function ladderDe(M: Meta, f: string) {
	const r = M.ladder.find((x) => x.pokemon === ladKey(f));
	if (!r) return null;
	const all = r.stat_points.split(';').filter(Boolean).map((x) => {
		const [p, ...v] = x.split(',');
		return { p: num(parseFloat(p), 1) + '%', v: v.map(Number) };
	});
	const mega = (r.objetos || '').split(';').map((x) => x.split(':'))
		.filter(([n]) => /ite( [XYZ])?$/.test(n || '') && n !== 'Eviolite')
		.reduce((a, [, q]) => a + parseFloat(q), 0);
	const rule = LADRULE[f], K: Record<Kind, string> = { phys: 'físicos', spec: 'especiales', mixed: 'mixtos', bulk: 'sin ataque' };
	const nat0 = r.naturalezas.split(';').filter(Boolean).map((x) => x.split(':')).map(([n, q]) => [n, num(parseFloat(q), 1) + '%']);
	const fuente = r.fuente || 'pokemon-zone';
	let res: { rows: typeof all; nats: string; tag: string; note: string };
	if (rule) {
		const okN = (n: string) => {
			if (rule.nat) return rule.nat.includes(n);
			const x = NATX[n];
			if (!x) return true;
			const fis = rule.k.includes('phys') || rule.k.includes('mixed'), esp = rule.k.includes('spec') || rule.k.includes('mixed');
			return rule.k.includes('bulk') || (fis && (x[0] === 'Atk' || x[1] === 'SpA')) || (esp && (x[0] === 'SpA' || x[1] === 'Atk'));
		};
		const extra = rule.rapido === true ? ' con 32 en ataque y velocidad' : rule.rapido === false ? ', sin los de 32 en ataque y velocidad' : '';
		res = {
			rows: all.filter((o) => rule.k.includes(spKind(o.v)) && (rule.rapido === undefined || spRapido(o.v) === rule.rapido)).slice(0, 3),
			nats: nat0.filter(([n]) => okN(n)).slice(0, 2).map(([n, q]) => n + ' ' + q).join(', '),
			tag: 'Forma probable',
			note: 'Solo repartos ' + rule.k.map((k) => K[k]).join(' o ') + extra + ': la ladder no separa las formas de ' + disp(ladKey(f)) +
				' y se asignan por la inversión. El % es sobre todos los ' + disp(ladKey(f)) + '.'
		};
	} else {
		const mezcla = mega > 2 && mega < 95;
		res = {
			rows: all.slice(0, 3), nats: nat0.slice(0, 2).map(([n, q]) => n + ' ' + q).join(', '),
			tag: mezcla ? 'Mezcla formas' : '',
			note: mezcla ? 'La ladder junta todas las formas de ' + disp(ladKey(f)) + ': el ' + Math.round(mega) + '% lleva megapiedra.' : ''
		};
	}
	if (!res.rows.length) return null;
	/* naturaleza probable de cada reparto: la más usada que calce con su tipo (la ladder no las liga) */
	const natsOk = (rule?.nat ? nat0.filter(([n]) => rule.nat!.includes(n)) : nat0).map(([n]) => n);
	const calza = (n: string, k: Kind) => {
		const x = NATX[n];
		if (!x) return false;
		return k === 'phys' ? x[0] === 'Atk' || x[1] === 'SpA' : k === 'spec' ? x[0] === 'SpA' || x[1] === 'Atk' : true;
	};
	const filas = res.rows.map((o) => {
		const nat = natsOk.find((n) => calza(n, spKind(o.v))) || natsOk[0] || '';
		return { ...o, nat, stats: nat ? statsFinales(f, o.v, nat) : '—' };
	});
	return {
		...res,
		rows: filas,
		label: r.temporada ? 'Ladder ' + r.temporada.split(' ')[0] : 'Ladder',
		title: 'Ladder in-game' + (r.temporada ? ', temporada ' + r.temporada : '') + ' (' + fuente + (r.rango ? ', #' + r.rango + ' en uso' : '') + '), actualizado ' +
			fmtDate(r.actualizado) + '. ' + (res.note || '') + ' No dice con qué naturaleza va cada reparto.'
	};
}

/* ======================= velocidad ======================= */
type Clima = { rain?: boolean; sun?: boolean; sand?: boolean; snow?: boolean; eT?: boolean; gT?: boolean; pT?: boolean; mT?: boolean };
export const setterOf = (a: string, f: string): Required<Clima> => ({
	rain: a === 'Drizzle', sun: a === 'Drought' || f === 'Charizard-Mega-Y', sand: a === 'Sand Stream' || f === 'Tyranitar-Mega', snow: a === 'Snow Warning',
	eT: a === 'Electric Surge' || f === 'Raichu-Mega-X', gT: a === 'Grassy Surge', pT: a === 'Psychic Surge', mT: a === 'Misty Surge'
});
export function habilidadVel(r: { ability: string; forma: string; item: string }, T: Clima) {
	const a = r.ability, f = r.forma, it = r.item;
	if ((a === 'Swift Swim' || f === 'Swampert-Mega') && T.rain) return 'Swift Swim';
	if (a === 'Chlorophyll' && T.sun) return 'Chlorophyll';
	if (a === 'Sand Rush' && T.sand) return 'Sand Rush';
	if (a === 'Slush Rush' && T.snow) return 'Slush Rush';
	if (a === 'Unburden' && ((it === 'Electric Seed' && T.eT) || (it === 'Grassy Seed' && T.gT) || (it === 'Psychic Seed' && T.pT) || (it === 'Misty Seed' && T.mT))) return 'Unburden';
	return null;
}

export type SV = { f: string; raw: number; eff: number; ab: string | null; abil: number; sp: number; tw: boolean; tr: boolean; lab: string; ver: string; verAb: string | null };
/** Velocidad efectiva de cada spread (Scarf, habilidad activable por su equipo, Tailwind / Trick Room del equipo). */
export function spreadsVel(M: Meta) {
	const T: Record<string, Clima & { tw?: boolean; tr?: boolean }> = {};
	M.SPd.forEach((r) => {
		const t = (T[r.paste] ||= {});
		const m = movs(r);
		if (m.includes('Tailwind')) t.tw = true;
		if (m.includes('Trick Room')) t.tr = true;
		const st = setterOf(r.ability, r.forma);
		(Object.keys(st) as (keyof Clima)[]).forEach((k) => st[k] && (t[k] = true));
	});
	return M.SPd.filter((r) => r.spe_f !== '').map((r): SV => {
		const t = T[r.paste] || {}, scarf = r.item === 'Choice Scarf', ab = habilidadVel(r, t);
		const raw = +r.spe_f, eff = scarf ? Math.floor(raw * 1.5) : raw;
		const lab = [r.nature, scarf ? 'Scarf' : ''].filter(Boolean).join(' ');
		return { f: r.forma, raw, eff, ab, abil: ab ? eff * 2 : eff, sp: +r.spe, tw: !!t.tw, tr: !!t.tr, lab, ver: r.forma + '|' + lab,
			verAb: ab ? r.forma + '|' + [lab, ab].filter(Boolean).join(' ') : null };
	});
}

export function moda(vals: number[]) {
	const c: Record<number, number> = {};
	vals.forEach((v) => (c[v] = (c[v] || 0) + 1));
	const md = +Object.entries(c).sort((a, b) => b[1] - a[1] || +b[0] - +a[0])[0][0];
	return { min: Math.min(...vals), max: Math.max(...vals), moda: md, n: vals.length };
}

export type Modo = 'eff' | 'tw' | 'tr' | 'ab';
export type FilaLad = { img: string; name: string; sub: string; min: number; max: number; moda: number; n: number; few: boolean };
export function filasEscalera(M: Meta, SV: SV[], mode: Modo): FilaLad[] {
	const g: Record<string, number[]> = {};
	SV.forEach((s) => {
		if (mode === 'tw' && !s.tw) return;
		if (mode === 'tr' && !s.tr) return;
		if (mode === 'ab') {
			if (s.ab) (g[s.verAb!] ||= []).push(s.abil);
			return;
		}
		(g[s.ver] ||= []).push(mode === 'tw' ? s.eff * 2 : s.eff);
	});
	return Object.entries(g)
		.filter(([, v]) => v.length >= 3)
		.map(([ver, vals]) => {
			const [f, sub] = ver.split('|');
			return { img: f, name: M.formName(f), sub: sub || '', ...moda(vals), few: vals.length < 5 };
		})
		.sort((a, b) => (mode === 'tr' ? a.moda - b.moda : b.moda - a.moda));
}

/** Probabilidad de que A se mueva antes que B cruzando todos sus spreads (empates = 50%). */
const pFirst = (A: SV[], B: SV[], fa: (s: SV) => number, fb: (s: SV) => number, rev: boolean) => {
	let w = 0, n = 0;
	A.forEach((a) => B.forEach((b) => {
		const x = fa(a), y = fb(b);
		w += x === y ? 0.5 : (rev ? x < y : x > y) ? 1 : 0;
		n++;
	}));
	return n ? w / n : 0.5;
};

export function duelo(M: Meta, SVF: Record<string, SV[]>, fA: string, fB: string) {
	const A = SVF[fA], B = SVF[fB], nA = M.formName(fA), nB = M.formName(fB);
	const icy = (v: number) => Math.floor((v * 2) / 3);
	const lado = (f: string, arr: SV[]) => {
		const P = (k: 'tw' | 'tr') => arr.filter((s) => s[k]).length / arr.length;
		const g: Record<string, number[]> = {}, ga: Record<string, number[]> = {};
		arr.forEach((s) => (g[s.lab] ||= []).push(s.eff));
		arr.filter((s) => s.ab).forEach((s) => (ga[s.ab!] ||= []).push(s.abil));
		return {
			f, nombre: M.formName(f), tw: P('tw'), tr: P('tr'),
			vers: Object.entries(g).sort((a, b) => b[1].length - a[1].length).slice(0, 4)
				.map(([l, v]) => ({ t: (l || '—') + ' ' + moda(v).moda, title: v.length + ' spreads; velocidad más repetida (con Scarf si lo lleva)' }))
				.concat(Object.entries(ga).map(([ab, v]) => ({ t: 'con ' + ab + ' ' + moda(v).moda, title: v.length + ' spreads pueden activarla' })))
		};
	};
	const hasAb = A.some((s) => s.ab) || B.some((s) => s.ab);
	const abN = (arr: SV[]) => [...new Set(arr.filter((s) => s.ab).map((s) => s.ab))].join('/');
	type Esc = [string, string, (s: SV) => number, (s: SV) => number, boolean];
	const sc: Esc[] = [['Normal', 'Sin Tailwind, Trick Room ni habilidades de velocidad. Cuenta Choice Scarf.', (a) => a.eff, (b) => b.eff, false]];
	if (hasAb)
		sc.push(['Con habilidades activas', 'Las habilidades de velocidad activas en los spreads cuyo equipo las activa' + (abN(A) ? ' (' + nA + ': ' + abN(A) + ')' : '') +
			(abN(B) ? ' (' + nB + ': ' + abN(B) + ')' : '') + '. Por ejemplo, Unburden tras consumir la semilla al entrar el campo.', (a) => a.abil, (b) => b.abil, false]);
	sc.push(
		['Con Tailwind de ' + nA, 'Solo ' + nA + ' tiene Tailwind (velocidad ×2). Si ambos lo tienen, queda como en el caso normal.', (a) => a.eff * 2, (b) => b.eff, false],
		['Con Tailwind de ' + nB, 'Solo ' + nB + ' tiene Tailwind (velocidad ×2).', (a) => a.eff, (b) => b.eff * 2, false],
		['En Trick Room', 'Se mueve primero el más lento.', (a) => a.eff, (b) => b.eff, true],
		['Tras un Icy Wind a ' + nB, nB + ' con −1 de velocidad (Icy Wind o Electroweb).', (a) => a.eff, (b) => icy(b.eff), false],
		['Tras un Icy Wind a ' + nA, nA + ' con −1 de velocidad.', (a) => icy(a.eff), (b) => b.eff, false]
	);
	const filas = sc.map(([lab, why, fa, fb, rev]) => {
		const pa = pFirst(A, B, fa, fb, rev), pb = 1 - pa;
		return { lab, why, pa, pb, win: pa > 0.55 ? fA : pb > 0.55 ? fB : null };
	});
	const R = (k: string) => filas.find((x) => x.lab.startsWith(k))?.pa ?? 0.5;
	const base = filas[0].pa, twA = R('Con Tailwind de ' + nA), twB = R('Con Tailwind de ' + nB), trv = R('En Trick Room'), icB = R('Tras un Icy Wind a ' + nB);
	/* resumen en partes: texto normal y nombres en negrita */
	type Parte = { b?: string; t?: string };
	let sum: Parte[];
	if (base >= 0.6)
		sum = [{ b: nA }, { t: ' ' + (base >= 0.75 ? 'suele ser más rápido que' : 'va primero más a menudo (' + pct0(base) + ') que') + ' ' }, { b: nB },
			{ t: (twB < 0.5 ? ', salvo que ' + nB + ' tenga Tailwind' : '') + (trv < 0.5 ? '; en Trick Room se invierte' : '') + '.' }];
	else if (base <= 0.4)
		sum = [{ b: nB }, { t: ' ' + (base <= 0.25 ? 'suele ser más rápido que' : 'va primero más a menudo (' + pct0(1 - base) + ') que') + ' ' }, { b: nA },
			{ t: (twA > 0.5 ? '; con Tailwind de ' + nA + ' se invierte' : '') + (icB > 0.5 ? '; un Icy Wind a ' + nB + ' también le da la vuelta' : '') + '.' }];
	else sum = [{ t: 'Sin modificadores está bastante parejo (' + pct0(base) + ' para ' + nA + '): depende de cada spread. ' + (twA > 0.8 ? 'Con Tailwind de ' + nA + ', va primero casi siempre.' : '') }];
	if (hasAb) {
		const ab = R('Con habilidades activas');
		if (Math.abs(ab - base) > 0.15) sum.push({ t: ' Con las habilidades activas cambia: ' + (ab >= 0.5 ? nA : nB) + ' va primero en el ' + pct0(Math.max(ab, 1 - ab)) + '.' });
	}
	return { a: lado(fA, A), b: lado(fB, B), filas, sum, nA, nB };
}
