<script lang="ts">
	import Fila from '#lib/ui/Fila.svelte';
	import Sprite from '#lib/ui/Sprite.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import Tabla from '#lib/ui/Tabla.svelte';
	import Dispersion from '#lib/ui/Dispersion.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { conversion, torneosWR, winrates } from '#lib/meta/meta.ts';
	import { disp, num, pct, pp } from '#lib/meta/formato.ts';
	import type { Col } from '#lib/ui/tabla.ts';

	const M = usarMeta();
	const conv = conversion(M), wr = winrates(M), nt = torneosWR(M);
	/* tabla: primero los que se apartan (más diferencia Top 8 − Top 32), después el resto por partidas */
	const parejo = (r: { lectura: string }) => r.lectura === 'Según lo esperado';
	const tconv = conv.map((r) => ({ ...r, dif: r.pct_top8 - r.pct_top32 }))
		.sort((a, b) => +parejo(a) - +parejo(b) || (parejo(a) ? b.partidas - a.partidas : Math.abs(b.dif) - Math.abs(a.dif)));
	type C = (typeof tconv)[number];
</script>

{#snippet pk(r: C)}<span class="pk"><Sprite n={r.pokemon} />{disp(r.pokemon)}</span>{/snippet}
{#snippet lectura(r: C)}{#if parejo(r)}<span class="muted">parejo</span>{:else}<span class="chip {r.lectura === 'Llega más lejos' ? 'up' : 'dn'}">{r.lectura}</span>{/if}{/snippet}

<div class="duo">
<Tarjeta titulo="¿Lo más usado es lo que más gana?" pestana="rendimiento">
	<p class="note" id="wr-note">Uso (horizontal, escala logarítmica) frente a win rate en todas las rondas de {nt} torneos. Solo Pokémon con 200+ partidas.</p>
	<Dispersion filas={conv} />
</Tarjeta>

<Tarjeta titulo="¿Llega más lejos de lo que su uso sugiere?" pestana="rendimiento">
	<p class="note">Su % en el Top 8 frente a su % en el Top 32. Arriba, los que se apartan de lo esperado.</p>
	<Tabla id="t-conv" filas={tconv} cols={[
		{ k: 'pokemon', t: 'Pokémon', celda: pk },
		{ k: 'pct_top32', t: '% Top 32', n: true, f: (r) => pct(r.pct_top32) },
		{ k: 'pct_top8', t: '% Top 8', n: true, f: (r) => pct(r.pct_top8) },
		{ k: 'dif', t: 'Top 8 − Top 32', n: true, f: (r) => pp(r.dif), cls: (r) => (parejo(r) ? '' : r.dif > 0 ? 'pos' : 'neg') },
		{ k: 'lectura', t: 'Lectura', celda: lectura },
		{ k: 'winrate', t: 'Win rate campo', n: true, f: (r) => pct(r.winrate), cls: (r) => (r.winrate >= 0.52 ? 'pos' : r.winrate <= 0.48 ? 'neg' : '') },
		{ k: 'partidas', t: 'Partidas', n: true, f: (r) => num(r.partidas) }
	] satisfies Col<C>[]} />
</Tarjeta>
</div>

<Tarjeta titulo="¿Quién gana más partidas?" pestana="rendimiento">
	<p class="note">Todas las rondas de los torneos con resultados abiertos. Solo Pokémon con 200+ partidas.</p>
	<div class="rows two" id="r-wr">
		{#each wr as r (r.pokemon)}
			{@const d = r.winrate - 0.5}
			<Fila n={r.pokemon} dv barras={[[Math.min(50, (Math.abs(d) / 0.1) * 50), d >= 0 ? 'pos' : 'neg']]}
				title="{disp(r.pokemon)}: {r.wins} victorias, {r.losses} derrotas">
				{#snippet valor()}<b>{pct(r.winrate)}</b> · {r.wins}-{r.losses}{/snippet}
			</Fila>
		{/each}
	</div>
</Tarjeta>
