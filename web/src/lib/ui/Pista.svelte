<script lang="ts">
	/* Pista de barras (.trk): barras [ancho %, clase]; null se salta; la clase m8 … es la marca del Top 8. */
	let { barras, dv = false }: { barras: [number | null, string?][]; dv?: boolean } = $props();
</script>

<div class="trk" class:dv>
	{#each barras as [w, c], i (i)}
		{#if w != null}
			{@const x = Math.max(0, Math.min(100, w))}
			{#if c?.startsWith('m8')}<b class={c} style:left="calc({x}% - 2px)"></b>{:else}<i class={c || undefined} style:width="{x}%"></i>{/if}
		{/if}
	{/each}
</div>
