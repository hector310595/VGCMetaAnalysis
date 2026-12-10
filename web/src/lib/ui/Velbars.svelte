<script lang="ts">
	/* Histograma de velocidad final (cuántos sets en cada valor). */
	import { mostrarTip, ocultarTip } from './tip.ts';
	let { dist }: { dist: { vel: number; sets: number }[] } = $props();
	let ancho = $state(0);
	const g = $derived.by(() => {
		if (!dist.length) return null;
		const W = Math.max(300, ancho || 420), H = 170, L = 28, B = 22, T = 8;
		const mn = dist[0].vel, mx = dist[dist.length - 1].vel, my = Math.max(...dist.map((d) => d.sets));
		const xs = (v: number) => L + (W - L - 10) * ((v - mn + 2) / (mx - mn + 4)), ys = (v: number) => T + (H - B - T) * (1 - v / my);
		const bw = Math.max(4, Math.min(16, ((W - L) / (mx - mn + 5)) * 0.8));
		const st = Math.max(1, Math.ceil(my / 4)), yt: number[] = [];
		for (let v = 0; v <= my; v += st) yt.push(v);
		return { W, H, L, xs, ys, bw, yt, xt: dist.length <= 8 ? dist.map((d) => d.vel) : [mn, Math.round((mn + mx) / 2), mx] };
	});
</script>

<div class="chart" id="ch-spvel" bind:clientWidth={ancho}>
	{#if g && ancho}
		<svg viewBox="0 0 {g.W} {g.H}">
			{#each g.yt as v (v)}
				<line x1={g.L} x2={g.W - 6} y1={g.ys(v)} y2={g.ys(v)} stroke="var(--line)" />
				<text x={g.L - 6} y={g.ys(v) + 4} text-anchor="end">{v}</text>
			{/each}
			{#each g.xt as v (v)}<text x={g.xs(v)} y={g.H - 5} text-anchor="middle">{v}</text>{/each}
			{#each dist as d (d.vel)}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<rect x={g.xs(d.vel) - g.bw / 2} y={g.ys(d.sets)} width={g.bw} height={g.ys(0) - g.ys(d.sets)} rx="3" fill="var(--accent)" style:fill="var(--accent)"
					onmousemove={(e) => mostrarTip(e, 'Velocidad ' + d.vel + ': ' + d.sets + ' sets')} onmouseleave={ocultarTip} />
			{/each}
		</svg>
	{/if}
</div>
