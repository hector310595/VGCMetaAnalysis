/*
 * Núcleo de datos: a partir de los JSON de una regulación calcula todo lo que usan las pestañas.
 * Es una función pura (no toca el DOM): crearMeta(datos, reg, periodo).
 *
 * Reglas (las mismas de la página vieja):
 *  - "Reciente" = los 2 últimos fines de semana; "antes" = todo lo anterior.
 *  - El periodo filtra Top 32, win rates y spreads; tendencias y noticias usan siempre todo.
 *  - Mejores resultados por prioridad: internacionales > regionales > VR > resto; luego puesto, tamaño y fecha.
 */
import type {
	ArqFila, Compacta, DatosCrudos, Early, Equipo, FF, Ladder, Matchups, Nivel, Noticia, Periodo, Prueba, Resultado, Serie, SetFila, Spread, WinFila
} from './tipos.ts';
import { baseOf, daysBack, disp, esPiedra, fmtDate, megaLabel, spISO, tierRank, weekKey } from './formato.ts';
import { FAMINFO } from './familias.ts';
import { fisher, Phi } from './estadistica.ts';
import MEGAS from '#lib/generated/megas.json';

/** Habilidad de cada mega (pokédex de Showdown; la arma scripts/sprites.py). */
export const habMega = (f: string): string => (MEGAS as Record<string, string>)[f] || '';

export function tabla<T>(v: Compacta | T[] | undefined): T[] {
	if (!v) return [];
	if (Array.isArray(v)) return v;
	return v._r.map((r) => Object.fromEntries(v._c.map((c, i) => [c, r[i]])) as T);
}

const cuenta = <K extends string>(o: Record<K, number>, k: K, n = 1) => (o[k] = (o[k] || 0) + n);

