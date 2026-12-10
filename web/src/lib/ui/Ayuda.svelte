<script lang="ts">
	/* Botón de ayuda (ícono "i") que abre una tarjeta flotante con el detalle. Usa popover nativo: se cierra con Esc o
	   tocando fuera, va en la capa superior (no la corta ningún overflow) y se reubica al hacer scroll o cambiar el tamaño. */
	import type { Snippet } from 'svelte';
	let { children, titulo = 'Más detalle' }: { children: Snippet; titulo?: string } = $props();

	const id = 'ay-' + Math.random().toString(36).slice(2, 9);
	let btn = $state<HTMLButtonElement>();
	let pop = $state<HTMLElement>();
	let abierto = $state(false);

	function ubicar() {
		if (!btn || !pop) return;
		const r = btn.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = innerHeight;
		const w = Math.min(380, vw - 16);
		pop.style.width = w + 'px';
		const x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8));
		const h = pop.offsetHeight;
		const abajo = r.bottom + 8 + h <= vh - 8 || r.top - h - 8 < 8;
		pop.style.left = x + 'px';
		pop.style.top = (abajo ? r.bottom + 8 : r.top - h - 8) + 'px';
		pop.style.setProperty('--fx', r.left + r.width / 2 - x + 'px');
		pop.dataset.lado = abajo ? 'abajo' : 'arriba';
	}

	$effect(() => {
		if (!pop) return;
		const t = (e: Event) => {
			abierto = (e as ToggleEvent).newState === 'open';
			if (abierto) ubicar();
		};
		pop.addEventListener('toggle', t);
		return () => pop?.removeEventListener('toggle', t);
	});
	$effect(() => {
		if (!abierto) return;
		const r = () => ubicar();
		addEventListener('scroll', r, { capture: true, passive: true });
		addEventListener('resize', r);
		return () => {
			removeEventListener('scroll', r, { capture: true });
			removeEventListener('resize', r);
		};
	});
</script>

<button bind:this={btn} type="button" class="ay" popovertarget={id} aria-label={titulo} aria-expanded={abierto} title={titulo}
	><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4" /><circle cx="8" cy="4.9" r="1" fill="currentColor" /><path
			d="M8 7.2v4.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg></button
><span bind:this={pop} {id} popover="auto" class="ay-pop" role="note">{@render children()}</span>
