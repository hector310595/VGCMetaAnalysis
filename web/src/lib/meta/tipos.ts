/* Filas tal como vienen en data/<reg>/site/*.json (salen de CSV: todo es texto). */

export interface Equipo {
	team_id: string;
	event: string;
	tier: string;
	date: string;
	attendance: string;
	place: string;
	player: string;
	player_id: string;
	mega1: string;
	mega2: string;
	mons: string;
	paste: string;
}

export interface SetFila {
	team_id: string;
	event: string;
	date: string;
	place: string;
	player: string;
	pokemon: string;
	forma: string;
	item: string;
	ability: string;
	nature: string;
	move1: string;
	move2: string;
	move3: string;
	move4: string;
}

export interface WinFila {
	row_id: string;
	event: string;
	date: string;
	teams: string;
	pokemon: string;
	usage: string;
	wins: string;
	losses: string;
	winrate: string;
}

export interface ArqFila {
	team_id: string;
	arquetipo: string;
	nucleo: string;
	flex: string;
	variante: string;
}

export interface Spread {
	forma: string;
	nature: string;
	spread: string;
	hp: string;
	atk: string;
	def_: string;
	spa: string;
	spd: string;
	spe: string;
	hp_f: string;
	atk_f: string;
	def_f: string;
	spa_f: string;
	spd_f: string;
	spe_f: string;
	spe_base: string;
	item: string;
	puesto: string;
	resultado: string;
	event: string;
	owner: string;
	paste: string;
	/** "12 Oct 2026" */
	date: string;
	ability: string;
	move1: string;
	move2: string;
	move3: string;
	move4: string;
	familia: string;
	tipo: string;
}

export interface Anatomia {
	a: string;
	fixed: { f: string; p: number; alt?: string[]; rol?: string[] }[];
	[k: string]: unknown;
}

/** Serie de una noticia: qué se mide semana a semana. */
export interface Serie {
	t: 'mega' | 'arq' | 'famhas' | 'bulk' | 'spemax' | 'm' | 'i';
	/** nombre (mega, familia, movimiento u objeto) */
	n?: string;
	/** Pokémon (sets) */
	p?: string;
	/** forma (spreads) o 1 si p es una forma */
	f?: string | number;
	/** familia (famhas) */
	a?: string;
	not?: string;
	min?: number;
	cut?: string;
	l?: string;
}

export interface Prueba extends Omit<Partial<Serie>, 't'> {
	t: Serie['t'] | 'wr' | 'pre';
	ka?: number;
	na?: number;
	kb?: number;
	nb?: number;
	ev?: number;
	teams?: number;
	ta?: string;
	tb?: string;
}

export interface Noticia {
	d: string;
	dt: string;
	t: string;
	sh?: string;
	pri?: number;
	home?: boolean;
	pill?: string;
	bench?: string;
	reg?: string;
	ew?: [string, string];
	lw?: string;
	test?: Prueba;
	s?: Serie[];
	dato?: string;
	hip?: string;
	no?: string;
}

export type Nivel = 'solida' | 'probable' | 'debil';

export interface Resultado {
	ka: number;
	na: number;
	kb: number;
	nb: number;
	p: number;
	ev: number;
	up: boolean;
	lvl: Nivel;
	cut?: string;
	kind?: 'wr';
	ta?: string;
	tb?: string;
}

/** Tabla compacta de los JSON: columnas y filas. */
export interface Compacta {
	_c: string[];
	_r: string[][];
}

export interface DatosCrudos {
	equipos: Compacta;
	sets: Compacta;
	winrates: Compacta;
	arquetipos_eq: Compacta;
	spreads: Compacta;
	anatomia: Anatomia[];
	noticias: Noticia[];
	sprites: Record<string, string>;
	items_spr: Record<string, string>;
	[k: string]: unknown;
}

export type Periodo = '' | 'oct' | '2w';

/** Opciones de una forma en el campo completo (ff.json): [cat m|i|n|a, valor, equipos, W, L] */
export interface FF {
	n: number;
	W: number;
	L: number;
	opts: [string, string, number, number, number][];
	roles?: {
		dims: { t: string; v: string }[];
		groups: { vals: string[]; n: number; W: number; L: number; part: [string, number][]; fam: [string, number][] }[];
	};
}

/** Ladder in-game (pokemon-zone en M-C, Munch Stats en M-D), una fila por especie. */
export interface Ladder {
	rango: string;
	pokemon: string;
	movimientos: string;
	habilidades: string;
	objetos: string;
	naturalezas: string;
	stat_points: string;
	temporada: string;
	actualizado: string;
	fuente?: string;
}

/** Cruce de familias: [fila, columna, partidas, ganadas, esperadas, juegos ganados VR/ESM, juegos perdidos VR/ESM] */
export type Cruce = [string, string, number, number, number, number, number];
/** Familias de un torneo: [inscritos, Top 32, Top 8, ganadas, partidas, esperadas] */
export type FamTorneo = [number, number, number, number, number, number];
/** matchups.json: campo completo de los regionales e internacionales (pokedata) o de los torneos de Limitless (mdl). */
export interface Matchups {
	m: Cruce[];
	m2?: Cruce[];
	cnt: Record<string, number>;
	conv?: Record<string, { field: number; t32: number; t8: number; e32: number; e8: number }>;
	ev?: Record<string, { n: number; date: string; fam: Record<string, FamTorneo> }>;
	/** cuadro final: [ronda, puesto ganador, puesto perdedor] */
	br?: Record<string, [number, number, number][]>;
	mn?: { partidas: number; torneos: number };
	m2n?: { partidas: number; jugadores: number };
}

/** Estadística de un grupo de equipos del campo (scripts/early.py). pts: puntos sobre lo esperado por partida; p: azar. */
export interface EarlyStat { n: number; jug: number; g: number; wr: number | null; pts: number; p: number; top8: number; desde: string }
export interface EarlyCore extends EarlyStat { mons: string[]; lift: number; antes: number; ahora: number; p_cambio: number }
export interface EarlyTech extends EarlyStat { forma: string; cat: string; opcion: string; uso: number; nforma: number; pts_resto: number; dif: number; p_dif: number }
export interface EarlyCombo extends EarlyStat { atacante: string; ataque: string; tipo: string; alcance: string; comp: string; mec: string; con: number; sin: number }
/** Meta temprano (early.json): campo completo, cores, techs y combos con el compañero. */
export interface Early {
	equipos: number; jugadores: number; torneos: number; desde: string; hasta: string; mitad: string; na: number; nb: number;
	suben: EarlyCore[]; rinden: EarlyCore[]; techs: EarlyTech[]; combos: EarlyCombo[];
}
