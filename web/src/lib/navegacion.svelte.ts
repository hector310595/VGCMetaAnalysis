/* Pestañas de la página y navegación entre ellas por ruta: /<reg>/<sección>/<detalle>/ (ver rutas.ts). */
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import type { Meta } from './meta/core.ts';
import { pkKey } from './meta/dialogos.ts';
import { DE_TRAMO, rutaDe, slug } from './rutas.ts';

export const GRUPOS: { g: string; lab: string; p: [string, string][] }[] = [
	{ g: 'resumen', lab: 'Resumen', p: [['resumen', 'Resumen']] },
	{ g: 'meta', lab: 'Meta', p: [['uso', 'Uso'], ['megas', 'Megas'], ['herramientas', 'Herramientas'], ['rendimiento', 'Rendimiento']] },
	{ g: 'equipos', lab: 'Equipos', p: [['arquetipos', 'Familias'], ['matchups', 'Matchups'], ['equipos', 'Torneos']] },
	{ g: 'pokemon', lab: 'Pokémon', p: [['sets', 'Ficha'], ['stat-points', 'Velocidad y stats']] },
	{ g: 'tendencias', lab: 'Tendencias', p: [['tendencias', 'Noticias'], ['tend-uso', 'Uso'], ['tend-sets', 'Sets'], ['tend-gc', 'Global Challenge']] }
];
export const PAGINAS = GRUPOS.flatMap((x) => x.p.map((y) => y[0]));
export const grupoDe = (id: string) => GRUPOS.find((x) => x.p.some((y) => y[0] === id));

/**
 * cur: pestaña visible · det: detalle de la ruta (tramo con slug) · ultima: última subpestaña de cada grupo ·
 * vistas: pestañas ya abiertas (se montan la primera vez)
 */
export const nav = $state({ cur: '', det: '', ultima: {} as Record<string, string>, vistas: {} as Record<string, boolean> });

function mostrar(id: string) {
	const G = grupoDe(id);
	if (!G) return;
	nav.cur = id;
	nav.ultima[G.g] = id;
	nav.vistas[id] = true;
}

/** la ruta manda: sección y detalle salen de ella ('' = Resumen) */
export function desdeRuta(ruta: string) {
	const [t, ...resto] = (ruta || '').split('/').filter(Boolean);
	const id = DE_TRAMO[t ?? ''] ?? 'resumen';
	if (id !== nav.cur) mostrar(id);
	nav.det = id === 'resumen' ? '' : resto.join('/');
}

let M: Meta | null = null;
export const ponerMetaNav = (m: Meta) => (M = m);

type Ir = { reemplazar?: boolean };
const href = (id: string, det = '') => resolve('/') + rutaDe(M!.reg, id, det);
const ira = (id: string, det = '', o: Ir = {}) => goto(href(id, det), { reset: false, replace: !!o.reemplazar });

/** cambia de pestaña (sin detalle) */
export const navegar = (id: string) => ira(id);

/** detalle de la ruta si la pestaña visible es `id`: el elemento de `lista` cuyo slug coincide */
export function detalle(id: string, lista: string[]) {
	if (nav.cur !== id || !nav.det) return undefined;
	return lista.find((k) => slug(k) === nav.det);
}
/** la pestaña cambió lo elegido: lo pone en la ruta (sin agregar al historial) */
export function ponerDetalle(id: string, k: string) {
	if (nav.cur !== id || slug(k) === nav.det) return;
	ira(id, k, { reemplazar: true });
}

export function irPokemon(n: string) {
	const k = M && pkKey(M, n);
	if (!k) return;
	ira('sets', k).then(() => window.scrollTo({ top: document.getElementById('p-sets')!.offsetTop - 90, behavior: 'smooth' }));
}
export function irFamilia(a: string) {
	ira('arquetipos', a).then(() =>
		setTimeout(() => {
			const c = document.getElementById('anat-card');
			if (c) {
				c.classList.remove('collapsed');
				c.scrollIntoView({ behavior: 'smooth', block: 'start' });
			}
		}, 60)
	);
}
export const irNoticia = (i: number) => ira('tendencias', String(i + 1));
export const irTorneo = (ev: string) => ira('equipos', ev);

/** enlaces viejos con hash (#arquetipos/Rain, #sets/Garchomp…): pasan a la ruta nueva */
export function desdeHashViejo() {
	const h = decodeURIComponent(location.hash.slice(1));
	if (!h) return false;
	const [id, ...sub] = h.split('/');
	if (!PAGINAS.includes(id)) return false;
	ira(id, sub.join('/'), { reemplazar: true });
	return true;
}
