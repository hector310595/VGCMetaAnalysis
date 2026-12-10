<script lang="ts">
	/* Uso en el campo (escala log) frente a win rate, con el sprite de cada Pokémon. */
	import { usarMeta } from '#lib/contexto.ts';
	import { disp, pct } from '#lib/meta/formato.ts';
	import { mostrarTip, ocultarTip } from './tip.ts';
	type R = { pokemon: string; uso_campo: number; winrate: number; partidas: number };
	let { filas }: { filas: R[] } = $props();
	const M = usarMeta();

	let ancho = $state(0);
	const g = $derived.by(() => {
		const W = Math.max(320, ancho || 900), H = Math.min(460, Math.max(320, W * 0.5)), m = { t: 16, r: 18, b: 40, l: 46 };
		const mxU = Math.max(...filas.map((r) => r.uso_campo)) * 1.15;
		const mnU = Math.max(0.004, Math.min(...filas.map((r) => r.uso_campo)) * 0.8);
		const y0 = 0.44, y1 = 0.57;
		const xs = (v: number) => m.l + ((W - m.l - m.r) * Math.log(Math.max(v, mnU) / mnU)) / Math.log(mxU / mnU);
		const ys = (v: number) => m.t + (H - m.t - m.b) * (1 - (Math.max(y0, Math.min(y1, v)) - y0) / (y1 - y0));
		return {
			W, H, m, xs, ys, R: Math.max(22, Math.min(34, W / 30)),
			yt: [0.44, 0.46, 0.48, 0.5, 0.52, 0.54, 0.56],
			xt: [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.3, 0.5].filter((v) => v >= mnU && v <= mxU),
			pts: filas.slice().sort((a, b) => a.partidas - b.partidas)
		};
	});
	const txt = (r: R) => disp(r.pokemon) + ': ' + pct(r.winrate) + ' en ' + r.partidas.toLocaleString('es') + ' partidas · uso ' + pct(r.uso_campo);
</script>

<div class="chart" id="ch-scatter" bind:clientWidth={ancho}>
	{#if ancho}
		{@const { W, H, m, xs, ys, R } = g}
		<svg viewBox="0 0 {W} {H}">
			<rect x={m.l} y={m.t} width={W - m.l - m.r} height={ys(0.5) - m.t} fill="var(--up)" fill-opacity="0.06" />
			<rect x={m.l} y={ys(0.5)} width={W - m.l - m.r} height={H - m.b - ys(0.5)} fill="var(--down)" fill-opacity="0.06" />
			{#each g.yt as v (v)}
				<line x1={m.l} x2={W - m.r} y1={ys(v)} y2={ys(v)} stroke={v === 0.5 ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={v === 0.5 ? '4 4' : ''} />
				<text x={m.l - 6} y={ys(v) + 4} text-anchor="end">{Math.round(v * 100)}%</text>
			{/each}
			{#each g.xt as v (v)}
				<line x1={xs(v)} x2={xs(v)} y1={m.t} y2={H - m.b} stroke="var(--line)" />
				<text x={xs(v)} y={H - m.b + 16} text-anchor="middle">{v < 0.01 ? (v * 100).toFixed(1) : Math.round(v * 100)}%</text>
			{/each}
			<text x={(m.l + W - m.r) / 2} y={H - 6} text-anchor="middle">uso en el campo completo (escala logarítmica) →</text>
			<text x={W - m.r - 4} y={m.t + 14} text-anchor="end" style:fill="var(--up)">gana más de lo que pierde</text>
			<text x={W - m.r - 4} y={H - m.b - 6} text-anchor="end" style:fill="var(--down)">pierde más de lo que gana</text>
			{#each g.pts as r (r.pokemon)}
				{@const x = xs(r.uso_campo)}
				{@const y = ys(r.winrate)}
				<image href={M.sprite(r.pokemon)} x={x - R / 2} y={y - R / 2} width={R} height={R} />
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
				<circle cx={x} cy={y} r={R / 2} fill="transparent" onmousemove={(e) => mostrarTip(e, txt(r))} onmouseleave={ocultarTip}
					onclick={(e) => mostrarTip(e, txt(r))} />
			{/each}
		</svg>
	{/if}
</div>
