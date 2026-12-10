<script lang="ts">
	/* Stats finales y percentil de velocidad frente a todos los spreads publicados. */
	let { st, todas }: { st: string; todas: number[] } = $props();
	const v = $derived(!st || st === '—' ? null : st.split('/').map((x) => +x.trim()));
	const pctl = $derived.by(() => {
		if (!v) return 0;
		let lo = 0;
		while (lo < todas.length && todas[lo] < v[5]) lo++;
		return Math.round((100 * lo) / todas.length);
	});
</script>

{#if v}
	<div class="stc" title="HP / Atk / Def / SpA / SpD · Velocidad"><span class="mono">{v.slice(0, 5).join(' / ')}</span><span><b>Vel. {v[5]}</b> <small
				title="Comparado con la velocidad final de todos los spreads publicados del formato (sin Tailwind ni Trick Room)">más rápido que el {pctl}%</small></span></div>
{:else}
	<div class="stc">—</div>
{/if}
