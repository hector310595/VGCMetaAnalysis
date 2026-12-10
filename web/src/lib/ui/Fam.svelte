<script lang="ts">
	/* Nombre de familia con su etiqueta (Sol, Lluvia…), como arqLabel de la app vieja. */
	import { arqName, arqTag, tagClass } from '#lib/meta/familias.ts';
	let { a }: { a: string } = $props();
	const t = $derived(arqTag(a));
</script>

{#if t}<span class="chip {tagClass(a)}">{t}</span>{' '}{/if}{arqName(a)}
