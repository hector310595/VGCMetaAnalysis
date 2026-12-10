/* Comparación Top 8 vs. Top 32: más presente, menos presente o parecido. */
export const t8dir = (a: number, b: number | null) => {
	if (b == null) return 'eq';
	const th = Math.max(0.02, a * 0.15);
	return b - a >= th ? 'up' : a - b >= th ? 'down' : 'eq';
};
