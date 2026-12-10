<script lang="ts">
	/* Fila sin sprite (.row.nosp): nombre (con ícono si es objeto), barra y valor. */
	import type { Snippet } from 'svelte';
	import Pista from './Pista.svelte';
	import ItemImg from './ItemImg.svelte';
	let { label, barras, title, valor, item = false, dv = false }: {
		label: string; barras: [number | null, string?][]; title?: string; valor: Snippet; item?: boolean; dv?: boolean;
	} = $props();
</script>

<div class="row nosp" {title}>
	{#if item}<div class="nm wi"><ItemImg n={label} /><span>{label}</span></div>{:else}<div class="nm">{label}</div>{/if}
	<Pista {barras} {dv} />
	<div class="val">{@render valor()}</div>
</div>
