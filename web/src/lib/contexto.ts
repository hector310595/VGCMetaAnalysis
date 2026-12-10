/* El núcleo de datos se comparte por contexto con todos los componentes de la página. */
import { getContext, setContext } from 'svelte';
import type { Meta } from './meta/core.ts';
import { dlg } from './dialogos.svelte.ts';
import { irFamilia, irNoticia, irPokemon, navegar } from './navegacion.svelte.ts';

const KEY = Symbol('meta');
export const ponerMeta = (m: Meta) => setContext(KEY, m);
export const usarMeta = () => getContext<Meta>(KEY);
export const contextoMeta = (m: Meta) => new Map([[KEY, m]]);

/* Navegación entre pestañas y diálogos. */
export const ir = {
	pestana: navegar,
	familia: irFamilia,
	pokemon: irPokemon,
	noticia: irNoticia,
	/** diálogo con los resultados de un equipo repetido (Equipos destacados) */
	grupo: (i: number) => (dlg.grupo = i),
	/** sets de un equipo del Global Challenge */
	gc: (puesto: string) => (dlg.equipo = { tid: 'GC2#' + puesto, gc: puesto }),
	equipo: (tid: string) => (dlg.equipo = { tid }),
	jugador: (k: string) => (dlg.jugador = k)
};
