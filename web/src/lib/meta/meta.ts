/* Cálculos de la pestaña Meta: uso, objetos, parejas de megas, herramientas y rendimiento. */
import type { Meta } from './core.ts';
import { esPiedra, weekKey } from './formato.ts';

/** Uso por Pokémon con la diferencia Top 8 − Top 32. */
export const usoTabla = (M: Meta) => M.uso.map((o) => ({ ...o, delta: o.pct_top8 - o.pct }));

/** Objetos (sin megapiedras): cuántos Pokémon del Top 32 lo llevan y quiénes. */
export function objetos(M: Meta) {
	const c: Record<string, { item: string; veces: number; por: Record<string, number> }> = {};
	M.S.filter((r) => !esPiedra(r.item)).forEach((r) => {
		const o = (c[r.item] ||= { item: r.item, veces: 0, por: {} });
		o.veces++;
		o.por[r.pokemon] = (o.por[r.pokemon] || 0) + 1;
	});
	/** sprite de un Pokémon de los sets: su forma más común en el Top 32 */
	const forma = (p: string) => M.FORM[p] || M.S.find((x) => x.pokemon === p)?.forma || p;
	return Object.values(c)
		.map((o) => {
			const e = Object.entries(o.por).sort((a, b) => b[1] - a[1]);
			return { item: o.item, veces: o.veces, por: e.slice(0, 4).map(([p, k]) => ({ p, k, f: forma(p) })), resto: e.slice(4).reduce((a, x) => a + x[1], 0) };
		})
		.sort((a, b) => b.veces - a.veces);
}

/** Cada equipo una vez, con su mega o su pareja de megas. */
export function parejas(M: Meta) {
	const c: Record<string, { pareja: string; ms: string[]; tipo: string; equipos: number; top8: number; campeon: number; g: string[] }> = {};
	M.E.forEach((r) => {
		const ms = [r.mega1, r.mega2].filter(Boolean).sort();
		const k = ms.join(' + ') || '(sin mega)';
		const o = (c[k] ||= { pareja: k, ms, tipo: ms.length === 2 ? 'Doble mega' : 'Única mega', equipos: 0, top8: 0, campeon: 0, g: [] });
		o.equipos++;
		if (+r.place <= 8) o.top8++;
		if (+r.place === 1) {
			o.campeon++;
			o.g.push(r.event);
		}
	});
	return Object.values(c)
		.map(({ g, ...o }) => ({ ...o, ganados: g.join(', ') || '—' }))
		.sort((a, b) => b.equipos - a.equipos || b.top8 - a.top8);
}

/* ---------- herramientas ---------- */
const PRIO = ['Sucker Punch', 'Grassy Glide', 'Aqua Jet', 'Extreme Speed', 'Ice Shard', 'Bullet Punch', 'Shadow Sneak', 'Jet Punch', 'Quick Attack', 'Accelerock', 'Vacuum Wave'];
type Eq = { place: number; rec: boolean; wk: string; mv: Set<string>; ab: Set<string>; it: Set<string> };
const T: [string, string, string, (r: Eq) => boolean][] = [
	['Velocidad', 'Tailwind', 'Tailwind', (r) => r.mv.has('Tailwind')],
	['Velocidad', 'Trick Room', 'Trick Room', (r) => r.mv.has('Trick Room')],
	['Velocidad', 'Icy Wind / Electroweb', 'Icy Wind o Electroweb', (r) => r.mv.has('Icy Wind') || r.mv.has('Electroweb')],
	['Clima y terreno', 'Lluvia', 'Drizzle o Rain Dance', (r) => r.ab.has('Drizzle') || r.mv.has('Rain Dance')],
	['Clima y terreno', 'Sol', 'Drought, Charizardite Y o Sunny Day', (r) => r.ab.has('Drought') || r.it.has('Charizardite Y') || r.mv.has('Sunny Day')],
	['Clima y terreno', 'Arena', 'Sand Stream o Tyranitarite', (r) => r.ab.has('Sand Stream') || r.it.has('Tyranitarite')],
	['Clima y terreno', 'Nieve', 'Snow Warning o Froslassite', (r) => r.ab.has('Snow Warning') || r.it.has('Froslassite')],
	['Clima y terreno', 'Grassy Terrain', 'Grassy Surge', (r) => r.ab.has('Grassy Surge')],
	['Clima y terreno', 'Psychic Terrain', 'Psychic Surge', (r) => r.ab.has('Psychic Surge')],
	['Clima y terreno', 'Electric Terrain', 'Electric Surge o Raichunite X', (r) => r.ab.has('Electric Surge') || r.it.has('Raichunite X')],
	['Protección', 'Wide Guard', 'Wide Guard', (r) => r.mv.has('Wide Guard')],
	['Protección', 'Quick Guard', 'Quick Guard', (r) => r.mv.has('Quick Guard')],
	['Protección', 'Armor Tail', 'Armor Tail (Farigiraf); Psychic Terrain va en su propia fila', (r) => r.ab.has('Armor Tail')],
	['Protección', 'Pantallas', 'Reflect, Light Screen o Aurora Veil', (r) => r.mv.has('Reflect') || r.mv.has('Light Screen') || r.mv.has('Aurora Veil')],
	['Soporte', 'Intimidate', 'Intimidate', (r) => r.ab.has('Intimidate')],
	['Soporte', 'Fake Out', 'Fake Out', (r) => r.mv.has('Fake Out')],
	['Soporte', 'Redirección', 'Follow Me o Rage Powder', (r) => r.mv.has('Follow Me') || r.mv.has('Rage Powder')],
	['Soporte', 'Helping Hand', 'Helping Hand', (r) => r.mv.has('Helping Hand')],
	['Disrupción', 'Encore', 'Encore', (r) => r.mv.has('Encore')],
	['Disrupción', 'Taunt', 'Taunt', (r) => r.mv.has('Taunt')],
	['Disrupción', 'Sueño', 'Sleep Powder, Spore, Yawn, Hypnosis o Sing', (r) => ['Sleep Powder', 'Spore', 'Yawn', 'Hypnosis', 'Sing'].some((m) => r.mv.has(m))],
	['Disrupción', 'Perish Song', 'Perish Song', (r) => r.mv.has('Perish Song')],
	['Disrupción', 'Snarl', 'Snarl', (r) => r.mv.has('Snarl')],
	['Disrupción', 'Imprison', 'Imprison', (r) => r.mv.has('Imprison')],
	['Prioridad', 'Prioridad ofensiva', 'Cualquier ataque con prioridad', (r) => PRIO.some((m) => r.mv.has(m))]
];

