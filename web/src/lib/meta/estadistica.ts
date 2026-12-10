/* Pruebas estadísticas de las noticias. */

const LF = (() => {
	const a = [0];
	for (let i = 1; i < 4000; i++) a[i] = a[i - 1] + Math.log(i);
	return a;
})();

/** Prueba exacta de Fisher (dos colas) para la tabla [[a, b], [c, d]]. */
export function fisher(a: number, b: number, c: number, d: number) {
	const r1 = a + b, r2 = c + d, c1 = a + c, n = r1 + r2;
	const pr = (x: number) =>
		Math.exp(LF[r1] + LF[r2] + LF[c1] + LF[n - c1] - LF[n] - LF[x] - LF[r1 - x] - LF[c1 - x] - LF[r2 - c1 + x]);
	const p0 = pr(a);
	let p = 0;
	for (let x = Math.max(0, c1 - r2); x <= Math.min(r1, c1); x++) {
		const q = pr(x);
		if (q <= p0 * (1 + 1e-7)) p += q;
	}
	return Math.min(1, p);
}

/** Distribución normal acumulada. */
export const Phi = (z: number) => {
	const t = 1 / (1 + (0.3275911 * Math.abs(z)) / Math.SQRT2);
	const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp((-z * z) / 2);
	return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
};
