<script lang="ts">
	/* Repartos más usados en la ladder in-game para una forma. */
	import SpChips from './SpChips.svelte';
	import type { ladderDe } from '#lib/meta/pokemon.ts';
	let { L }: { L: NonNullable<ReturnType<typeof ladderDe>> } = $props();
</script>

<span class="blk">Ladder T7</span>
<div class="blsp ldr" title={L.title}>
	{#each L.rows as o, i (i)}<div class="ladr"><small class="mono">{o.p}</small><SpChips sp={o.v.join('/')} /></div>{/each}
	<small class="muted">{L.nats}</small>
	{#if L.tag}<small class="ladtag" title={L.note}>{L.tag}</small>{/if}
</div>
