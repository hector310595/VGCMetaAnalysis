/*
 * Qué rutas se generan: cada sección de cada regulación y el detalle de las que lo tienen
 * (familia, matchup, torneo, Pokémon, noticia). Solo corre al armar el sitio.
 */
import { readFileSync } from 'node:fs';
import regs from '#lib/generated/regs.json';
import { TRAMO, slug } from '#lib/rutas.ts';
import type { EntryGenerator } from './$types';

type Compacta = { _c: string[]; _r: unknown[][] };
const leer = (reg: string, k: string) => JSON.parse(readFileSync(`static/data/${reg}/${k}.json`, 'utf-8'));
const columna = (t: Compacta, c: string) => {
	const i = t._c.indexOf(c);
	return [...new Set(t._r.map((r) => String(r[i])))];
};

export const entries: EntryGenerator = () => {
	const out: { reg: string; ruta: string }[] = [];
	for (const r of regs.todas.filter((x) => x.datos)) {
		const fams = columna(leer(r.id, 'arquetipos_eq'), 'arquetipo').filter((a) => !a.startsWith('Otros'));
		const det: Record<string, string[]> = {
			arquetipos: fams,
			matchups: fams,
			equipos: columna(leer(r.id, 'equipos'), 'event'),
			sets: columna(leer(r.id, 'sets'), 'pokemon'),
			tendencias: (leer(r.id, 'noticias') as unknown[]).map((_, i) => String(i + 1))
		};
		for (const [id, t] of Object.entries(TRAMO)) {
			out.push({ reg: r.id, ruta: t });
			const vistos = new Map<string, string>();
			for (const k of det[id] || []) {
				const s = slug(k);
				if (vistos.has(s) && vistos.get(s) !== k) throw new Error(`ruta repetida: ${t}/${s} (${vistos.get(s)} y ${k})`);
				vistos.set(s, k);
			}
			for (const s of vistos.keys()) out.push({ reg: r.id, ruta: t + '/' + s });
		}
	}
	return out;
};
