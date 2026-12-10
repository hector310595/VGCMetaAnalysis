<script lang="ts">
	/* Buscador global: Pokémon, familias, jugadores y torneos. */
	import { usarMeta, ir } from '#lib/contexto.ts';
	import { conteoSets } from '#lib/meta/pokemon.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { disp } from '#lib/meta/formato.ts';
	import { jugadores } from '#lib/meta/dialogos.ts';
	import { listaTorneos } from '#lib/meta/torneos.ts';
	import Sprite from './Sprite.svelte';
	import { irTorneo } from '#lib/navegacion.svelte.ts';

	const M = usarMeta();
	const nz = (t: string) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
	type Item = { k: string; l: string; ic: string; alt?: string; n: string; go: () => void };

	let IDX: Item[] | null = null;
	const indice = () => {
		if (IDX) return IDX;
		const L: Omit<Item, 'n'>[] = [];
		Object.keys(conteoSets(M).n).forEach((k) => L.push({ k: 'Pokémon', l: disp(k), ic: k, go: () => ir.pokemon(k) }));
		M.rank.filter((r) => !r.otros).forEach((r) => L.push({ k: 'Familia', l: arqName(r.arquetipo), ic: M.FORM_A(r.arquetipo), go: () => ir.familia(r.arquetipo) }));
		Object.values(jugadores(M)).forEach((o) => {
			const b = o.rs[0];
			L.push({
				alt: [...new Set(o.rs.map((r) => r.player))].join(' '),
				k: o.rs.length > 1 ? o.rs.length + ' resultados · mejor ' + b.place + '.º ' + b.event : b.place + '.º ' + b.event,
				l: o.name, ic: b.mons.split(' / ')[0],
				go: () => (o.rs.length > 1 ? ir.jugador(o.key) : ir.equipo(b.team_id))
			});
		});
		listaTorneos(M).forEach((ev) => L.push({ k: 'Torneo', l: ev, ic: '', go: () => irTorneo(ev) }));
		return (IDX = L.map((o) => ({ ...o, n: nz(o.l) + (o.alt ? ' ' + nz(o.alt) : '') })));
	};

	let q = $state(''), on = $state(0), abierto = $state(false), inp = $state<HTMLInputElement>();
	const hits = $derived.by(() => {
		const s = nz(q.trim());
		if (s.length < 2) return [];
		return indice().filter((o) => o.n.includes(s)).sort((a, b) => (a.n.startsWith(s) ? 0 : 1) - (b.n.startsWith(s) ? 0 : 1) || a.l.length - b.l.length).slice(0, 8);
	});
	const pick = (o: Item) => {
		abierto = false;
		q = '';
		inp?.blur();
		o.go();
	};
	const tecla = (e: KeyboardEvent) => {
		if (e.key === 'ArrowDown') (on = Math.min(hits.length - 1, on + 1)), (abierto = true), e.preventDefault();
		else if (e.key === 'ArrowUp') (on = Math.max(0, on - 1)), (abierto = true), e.preventDefault();
		else if (e.key === 'Enter' && hits[on]) pick(hits[on]), e.preventDefault();
		else if (e.key === 'Escape') abierto = false;
	};
</script>

<div class="gsearch">
	<input id="gs" type="search" placeholder="Buscar Pokémon, familia, jugador o torneo" aria-label="Buscar" autocomplete="off" bind:this={inp} bind:value={q}
		oninput={() => ((on = 0), (abierto = true))} onkeydown={tecla} onblur={() => setTimeout(() => (abierto = false), 120)} />
	<div class="gsres" id="gs-res" role="listbox" hidden={!abierto || !hits.length}>
		{#each hits as o, i (i)}
			<button type="button" role="option" aria-selected={i === on} class={i === on ? 'on' : undefined} onmousedown={(e) => (e.preventDefault(), pick(o))}>{#if o.ic && M.sprite(o.ic)}<Sprite n={o.ic} />{/if}<span>{o.l}</span><small>{o.k}</small></button>
		{/each}
	</div>
</div>
