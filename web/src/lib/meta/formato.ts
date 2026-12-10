/* Formatos y nombres que se muestran en la interfaz. */

export const pct = (v: number | null | undefined) =>
	v == null || isNaN(v) ? '—' : (v * 100).toFixed(1).replace('.', ',') + '%';
export const pct0 = (v: number | null | undefined) =>
	v == null || isNaN(v) ? '—' : Math.round(v * 100) + '%';

/** Número con coma decimal y punto de miles (también en 4 cifras): 33539 → '33.539', 3.62 → '3,6'. */
export const num = (v: number, dec = 0) => {
	const [e, d] = Math.abs(v).toFixed(dec).split('.');
	return (v < 0 && +(e + (d || '')) !== 0 ? '−' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + d : '');
};
/** Con signo: +3,6 / −2,0 / 0 */
export const sgn = (v: number, dec = 0) => (v > 0 && +v.toFixed(dec) !== 0 ? '+' : '') + num(v, dec);
/** Diferencia de uso o de proporción, en puntos porcentuales: 0.124 → '+12,4 pp' */
export const pp = (v: number, dec = 1) => sgn(v * 100, dec) + ' pp';
/** Diferencia de win rate, en puntos: 0.036 → '+3,6 pts' */
export const ptsWR = (v: number, dec = 1) => sgn(v * 100, dec) + ' pts';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** '2026-12-06' → '6 dic' */
export const fmtDate = (d: string) => {
	const t = new Date(d + 'T00:00:00Z');
	return t.getUTCDate() + ' ' + MESES[t.getUTCMonth()];
};

/** Domingo de la semana de esa fecha (las semanas cierran en domingo, como los torneos). */
export const weekKey = (d: string) => {
	const t = new Date(d + 'T00:00:00Z');
	t.setUTCDate(t.getUTCDate() + ((7 - t.getUTCDay()) % 7));
	return t.toISOString().slice(0, 10);
};

export const daysBack = (n: number, ref: string) => {
	const t = new Date(ref + 'T00:00:00Z');
	t.setUTCDate(t.getUTCDate() - n);
	return t.toISOString().slice(0, 10);
};

const MES_EN: Record<string, string> = {
	Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
	Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12'
};
/** Fecha de un spread ("12 Oct 2026") en ISO. */
export const spISO = (r: { date?: string }) => {
	const m = (r.date || '').match(/(\d+) (\w{3}) (\d{4})/);
	return m ? m[3] + '-' + MES_EN[m[2]] + '-' + m[1].padStart(2, '0') : '';
};

/** Especie base de una forma: 'Charizard-Mega-Y' → 'Charizard'. Floette siempre es Floette Flor Eterna. */
export const baseOf = (m: string) => {
	const b = m.split('-Mega')[0];
	return b === 'Floette' ? 'Floette-Eternal' : b;
};

const DISP: Record<string, string> = {
	'Floette-Eternal': 'Floette',
	Indeedee: 'Indeedee ♂',
	'Indeedee-F': 'Indeedee ♀',
	Basculegion: 'Basculegion ♂',
	'Basculegion-F': 'Basculegion ♀',
	Meowstic: 'Meowstic ♂',
	'Meowstic-F': 'Meowstic ♀'
};
export const disp = (n: string) => DISP[n] || n;

export const megaLabel = (m: string) =>
	m.includes('-Mega') ? 'Mega ' + m.replace(/-Mega-?/, ' ').replace('-F ', ' ♀ ').trim() : disp(m);

/** Internacionales > regionales > VR > resto. */
export const tierRank = (tier: string, ev: string) => {
	const t = (tier || '') + ' ' + (ev || '');
	return /internacional|international|world|mundial|\b(NA|EU|LA|OC)IC\b/i.test(t)
		? 0
		: /regional|special/i.test(t)
			? 1
			: /VR Challenge|victory road|^ ?VR /i.test(t)
				? 2
				: 3;
};

export const esPiedra = (it: string) => /(ite|ite [XYZ])$/.test(it) && !['White Herb', 'Light Clay'].includes(it);
