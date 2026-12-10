<script lang="ts">
	import Fila from '#lib/ui/Fila.svelte';
	import Sprite from '#lib/ui/Sprite.svelte';
	import ItemImg from '#lib/ui/ItemImg.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import Tabla from '#lib/ui/Tabla.svelte';
	import Leyenda8 from '#lib/ui/Leyenda8.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { objetos, usoTabla } from '#lib/meta/meta.ts';
	import { t8dir } from '#lib/meta/t8.ts';
	import { disp, pct, pct0 } from '#lib/meta/formato.ts';
	import type { Col } from '#lib/ui/tabla.ts';

	const M = usarMeta();
	const filas = usoTabla(M);
	const mx = filas[0]?.pct || 1;
	const objs = objetos(M).slice(0, 16);
	const mxo = objs[0]?.veces || 1, N = M.S.length;
	type F = (typeof filas)[number];
	const spp = (v: number) => (v > 0 ? '+' : '') + (v * 100).toFixed(1) + ' pts';
</script>

{#snippet pk(r: F)}<span class="pk"><Sprite n={r.pokemon} />{disp(r.pokemon)}</span>{/snippet}

<Tarjeta titulo="¿Qué Pokémon se juegan más?" pestana="uso">
	<p class="note">% de equipos del Top 32 que lo llevan. La marca es su % en el Top 8.</p>
	<Leyenda8 />
	<div class="rows" id="r-uso">
		{#each filas.slice(0, 24) as r (r.pokemon)}
			{@const d = t8dir(r.pct, r.pct_top8)}
			<Fila n={r.pokemon} barras={[[(r.pct / mx) * 100], [(r.pct_top8 / mx) * 100, 'm8 ' + d]]}
				title="{disp(r.pokemon)}: {r.equipos} equipos, {r.top8} en Top 8">
				{#snippet valor()}<b>{pct(r.pct)}</b> · <span class="v8 {d}">{d === 'up' ? '▲' : d === 'down' ? '▼' : ''}{pct(r.pct_top8)}</span>{/snippet}
			</Fila>
		{/each}
	</div>
</Tarjeta>

<Tarjeta titulo="Tabla completa" pestana="uso" plegada>
	<p class="note">Ordena pulsando una columna.</p>
	<Tabla id="t-uso" filas={filas} cols={[
		{ k: 'pokemon', t: 'Pokémon', celda: pk },
		{ k: 'equipos', t: 'Equipos', n: true },
		{ k: 'pct', t: '% Top 32', n: true, f: (r) => pct(r.pct) },
		{ k: 'top8', t: 'En Top 8', n: true },
		{ k: 'pct_top8', t: '% Top 8', n: true, f: (r) => pct(r.pct_top8) },
		{ k: 'delta', t: 'Top 8 − Top 32', n: true, f: (r) => spp(r.delta), cls: (r) => (r.delta > 0.02 ? 'pos' : r.delta < -0.02 ? 'neg' : '') }
	] satisfies Col<F>[]} />
</Tarjeta>

<Tarjeta titulo="¿Qué objetos se llevan?" pestana="uso">
	<p class="note">Sin megapiedras. Número y % de Pokémon del Top 32 que lo llevan, y quién lo lleva.</p>
	<div class="itab" id="r-objtot">
		<div class="ihd"><span></span><span>Objeto</span><span>Pokémon que lo llevan</span><span>Quién lo lleva (nº de veces)</span></div>
		{#each objs as r (r.item)}
			<div class="irow" title="{r.item}: {r.veces} de {N} Pokémon del Top 32 ({pct(r.veces / N)})">
				<ItemImg n={r.item} />
				<div class="inm">{r.item}</div>
				<div class="itrk"><span class="bar"><i style:width="{((r.veces / mxo) * 100).toFixed(1)}%"></i></span><span class="iv"><b>{r.veces}</b> · {pct0(r.veces / N)}</span></div>
				<div class="icar">
					{#each r.por as o (o.p)}<span title="{disp(o.p)}: {o.k}"><Sprite n={o.f} /><b>{o.k}</b></span>{/each}
					{#if r.resto > 0}<span class="mas" title="{r.resto} más entre otros Pokémon">+{r.resto}</span>{/if}
				</div>
			</div>
		{/each}
	</div>
</Tarjeta>
