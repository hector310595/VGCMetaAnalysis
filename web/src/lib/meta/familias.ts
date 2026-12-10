/* Familias: cara, etiqueta de clima y nombre que se muestra. */

export interface FamInfo {
	face: string;
	tag: '' | 'Sol' | 'Lluvia' | 'Sol y lluvia' | 'Arena';
}

export const FAMINFO: Record<string, FamInfo> = {
	'Y-Chu Balance': { face: 'Raichu-Mega-Y', tag: '' },
	Rain: { face: 'Pelipper', tag: 'Lluvia' },
	Psyspam: { face: 'Indeedee-F', tag: '' },
	'Sun Rain': { face: 'Charizard-Mega-Y', tag: 'Sol y lluvia' },
	'Zard Sun (Venusaur)': { face: 'Venusaur', tag: 'Sol' },
	'Big 6': { face: 'Whimsicott', tag: 'Sol' },
	'Zard Glimmora': { face: 'Glimmora', tag: 'Sol' },
	'Zard Aero': { face: 'Aerodactyl-Mega', tag: 'Sol' },
	'Torkoal Sun': { face: 'Torkoal', tag: 'Sol' },
	'Delphox Balance': { face: 'Delphox-Mega', tag: '' },
	'Floette Balance': { face: 'Floette-Mega', tag: '' },
	'Gengar Perish': { face: 'Gengar-Mega', tag: '' },
	Sand: { face: 'Tyranitar-Mega', tag: 'Arena' },
	'Scovillain Froslass': { face: 'Scovillain-Mega', tag: '' },
	'Froslass Balance': { face: 'Froslass-Mega', tag: '' },
	'Glimmora HO': { face: 'Glimmora-Mega', tag: '' },
	/* M-D (provisorio) */
	'Froslass Heatran': { face: 'Froslass-Mega', tag: '' },
	'Zard Whimsicott': { face: 'Charizard-Mega-Y', tag: 'Sol' },
	'Mega Heatran': { face: 'Heatran-Mega', tag: '' },
	'Dondozo Tatsugiri': { face: 'Tatsugiri-Mega', tag: '' },
	'Mega Staraptor': { face: 'Staraptor-Mega', tag: '' },
	'Mega Salamence': { face: 'Salamence-Mega', tag: '' }
};

const PREF = /^(Sol y lluvia|Sol|Lluvia|Arena|Trick Room) · /;

export const arqTag = (a: string) => (FAMINFO[a] ? FAMINFO[a].tag : (a.match(PREF)?.[1] ?? ''));

export const arqName = (a: string) => {
	if (FAMINFO[a]) return a;
	if (!a || a.startsWith('Otros')) return a === 'Otros' ? 'Otros (fuera de las familias)' : a;
	return a.replace(PREF, '').replace(/ · /g, ' + ').replace(/, /g, ' + ');
};

export const tagClass = (a: string) => {
	const t = arqTag(a);
	return t === 'Sol y lluvia' || t === 'Sol'
		? 'sol'
		: t === 'Lluvia'
			? 'lluvia'
			: t === 'Arena'
				? 'arena'
				: t === 'Trick Room'
					? 'tr'
					: /Froslass|Nieve/.test(a) && !FAMINFO[a]
						? 'nieve'
						: '';
};
