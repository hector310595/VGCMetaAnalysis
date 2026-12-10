/* Datos de los diálogos: ficha de equipo, ficha de jugador y equipos del Global Challenge. */
import type { Meta } from './core.ts';
import type { Equipo, SetFila } from './tipos.ts';
import { baseOf, disp } from './formato.ts';
import { conteoSets } from './pokemon.ts';

export type SetDlg = Partial<SetFila> & { pokemon: string; sp?: string };
/** Equipo que no está en los datos del Top 32 (Global Challenge): fila, sets y familia. */
export type Extra = { r: Equipo & { rating?: string }; sets: SetDlg[]; fam: string };

/** Clave de jugador: player_id une variantes de tildes y alias. */
export const pnz = (r: { player_id?: string; player: string }) => r.player_id || r.player;

export type Jugador = { key: string; name: string; rs: Equipo[] };
const cacheJ = new WeakMap<Meta, Record<string, Jugador>>();
export function jugadores(M: Meta) {
	let P = cacheJ.get(M);
	if (P) return P;
	P = {};
	for (const r of M.E0) {
		const k = pnz(r);
		(P[k] ||= { key: k, name: M.jugadores[k] || r.player, rs: [] }).rs.push(r);
	}
	Object.values(P).forEach((o) => o.rs.sort(M.cmpRes));
	cacheJ.set(M, P);
	return P;
}

const cacheS = new WeakMap<Meta, Record<string, SetFila[]>>();
const setsDe = (M: Meta, tid: string) => {
	let m = cacheS.get(M);
	if (!m) {
		m = {};
		for (const r of M.S0) (m[r.team_id] ||= []).push(r);
		cacheS.set(M, m);
	}
	return m[tid] || [];
};

/** Pokémon con ficha (el que tenga sets en el periodo con la misma especie base). */
const cacheK = new WeakMap<Meta, string[]>();
export function pkKey(M: Meta, n: string) {
	if (!n) return null;
	let ks = cacheK.get(M);
	if (!ks) cacheK.set(M, (ks = Object.keys(conteoSets(M).n)));
	const b = baseOf(n);
	return ks.find((k) => baseOf(k) === b) || null;
}

export function fichaEquipo(M: Meta, tid: string, X?: Extra) {
	const r: (Equipo & { rating?: string }) | undefined = X ? X.r : M.E0.find((x) => x.team_id === tid);
	if (!r) return null;
	const sets: SetDlg[] = X ? X.sets : setsDe(M, tid);
	const mons = r.mons.split(' / ');
	const fam = X ? X.fam : M.AQA[tid] || '';
	const order: SetDlg[] = sets.length ? sets : mons.map((m) => ({ pokemon: baseOf(m) }));
	const filas = order.map((x) => ({ x, f: mons.find((m) => baseOf(m) === baseOf(x.forma || x.pokemon)) || x.forma || x.pokemon }));
	const po = jugadores(M)[pnz(r)];
	return { r, sets, mons, fam, filas, jugador: po && po.rs.length > 1 ? po : null };
}

/** Nombre para Showdown (Floette va como Floette-Eternal). */
export function sdName(f: string) {
	let b = String(f || '').split('-Mega')[0];
	if (b === 'Floette') b = 'Floette-Eternal';
	return disp(b);
}

export const showdownEquipo = (filas: { x: SetDlg; f: string }[]) =>
	filas
		.map(({ x, f }) =>
			sdName(f) + (x.item ? ' @ ' + x.item : '') + '\n' + (x.ability ? 'Ability: ' + x.ability + '\n' : '') + 'Level: 50\n' + (x.nature ? x.nature + ' Nature\n' : '') +
			[x.move1, x.move2, x.move3, x.move4].filter(Boolean).map((m) => '- ' + m).join('\n')
		)
		.join('\n\n') + '\n';

/** Equipo del Global Challenge como Extra para la ficha de equipo. */
export function extraGC(M: Meta, puesto: string): Extra | null {
	const r = (M.gc2 as (Equipo & { rating: string; post: string; familia: string })[]).find((x) => x.place === puesto);
	if (!r) return null;
	return {
		r: { ...r, event: 'Global Challenge II', date: '2026-11-02', attendance: '214075', paste: r.post },
		sets: M.gc2Sets.filter((x) => x.place === puesto),
		fam: r.familia
	};
}
