<script lang="ts">
	/* Líneas por fin de semana (uso o sets), con etiqueta al final de cada una. */
	import { usarMeta } from '#lib/contexto.ts';
	import { disp, fmtDate, megaLabel, pct } from '#lib/meta/formato.ts';
	import { COLORS, type FilaSem } from '#lib/meta/tendencias.ts';
	import { mostrarTip, ocultarTip } from './tip.ts';
	let { rows, names, id }: { rows: FilaSem[]; names: string[]; id: string } = $props();
	const M = usarMeta();
	const WEEKS = M.WEEKS;
	let ancho = $state(0);
	const g = $derived.by(() => {
		const W = Math.max(320, ancho || 700), H = 280, m = { t: 14, b: 26, l: 40, r: 120 };
		const xs = (i: number) => m.l + (W - m.l - m.r) * (WEEKS.length > 1 ? i / (WEEKS.length - 1) : 0.5);
		const sel = rows.filter((r) => names.includes(r.nombre));
		const mx = Math.min(1, Math.max(0.1, ...sel.map((r) => r.pct)) * 1.12);
		const ys = (v: number) => m.t + (H - m.t - m.b) * (1 - v / mx);
		const step = mx > 0.4 ? 0.1 : 0.05, yt: number[] = [];
		for (let v = 0; v <= mx + 1e-9; v += step) yt.push(v);
		const lstep = Math.ceil((WEEKS.length * 46) / (W - m.l - m.r));
		const xt = WEEKS.map((w, i) => ({ w, i })).filter(({ i }) => !((WEEKS.length - 1 - i) % lstep));
		const series: { n: string; col: string; d: string; pts: { x: number; y: number; r: number; tip: string }[] }[] = [];
		const ends: { n: string; col: string; y: number; v: number }[] = [];
		names.forEach((n, ci) => {
			const col = COLORS[ci % COLORS.length];
			const pts = WEEKS.map((w, i) => {
				const r = rows.find((r) => r.nombre === n && r.semana === w);
				return { i, w, v: r ? r.pct : 0, eq: r ? r.equipos : 0, tot: r ? r.total : 0 };
			}).filter((p) => p.tot > 0);
			if (!pts.length) return;
			series.push({
				n, col, d: pts.map((p, k) => (k ? 'L' : 'M') + xs(p.i).toFixed(1) + ' ' + ys(p.v).toFixed(1)).join(' '),
				pts: pts.map((p, k) => ({ x: xs(p.i), y: ys(p.v), r: k === pts.length - 1 ? 5 : 3.5, tip: fmtDate(p.w) + ' · ' + disp(n) + ': ' + pct(p.v) + ' (' + p.eq + ' de ' + p.tot + ')' }))
			});
			const u = pts[pts.length - 1];
			ends.push({ n, col, y: ys(u.v), v: u.v });
		});
		ends.sort((a, b) => a.y - b.y);
		for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;
		return { W, H, m, xs, ys, yt, xt, series, ends };
	});
</script>

<div class="chart" {id} bind:clientWidth={ancho}>
	{#if ancho}
		{@const { W, H, m, xs, ys } = g}
		<svg viewBox="0 0 {W} {H}">
			{#each g.yt as v (v)}
				<line x1={m.l} x2={W - m.r} y1={ys(v)} y2={ys(v)} stroke="var(--line)" stroke-width="1" />
				<text x={m.l - 6} y={ys(v) + 4} text-anchor="end">{Math.round(v * 100)}%</text>
			{/each}
			{#each g.xt as { w, i } (w)}<text x={xs(i)} y={H - 6} text-anchor="middle">{fmtDate(w)}</text>{/each}
			{#each g.series as s (s.n)}
				<path d={s.d} fill="none" stroke={s.col} stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
				{#each s.pts as p, k (k)}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<circle cx={p.x} cy={p.y} r={p.r} fill={s.col} onmousemove={(e) => mostrarTip(e, p.tip)} onmouseleave={ocultarTip} />
				{/each}
			{/each}
			{#each g.ends as e (e.n)}<text x={W - m.r + 10} y={e.y + 4} style:fill={e.col}>{megaLabel(e.n).replace('Mega ', 'M. ') + ' ' + Math.round(e.v * 100) + '%'}</text>{/each}
		</svg>
	{/if}
</div>
