<script lang="ts">
	/* Stat points como chips: "Atk 32 · Spe 32" (solo los mayores que 0). */
	let { sp }: { sp: string } = $props();
	const L = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
	const v = $derived(String(sp).split('/').map(Number));
</script>

<span class="spf">{#if v.some((x) => x > 0)}{#each v as x, i (i)}{#if x > 0}<span>{L[i]} <b>{x}</b></span>{/if}{/each}{:else}—{/if}</span>
