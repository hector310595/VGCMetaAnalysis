<script lang="ts">
	/* "<b>Top 32</b> · ▲Top 8" con la flecha según si el Top 8 lo lleva más o menos. */
	import { t8dir } from '#lib/meta/t8.ts';
	let { a, b, f }: { a: number; b: number | null; f: (v: number) => string } = $props();
	const d = $derived(t8dir(a, b));
</script>

<b>{f(a)}</b> · <span class="v8 {d}">Top 8 {b == null ? '—' : (d === 'up' ? '▲' : d === 'down' ? '▼' : '') + f(b)}</span>
