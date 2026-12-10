/* Rutas de la página: /<reg>/<sección>/<detalle>/. Sin dependencias de SvelteKit (lo usa también el prerender). */

/** id interno de cada pestaña → tramo de la ruta ('' = Resumen, la raíz de la regulación) */
/** dominio de la página publicada (enlace canónico, og:url y sitemap) */
export const SITIO = 'https://hector310595.github.io';

export const TRAMO: Record<string, string> = {
	resumen: '', uso: 'uso', megas: 'megas', herramientas: 'herramientas', rendimiento: 'rendimiento',
	arquetipos: 'familias', matchups: 'matchups', equipos: 'torneos',
	sets: 'pokemon', 'stat-points': 'velocidad',
	tendencias: 'noticias', 'tend-uso': 'tendencias', 'tend-sets': 'tendencias-sets', 'tend-gc': 'global-challenge'
};
export const DE_TRAMO: Record<string, string> = Object.fromEntries(Object.entries(TRAMO).map(([k, v]) => [v, k]));

/** nombre → tramo de URL: minúsculas, sin tildes, solo letras, números y guiones */
export const slug = (s: string) =>
	String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** ruta relativa a la base: 'mc/familias/rain/' */
export const rutaDe = (reg: string, id: string, det = '') => {
	const t = TRAMO[id] ?? '';
	return reg + '/' + (t ? t + '/' : '') + (t && det ? slug(det) + '/' : '');
};
