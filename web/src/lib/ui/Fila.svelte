<script lang="ts">
	/* Fila con sprite, nombre, barra y valor (clase .row de app.css). */
	import type { Snippet } from 'svelte';
	import Sprite from './Sprite.svelte';
	import Pista from './Pista.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { disp } from '#lib/meta/formato.ts';
	let { n, label, barras, title, valor, dv = false, clase = '', onclick }: {
		n: string; label?: string; barras: [number | null, string?][]; title?: string; valor: Snippet; dv?: boolean; clase?: string; onclick?: () => void;
	} = $props();
	const M = usarMeta();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['row', clase].filter(Boolean).join(' ')} {title} {onclick} style:cursor={onclick ? 'pointer' : undefined}>
	{#if n && M.sprite(n)}<Sprite {n} />{:else}<span class="ph"></span>{/if}
	<div class="nm">{label && label !== n ? label : disp(n)}</div>
	<Pista {barras} {dv} />
	<div class="val">{@render valor()}</div>
</div>
