<script lang="ts">
	/* Minigráfica de una serie semanal (área + línea + último punto). */
	let { vals, max }: { vals: number[]; max?: number } = $props();
	const W = 120, H = 30;
	const g = $derived.by(() => {
		if (!vals.length) return null;
		const mx = max || Math.max(0.12, ...vals);
		const xs = (i: number) => 3 + (W - 6) * (vals.length > 1 ? i / (vals.length - 1) : 0.5);
		const ys = (v: number) => H - 3 - ((H - 6) * v) / mx;
		const l = vals.map((v, i) => (i ? 'L' : 'M') + xs(i).toFixed(1) + ' ' + ys(v).toFixed(1)).join(' ');
		return { l, a: l + ' L' + xs(vals.length - 1) + ' ' + (H - 3) + ' L' + xs(0) + ' ' + (H - 3) + ' Z', x: xs(vals.length - 1), y: ys(vals[vals.length - 1]) };
	});
</script>

<svg class="spark" viewBox="0 0 {W} {H}">
	{#if g}
		<path d={g.a} fill="var(--accent)" fill-opacity="0.15" stroke="none" />
		<path d={g.l} fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-linejoin="round" />
		<circle cx={g.x} cy={g.y} r="2.8" fill="var(--accent)" />
	{/if}
</svg>
