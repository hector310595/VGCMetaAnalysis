/* sitemap.xml: todas las rutas que se prerenderizan, con la URL completa de la página publicada. */
import { SITIO } from '#lib/rutas.ts';
import { entries } from '../[reg=reg]/[...ruta]/+page.server.ts';

export const prerender = true;

export const GET = async () => {
	const rutas = ['/', ...(await entries()).map((e) => `/${e.reg}/${e.ruta ? e.ruta + '/' : ''}`)];
	const base = process.env.BASE_PATH ?? ''; // como en vite.config.ts (resolve da rutas relativas al prerenderizar)
	const hoy = new Date().toISOString().slice(0, 10);
	const xml =
		'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		rutas.map((r) => `<url><loc>${SITIO}${base}${encodeURI(r)}</loc><lastmod>${hoy}</lastmod></url>`).join('\n') +
		'\n</urlset>\n';
	return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
