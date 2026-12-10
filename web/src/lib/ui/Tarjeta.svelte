<script lang="ts">
	/*
	 * Tarjeta con título que se puede contraer; se recuerda en este navegador (misma clave que la app vieja:
	 * 'vgc-mc-plegadas', { "<pestaña>|<título>": 1 }). `plegada` = cerrada por defecto.
	 */
	import type { Snippet } from 'svelte';
	let { titulo, pestana, plegada = false, clase = '', id, cabeza, children }: {
		titulo: string; pestana: string; plegada?: boolean; clase?: string; id?: string;
		/** cabecera propia (.focus, con el h2 dentro) en lugar del h2 simple */
		cabeza?: Snippet;
		children: Snippet;
	} = $props();

	const KEY = 'vgc-mc-plegadas';
	const k = $derived(pestana + '|' + titulo);
	const leer = (): Record<string, number> => {
		try {
			return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
		} catch {
			return {};
		}
	};
	let cerrada = $state(false);
	$effect.pre(() => {
		const st = leer();
		cerrada = k in st ? !!st[k] : plegada;
	});
	const alternar = (e: MouseEvent) => {
		if ((e.target as HTMLElement).closest('a,select,input')) return;
		cerrada = !cerrada;
		const st = leer();
		st[k] = cerrada ? 1 : 0;
		try {
			localStorage.setItem(KEY, JSON.stringify(st));
		} catch {
			/* sin localStorage */
		}
	};
</script>

<div class="card {clase}" class:fold={plegada} class:collapsed={cerrada} {id}>
	{#snippet boton()}<button type="button" class="cbtn" aria-expanded={!cerrada} aria-label="{cerrada ? 'Expandir' : 'Contraer'}: {titulo}"
			title={cerrada ? 'Expandir' : 'Contraer'}></button>{/snippet}
	{#if cabeza}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="focus chd" onclick={alternar}>{@render cabeza()}{@render boton()}</div>
	{:else}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
		<h2 class="chd" onclick={alternar}>{titulo}{@render boton()}</h2>
	{/if}
	{@render children()}
</div>