export function crearMeta(D: DatosCrudos, reg: string, periodoPedido: Periodo) {
	const E0 = tabla<Equipo>(D.equipos);
	const S0 = tabla<SetFila>(D.sets);
	/* Las listas traen la habilidad de antes de megaevolucionar; si alguien escribió la de la mega, cuenta como la más
	   usada antes de megaevolucionar por esa misma forma. */
	(() => {
		const fm = (r: SetFila) => {
			if (!esPiedra(r.item)) return '';
			const m = r.item.match(/ ([XYZ])$/);
			return r.pokemon.replace(/-Eternal$/, '') + '-Mega' + (m ? '-' + m[1] : '');
		};
		const pre: Record<string, Record<string, number>> = {};
		S0.forEach((r) => {
			const f = fm(r);
			if (f && r.ability && r.ability !== habMega(f)) cuenta((pre[f] ||= {}), r.ability);
		});
		S0.forEach((r) => {
			const f = fm(r);
			if (!f || !r.ability || r.ability !== habMega(f)) return;
			const top = Object.entries(pre[f] || {}).sort((a, b) => b[1] - a[1])[0];
			if (top) r.ability = top[0];
		});
	})();
	const WR0 = tabla<WinFila>(D.winrates);
	const AQ = tabla<ArqFila>(D.arquetipos_eq);
	const SPd0 = tabla<Spread>(D.spreads);
	const anatomia = D.anatomia || [];

	/* ---------- fechas ---------- */
	const REF = E0.reduce((m, r) => (r.date > m ? r.date : m), '');
	const INI = E0.reduce((m, r) => (!m || r.date < m ? r.date : m), '');
	const WKS0 = [...new Set(E0.map((r) => weekKey(r.date)))].sort();
	/** lunes de la semana del medio (los torneos de Limitless caen cualquier día) */
	const mitad = WKS0.length ? daysBack(6, WKS0[Math.floor(WKS0.length / 2)]) : INI;
	/** corte medio: periodo "desde…" (en M-C, fijo) */
	const MID = reg === 'mc' ? '2026-10-01' : mitad;
	/** primera semana de "reciente" (las 2 últimas) */
	const RECW = WKS0.length >= 3 ? WKS0[WKS0.length - 2] : WKS0[WKS0.length - 1] || INI;
	const isRec = (d: string) => weekKey(d) >= RECW;
	/** primer día de "reciente" (lunes de RECW) */
	const RECINI = daysBack(6, RECW);
	const RECTXT = WKS0.length >= 3 ? 'últimas 2 semanas' : 'última semana';
	/** semana de una serie como se muestra: la última no pasa del último dato (si no, sale una fecha futura) */
	const fmtSem = (w: string) => fmtDate(w > REF ? REF : w);
	/** Ventanas de las tendencias (temprana vs. tardía). M-C: fijas (septiembre vs. desde el 18 oct; tests 5 / 12 oct).
	 *  Las demás: todo lo anterior a la ventana reciente frente a la ventana reciente. */
	const VT = reg === 'mc'
		? { temp: (w: string) => w <= '2026-10-04', tard: (w: string) => w >= '2026-10-18', antes: (d: string) => d <= '2026-10-05', despues: (d: string) => d >= '2026-10-12',
			corte: '2026-10-01', r1: '2026-10-01', r2: '2026-10-12', txtTemp: 'Septiembre (13–27 sep)', txtTard: '' }
		: { temp: (w: string) => w < RECW, tard: (w: string) => w >= RECW, antes: (d: string) => d < RECINI, despues: (d: string) => d >= RECINI,
			corte: RECINI, r1: WKS0[Math.floor(WKS0.length / 2)] || RECW, r2: RECW,
			txtTemp: 'Del ' + fmtDate(INI) + ' al ' + fmtDate(daysBack(1, RECINI)), txtTard: (WKS0.length >= 3 ? 'las ' : 'la ') + RECTXT + ' (desde el ' + fmtDate(RECINI) + ')' };

	/* ---------- periodo ---------- */
	/** opciones de periodo que no repiten datos: "últimos 2" pide 3+ semanas; "desde…" tiene que cortar antes que "últimos 2" */
	const CUT2W = WKS0.length >= 3 ? daysBack(6, WKS0[WKS0.length - 2]) : '';
	const PERIODOS = { oct: MID > INI && (!CUT2W || MID < CUT2W) && WKS0.length >= 3, '2w': !!CUT2W };
	const periodo: Periodo = periodoPedido && PERIODOS[periodoPedido] ? periodoPedido : '';
	const PCUT = periodo === 'oct' ? MID : periodo === '2w' ? CUT2W : '';
	const inP = (d: string) => !PCUT || d >= PCUT;
	const E = E0.filter((r) => inP(r.date));
	const S = S0.filter((r) => inP(r.date));
	const WR = WR0.filter((r) => inP(r.date));
	const SPREF = SPd0.map(spISO).filter((d) => d && d <= REF).sort().pop() || REF;
	/** spreads: por forma, las últimas 4 semanas si hay 5 o más; si no, todos los de la regulación */
	const SPCUT = daysBack(28, SPREF);
	const SPW = (() => {
		const n4: Record<string, number> = {};
		SPd0.forEach((r) => spISO(r) >= SPCUT && cuenta(n4, r.forma));
		return SPd0.filter((r) => spISO(r) >= SPCUT || (n4[r.forma] || 0) < 5);
	})();
	const SPd = SPW.filter((r) => inP(spISO(r)));

	/* ---------- resultados ---------- */
	const ETI: Record<string, Equipo> = {};
	E0.forEach((r) => (ETI[r.team_id] = r));
	const resKey = (r: { team_id: string; place?: string | number }) => {
		const e = ETI[r.team_id];
		return [tierRank(e?.tier, e?.event), +(r.place || e?.place), -(+e?.attendance || 0), -(Date.parse(e?.date) || 0)];
	};
	const cmpRes = (a: { team_id: string; place?: string | number }, b: { team_id: string; place?: string | number }) => {
		const x = resKey(a), y = resKey(b);
		for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] - y[i];
		return 0;
	};

	/* ---------- sprites: forma más común de cada especie ---------- */
	const formCount: Record<string, Record<string, number>> = {};
	E.forEach((r) => r.mons.split(' / ').forEach((m) => cuenta((formCount[baseOf(m)] ||= {}), m)));
	const FORM: Record<string, string> = {};
	Object.entries(formCount).forEach(([b, c]) => (FORM[b] = Object.entries(c).sort((x, y) => y[1] - x[1])[0][0]));
	const SPR = D.sprites || {}, ISPR = D.items_spr || {};
	const sprite = (n: string) =>
		!n ? '' : SPR[n] || SPR[FORM[n]] || SPR[n.replace(/-Eternal$|-F$/, '')] || SPR[baseOf(n)] || '';
	const itemSprite = (n: string) => ISPR[n] || '';

	/** Pokémon fijos de cada familia (85%+ de sus equipos) */
	const CORE: Record<string, Set<string>> = {};
	anatomia.forEach((o) => (CORE[o.a] = new Set(o.fixed.flatMap((x) => [x.f].concat(x.alt || [])))));

	/* ---------- familias ---------- */
	const AQA: Record<string, string> = {};
	AQ.forEach((r) => (AQA[r.team_id] = r.arquetipo));
	/* sin anatomía (p. ej. Limitless): el núcleo sale de los equipos, con el mismo 85% */
	{
		const n: Record<string, Record<string, number>> = {}, t: Record<string, number> = {};
		E0.forEach((r) => {
			const a = AQA[r.team_id];
			if (!a || a.startsWith('Otros') || CORE[a]) return;
			t[a] = (t[a] || 0) + 1;
			new Set(r.mons.split(' / ')).forEach((m) => cuenta((n[a] ||= {}), m));
		});
		for (const a in t) CORE[a] = new Set(Object.keys(n[a]).filter((m) => n[a][m] >= 0.85 * t[a]));
	}

	/* ---------- uso y megas ---------- */
	const uso = (() => {
		const n = E.length, n8 = E.filter((r) => +r.place <= 8).length, c: Record<string, number> = {}, c8: Record<string, number> = {};
		E.forEach((r) =>
			new Set(r.mons.split(' / ').map(baseOf)).forEach((b) => {
				cuenta(c, b);
				if (+r.place <= 8) cuenta(c8, b);
			})
		);
		return Object.keys(c)
			.map((k) => ({ pokemon: k, equipos: c[k], pct: c[k] / n, top8: c8[k] || 0, pct_top8: (c8[k] || 0) / n8 }))
			.sort((a, b) => b.equipos - a.equipos);
	})();

	const megas = (() => {
		const n = E.length;
		const c: Record<string, { mega: string; equipos: number; sola: number; con_otra: number; top8: number; campeon: number; ganados: string[]; parejas: Record<string, number> }> = {};
		E.forEach((r) => {
			const ms = [r.mega1, r.mega2].filter(Boolean);
			ms.forEach((m) => {
				const o = (c[m] ||= { mega: m, equipos: 0, sola: 0, con_otra: 0, top8: 0, campeon: 0, ganados: [], parejas: {} });
				o.equipos++;
				if (ms.length === 1) o.sola++;
				else {
					o.con_otra++;
					cuenta(o.parejas, ms.find((x) => x !== m)!);
				}
				if (+r.place <= 8) o.top8++;
				if (+r.place === 1) {
					o.campeon++;
					o.ganados.push(r.event);
				}
			});
		});
		return Object.values(c)
			.map((o) => {
				const top = Object.entries(o.parejas).sort((a, b) => b[1] - a[1])[0];
				return {
					mega: o.mega, equipos: o.equipos, pct: o.equipos / n, pct_sola: o.sola / n, sola: o.sola, con_otra: o.con_otra,
					companera: top ? top[0] + ' (' + top[1] + ')' : '—', top8: o.top8, conv_top8: o.top8 / o.equipos,
					campeon: o.campeon, ganados: o.ganados.join(', ') || '—'
				};
			})
			.sort((a, b) => b.equipos - a.equipos);
	})();

	/* ---------- índice y ranking de familias ---------- */
	const indice = (() => {
		const ref = Date.parse(REF);
		return E.map((r) => {
			const p = +r.place;
			const pts = p === 1 ? 100 : p === 2 ? 75 : p <= 4 ? 55 : p <= 8 ? 40 : p <= 16 ? 22 : 10;
			const tam = Math.sqrt(+r.attendance / 256), dias = (ref - Date.parse(r.date)) / 864e5, rec = Math.pow(0.5, dias / 21);
			return { ...r, place: p, arquetipo: AQA[r.team_id] || 'Otros (menos de 5 equipos)', indice: pts * tam * rec };
		}).sort((x, y) => y.indice - x.indice);
	})();

	const rank = (() => {
		/* núcleo de cada familia: de la anatomía si la hay; si no, el de arquetipos_eq */
		const info: Record<string, { nucleo: string }> = {};
		anatomia.forEach((o) => (info[o.a] = { nucleo: o.fixed.map((x) => x.f).join(' / ') }));
		AQ.forEach((r) => (info[r.arquetipo] ||= { nucleo: r.nucleo || '' }));
		type Acc = { arquetipo: string; equipos: number; top8: number; titulos: number; indice: number; antes: number; rec: number; best: (typeof indice)[number] | null };
		const c: Record<string, Acc> = {}, tot = { antes: 0, rec: 0 };
		indice.forEach((r) => {
			const m = isRec(r.date) ? 'rec' : 'antes';
			tot[m]++;
			const o = (c[r.arquetipo] ||= { arquetipo: r.arquetipo, equipos: 0, top8: 0, titulos: 0, indice: 0, antes: 0, rec: 0, best: null });
			o[m]++;
			o.equipos++;
			if (r.place <= 8) o.top8++;
			if (r.place === 1) o.titulos++;
			o.indice += r.indice;
			if (!o.best || cmpRes(r, o.best) < 0) o.best = r;
		});
		return Object.values(c)
			.map((o) => ({
				arquetipo: o.arquetipo, nucleo: info[o.arquetipo]?.nucleo || '—', equipos: o.equipos, top8: o.top8, titulos: o.titulos, indice: o.indice,
				indice_medio: o.indice / o.equipos, cuota_sep: o.antes / tot.antes, cuota_oct: o.rec / tot.rec,
				mejor: o.best!.place + '.º ' + o.best!.event + ' (' + o.best!.player + ')', paste: o.best!.paste,
				bestMons: o.best!.mons, bestId: o.best!.team_id, otros: o.arquetipo.startsWith('Otros')
			}))
			.sort((x, y) => +x.otros - +y.otros || y.indice - x.indice);
	})();

	const arqTeam = (a: string) => rank.find((x) => x.arquetipo === a)?.bestMons || '';
	/** sprite que representa a una familia */
	const FORM_A = (a: string) => {
		if (FAMINFO[a]?.face) return FAMINFO[a].face;
		const t = arqTeam(a);
		const ms = t ? t.split(' / ') : [];
		return ms.find((x) => x.includes('-Mega')) || ms[0] || '';
	};

	/* ---------- uso por semana y tendencias ---------- */
	const semana = (() => {
		const byW: Record<string, Equipo[]> = {};
		E0.forEach((r) => (byW[weekKey(r.date)] ||= []).push(r));
		const out: { semana: string; tipo: 'pokemon' | 'mega'; nombre: string; equipos: number; total: number; pct: number }[] = [];
		Object.keys(byW).sort().forEach((w) => {
			const t = byW[w], c: Record<string, number> = {};
			t.forEach((r) => {
				new Set(r.mons.split(' / ').map(baseOf)).forEach((b) => cuenta(c, 'P|' + b));
				[r.mega1, r.mega2].filter(Boolean).forEach((m) => cuenta(c, 'M|' + m));
			});
			Object.keys(c).forEach((k) =>
				out.push({ semana: w, tipo: k[0] === 'P' ? 'pokemon' : 'mega', nombre: k.slice(2), equipos: c[k], total: t.length, pct: c[k] / t.length })
			);
		});
		return out;
	})();
	const WEEKS = [...new Set(semana.map((r) => r.semana))].sort();
	const LAST = WEEKS[WEEKS.length - 1], PREV = WEEKS[WEEKS.length - 2];

	const tend = (() => {
		const antesT: Record<string, number> = {};
		semana.forEach((r) => {
			if (r.semana < RECW) antesT[r.semana] = r.total;
		});
		const antesTotal = Object.values(antesT).reduce((a, b) => a + b, 0);
		const g: Record<string, { nombre: string; tipo: 'pokemon' | 'mega'; antes_e: number; prev: number; last: number }> = {};
		semana.forEach((r) => {
			const o = (g[r.tipo + '|' + r.nombre] ||= { nombre: r.nombre, tipo: r.tipo, antes_e: 0, prev: 0, last: 0 });
			if (r.semana < RECW) o.antes_e += r.equipos;
			if (r.semana === PREV) o.prev = r.pct;
			if (r.semana === LAST) o.last = r.pct;
		});
		return Object.values(g)
			.map((o) => {
				const antes = o.antes_e / antesTotal, reciente = PREV >= RECW ? (o.prev + o.last) / 2 : o.last;
				return { nombre: o.nombre, tipo: o.tipo, antes, prev: o.prev, last: o.last, reciente, cambio: reciente - antes };
			})
			.filter((o) => Math.max(o.antes, o.reciente) >= 0.06);
	})();

	/** % del Top 32 de una familia, semana a semana */
	const ARQW = (() => {
		const tot: Record<string, number> = {}, c: Record<string, number> = {};
		E0.forEach((r) => {
			const w = weekKey(r.date);
			cuenta(tot, w);
			cuenta(c, AQA[r.team_id] + '|' + w);
		});
		return (a: string) => WEEKS.map((w) => (c[a + '|' + w] || 0) / (tot[w] || 1));
	})();

	/** Campeones por torneo (el más reciente primero). */
	const campeones = (() => {
		const c: Record<string, { torneo: string; fecha: string; att: number; campeon: Equipo }> = {};
		E.forEach((r) => {
			if (+r.place === 1) c[r.event] = { torneo: r.event, fecha: r.date, att: +r.attendance, campeon: r };
		});
		return Object.values(c).sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.att - a.att));
	})();

	/* ---------- sets por semana (series de las noticias) ---------- */
	const formOf = (r: SetFila) => {
		if (!esPiedra(r.item)) return r.pokemon;
		const b = r.pokemon.replace(/-Eternal$/, '');
		const m = r.item.match(/ ([XYZ])$/);
		return b + '-Mega' + (m ? '-' + m[1] : '');
	};
	const mkSetW = (key: (r: SetFila) => string) => {
		const n: Record<string, number> = {}, c: Record<string, number> = {};
		S0.forEach((r) => {
			const w = weekKey(r.date), p = key(r);
			cuenta(n, p + '|' + w);
			new Set([r.move1, r.move2, r.move3, r.move4].filter(Boolean)).forEach((m) => cuenta(c, 'm|' + p + '|' + m + '|' + w));
			cuenta(c, 'i|' + p + '|' + r.item + '|' + w);
		});
		return { n, c };
	};
	const SETW = mkSetW((r) => r.pokemon), SETF = mkSetW(formOf);
	const setSerie = (p: string, kind: string, nm: string, W = SETW) =>
		WEEKS.map((w) => {
			const t = W.n[p + '|' + w] || 0, e = W.c[kind + '|' + p + '|' + nm + '|' + w] || 0;
			return { total: t, pct: t ? e / t : 0 };
		});

	/* ---------- spreads por semana ---------- */
	const bulkOf = (r: Spread) => (+r.hp || 0) + (+r.def_ || 0) + (+r.spd || 0);
	const sprHas: Record<string, (r: Spread) => boolean> = {
		'Vel. máx (32)': (r) => +r.spe >= 32,
		'Bulk 20+': (r) => bulkOf(r) >= 20
	};
	const sprSerie = (f: string, nm: string) =>
		WEEKS.map((w) => {
			const rs = SPd0.filter((r) => r.forma === f && r.hp !== '' && weekKey(spISO(r)) === w);
			return { total: rs.length, pct: rs.length ? rs.filter(sprHas[nm]).length / rs.length : 0 };
		});

	const famHas = (r: Equipo, x: Serie) => {
		const b = r.mons.split(' / ').map((m) => m.split('-Mega')[0].replace('-Eternal', ''));
		return b.includes(x.p!) && !(x.not && b.includes(x.not));
	};

	/* ---------- noticias ---------- */
	function testSrc(x: Prueba) {
		type Fila = { d: string; ev: string; r: Equipo | SetFila | Spread };
		if (x.t === 'mega')
			return { rows: E0.map((r): Fila => ({ d: r.date, ev: r.event, r })), has: (o: Fila) => (o.r as Equipo).mega1 === x.n || (o.r as Equipo).mega2 === x.n };
		if (x.t === 'arq')
			return { rows: E0.map((r): Fila => ({ d: r.date, ev: r.event, r })), has: (o: Fila) => AQA[(o.r as Equipo).team_id] === x.n };
		if (x.t === 'bulk' || x.t === 'spemax') {
			const rows = SPd0.filter((r) => r.forma === x.f && r.hp !== '').map((r): Fila => ({ d: spISO(r), ev: r.event, r }));
			return {
				rows,
				has: x.t === 'bulk' ? (o: Fila) => bulkOf(o.r as Spread) >= (x.min || 20) : (o: Fila) => +(o.r as Spread).spe >= 32
			};
		}
		const key = x.f ? formOf : (r: SetFila) => r.pokemon;
		const rows = S0.filter((r) => key(r) === x.p).map((r): Fila => ({ d: r.date, ev: r.event, r }));
		return {
			rows,
			has:
				x.t === 'i'
					? (o: Fila) => (o.r as SetFila).item === x.n
					: (o: Fila) => {
							const s = o.r as SetFila;
							return [s.move1, s.move2, s.move3, s.move4].includes(x.n!);
						}
		};
	}

	/** Solidez de una noticia: sólido (p<1%, 3+ torneos y muestra suficiente), probable (p<5%) o puede ser azar. */
	function testAB(x: Prueba, end?: string): Resultado {
		if (x.t === 'wr') {
			const ka = x.ka!, kb = x.kb!, na = x.na!, nb = x.nb!;
			const W = ka + kb, G = na + nb;
			const z = (W / G - 0.5) / Math.sqrt(0.25 / G) / Math.sqrt(1.5);
			const p = 2 * (1 - Phi(Math.abs(z)));
			const lvl: Nivel = p < 0.01 && x.ev! >= 3 && x.teams! >= 30 ? 'solida' : p < 0.05 ? 'probable' : 'debil';
			return { ka, na, kb, nb, p, ev: x.ev!, up: true, kind: 'wr', ta: x.ta, tb: x.tb, lvl };
		}
		if (x.t === 'pre') {
			const ka = x.ka!, kb = x.kb!, na = x.na!, nb = x.nb!;
			const p = fisher(ka, na - ka, kb, nb - kb);
			const lvl: Nivel = p < 0.01 && x.ev! >= 3 && na >= 10 && nb >= 8 ? 'solida' : p < 0.05 ? 'probable' : 'debil';
			return { ka, na, kb, nb, p, ev: x.ev!, up: kb / nb >= ka / na, cut: x.cut, ta: x.ta, tb: x.tb, lvl };
		}
		const { rows, has } = testSrc(x);
		const cut = x.cut;
		type F = (typeof rows)[number];
		const bef = cut ? (o: F) => o.d < cut : (o: F) => VT.antes(o.d);
		const aft0 = cut ? (o: F) => o.d >= cut : (o: F) => VT.despues(o.d);
		const aft = (o: F) => aft0(o) && (!end || o.d <= end);
		const A = rows.filter(bef), B = rows.filter(aft);
		const ka = A.filter(has).length, kb = B.filter(has).length;
		const up = kb / (B.length || 1) >= ka / (A.length || 1);
		const ev = new Set((up ? B : A).filter(has).map((o) => o.ev)).size;
		const p = fisher(ka, A.length - ka, kb, B.length - kb);
		const lvl: Nivel = p < 0.01 && ev >= 3 && A.length >= 10 && B.length >= 8 ? 'solida' : p < 0.05 ? 'probable' : 'debil';
		return { ka, na: A.length, kb, nb: B.length, p, ev, up, lvl, cut };
	}

	/** Serie semanal de una noticia (null = pocos datos esa semana); corta en la fecha de la noticia. */
	function arSeries(x: Serie, e?: Noticia): (number | null)[] {
		let v: (number | null)[];
		if (x.t === 'mega')
			v = WEEKS.map((w) => semana.find((r) => r.tipo === 'mega' && r.nombre === x.n && r.semana === w)?.pct ?? 0);
		else if (x.t === 'arq') v = ARQW(x.n!);
		else if (x.t === 'famhas')
			v = WEEKS.map((w) => {
				const rs = E0.filter((r) => weekKey(r.date) === w && AQA[r.team_id] === x.a);
				return rs.length >= 2 ? rs.filter((r) => famHas(r, x)).length / rs.length : null;
			});
		else if (x.t === 'bulk' || x.t === 'spemax')
			v = sprSerie(String(x.f), x.t === 'bulk' ? 'Bulk 20+' : 'Vel. máx (32)').map((r) => (r.total >= 3 ? r.pct : null));
		else v = setSerie(x.p!, x.t, x.n!, x.f ? SETF : SETW).map((r) => (r.total >= 4 ? r.pct : null));
		const LE = e?.d ? weekKey(e.d) : null;
		return LE ? v.map((y, i) => (WEEKS[i] <= LE ? y : null)) : v;
	}

	const iconOf = (x: Serie) =>
		x.t === 'famhas' ? x.p! : x.t === 'mega' ? x.n! : x.t === 'arq' ? FORM_A(x.n!) : x.t === 'bulk' || x.t === 'spemax' ? String(x.f) : x.p!;

	const noticias = (D.noticias || [])
		.filter((e) => (e.reg || 'mc') === reg)
		.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0))
		.map((e) => ({ ...e, res: e.test ? testAB(e.test, e.d) : null }));

	/* ---------- formas ---------- */
	const FCNT: Record<string, number> = {};
	S0.forEach((r) => cuenta(FCNT, formOf(r)));
	const tieneMega = (b: string) => Object.keys(FCNT).some((f) => f !== b && f.startsWith(b.replace(/-Eternal$/, '') + '-Mega'));
	/** nombre de una forma: "Mega X" o "X (sin mega)" si la especie también se juega en mega */
	const formName = (f: string) => (f.includes('-Mega') ? megaLabel(f) : disp(f) + (tieneMega(f) ? ' (sin mega)' : ''));

	/* ---------- datos del campo completo (pokedata) y ladder in-game ---------- */
	const ff = (D.ff || {}) as Record<string, FF>;
	const early = (D.early && (D.early as Early).equipos ? D.early : null) as Early | null;
	const mx = (D.matchups || { m: [], cnt: {} }) as Matchups;
	const torneosCampo = (mx.mn?.torneos ?? '') as number | '';
	/** corte temprano/tardío de las tendencias de la anatomía */
	const CORTE_ANAT = reg === 'mc' ? '2026-10-18' : mitad;
	/** ventanas de spreads y sets de familia */
	const W2 = daysBack(14, SPREF);
	/** rango con fechas: "del 20 nov al 4 dic" (el fin es el último spread publicado, que puede ser anterior a los datos) */
	const WLAB = (c: string) => 'del ' + fmtDate(c === W2 || c === SPCUT ? c : INI) + ' al ' + fmtDate(c === W2 || c === SPCUT ? SPREF : REF);
	const ladder = (D.ladder || []) as Ladder[];
	/** de dónde sale el campo completo (cruces, conversión, opciones) */
	const CAMPO = reg === 'mdl' ? 'los torneos de Limitless' : 'los regionales y el LAIC';

	return {
		reg, CAMPO, periodo, PERIODOS, REF, INI, MID, RECW, RECINI, RECTXT, VT, fmtSem, PCUT, WKS0, WEEKS, SPREF, SPCUT, SPW, SPd, formName, ff, early, torneosCampo, ladder, mx, CORTE_ANAT, W2, WLAB,
		E0, E, S0, S, WR, SPd0, AQ, AQA, anatomia, CORE,
		sprite, itemSprite, megaLabel, cmpRes, formOf, isRec, FORM, WR0,
		uso, megas, indice, rank, FORM_A, semana, tend, ARQW, campeones,
		testAB, arSeries, iconOf, noticias, SETW, SETF, LAST, PREV, famHas, FCNT, gc2: (D.gc2 || []) as unknown[],
		gc2Sets: (D.gc2_sets || []) as (SetFila & { sp: string })[], jugadores: (D.jugadores || {}) as Record<string, string>
	};
}

export type Meta = ReturnType<typeof crearMeta>;
export type NoticiaR = Meta['noticias'][number];