/** % de equipos del Top 32 con cada herramienta: total, Top 8, antes vs. últimas 2 semanas y serie semanal. Usa toda la regulación. */
export function herramientas(M: Meta) {
	const tm: Record<string, Eq> = {};
	M.E0.forEach((r) => (tm[r.team_id] = { place: +r.place, rec: M.isRec(r.date), wk: weekKey(r.date), mv: new Set(), ab: new Set(), it: new Set() }));
	M.S0.forEach((r) => {
		const t = tm[r.team_id];
		if (!t) return;
		[r.move1, r.move2, r.move3, r.move4].forEach((m) => m && t.mv.add(m));
		t.ab.add(r.ability);
		t.it.add(r.item);
	});
	const teams = Object.values(tm), n = teams.length, n8 = teams.filter((t) => t.place <= 8).length;
	const na = teams.filter((t) => !t.rec).length, nr = n - na;
	return T.map(([grupo, herramienta, como, f]) => {
		const h = teams.filter(f);
		const antes = h.filter((t) => !t.rec).length / na, ahora = h.filter((t) => t.rec).length / nr;
		const como2 =
			herramienta === 'Prioridad ofensiva'
				? PRIO.map((m) => [m, teams.filter((t) => t.mv.has(m)).length] as const)
						.filter((e) => e[1])
						.sort((a, b) => b[1] - a[1])
						.map((e) => e[0] + ' ' + Math.round((e[1] / n) * 100) + '%')
						.join(', ')
				: como;
		const sem = M.WKS0.map((w) => {
			const tw = teams.filter((t) => t.wk === w);
			return tw.length >= 8 ? tw.filter(f).length / tw.length : null;
		}).filter((v): v is number => v != null);
		return { grupo, herramienta, como: como2, pct: h.length / n, pct_top8: h.filter((t) => t.place <= 8).length / n8, antes, ahora, cambio: ahora - antes, sem };
	});
}

/* ---------- rendimiento (campo completo) ---------- */
export function winrates(M: Meta) {
	const g: Record<string, { pokemon: string; wins: number; losses: number }> = {};
	M.WR.forEach((r) => {
		const o = (g[r.pokemon] ||= { pokemon: r.pokemon, wins: 0, losses: 0 });
		o.wins += +r.wins;
		o.losses += +r.losses;
	});
	return Object.values(g)
		.map((o) => ({ ...o, partidas: o.wins + o.losses, winrate: o.wins / (o.wins + o.losses) }))
		.filter((o) => o.partidas >= 200)
		.sort((a, b) => b.winrate - a.winrate);
}

/** Uso en el campo, win rate y cuánto llega al Top 8 frente a su uso en el Top 32. */
export function conversion(M: Meta) {
	const g: Record<string, { pokemon: string; w: number; l: number; usados: number }> = {}, teams: Record<string, number> = {};
	M.WR.forEach((r) => {
		const o = (g[r.pokemon] ||= { pokemon: r.pokemon, w: 0, l: 0, usados: 0 });
		o.w += +r.wins;
		o.l += +r.losses;
		o.usados += +r.usage * +r.teams;
		teams[r.event] = +r.teams;
	});
	const N = Object.values(teams).reduce((a, b) => a + b, 0), n = M.E.length, n8 = M.E.filter((r) => +r.place <= 8).length;
	const u: Record<string, (typeof M.uso)[number]> = {};
	M.uso.forEach((o) => (u[o.pokemon] = o));
	return Object.values(g)
		.filter((o) => o.w + o.l >= 200)
		.map((o) => {
			const x = u[o.pokemon] || { equipos: 0, top8: 0 };
			const ratio = x.equipos ? x.top8 / n8 / (x.equipos / n) : 0;
			return {
				pokemon: o.pokemon, uso_campo: o.usados / N, partidas: o.w + o.l, winrate: o.w / (o.w + o.l),
				pct_top32: x.equipos / n, pct_top8: x.top8 / n8,
				lectura: ratio >= 1.15 ? 'Llega más lejos' : ratio <= 0.85 ? 'Se queda antes' : 'Según lo esperado'
			};
		})
		.sort((a, b) => b.uso_campo - a.uso_campo);
}

export const torneosWR = (M: Meta) => new Set(M.WR.map((r) => r.event)).size;
