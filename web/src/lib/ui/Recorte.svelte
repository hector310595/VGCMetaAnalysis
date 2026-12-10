<script lang="ts">
	/* Muestra solo los primeros n hijos y el resto tras un botón (como clampKids de la app vieja). */
	import type { Snippet } from 'svelte';
	let { id, clase, n, lab, total, fijos, hijo }: {
		id: string; clase: string; n: number; lab: string; total: number; fijos?: (i: number) => boolean; hijo: Snippet<[number, boolean]>;
	} = $props();
	let abierto = $state(false);
	const corta = $derived(total > n + 2);
</script>

<div class={clase} {id}>
	{#each Array(total) as _, i (i)}{@render hijo(i, corta && !abierto && i >= n && !fijos?.(i))}{/each}
</div>
{#if corta}<button type="button" class="more clampb" onclick={() => (abierto = !abierto)}>{abierto ? 'Ver menos' : lab + ' (' + (total - n) + ')'}</button>{/if}
