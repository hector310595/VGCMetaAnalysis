<script lang="ts">
	import Spark from '#lib/ui/Spark.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import Tabla from '#lib/ui/Tabla.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { herramientas } from '#lib/meta/meta.ts';
	import { pct, pct0 } from '#lib/meta/formato.ts';
	import type { Col } from '#lib/ui/tabla.ts';

	const T = herramientas(usarMeta());
	type H = (typeof T)[number];
	const cambios = T.filter((r) => Math.abs(r.cambio) >= 0.03).sort((a, b) => Math.abs(b.cambio) - Math.abs(a.cambio)).slice(0, 4);
	const grupos = [...new Set(T.map((r) => r.grupo))].map((g) => ({ g, rs: T.filter((r) => r.grupo === g) }));
	const spp = (v: number) => (v > 0 ? '+' : '') + (v * 100).toFixed(1) + ' pts';
	const signo = (c: number) => (c >= 0.02 ? 'pos' : c <= -0.02 ? 'neg' : '');
</script>

{#snippet dch(r: H)}<span class="dchip {signo(r.cambio) || 'muted'}">{r.cambio > 0 ? '+' : r.cambio < 0 ? '−' : ''}{Math.abs(Math.round(r.cambio * 100))}</span>{/snippet}

<Tarjeta titulo="Lo que más cambió" pestana="herramientas">
	<p class="note">% de equipos del Top 32 que la llevan · antes → últimas 2 semanas.</p>
	<div class="tchg" id="r-tchg">
		{#each cambios as r (r.herramienta)}
			<div class="tcard" title={r.como}>
				<small>{r.grupo}</small><b>{r.herramienta}</b>
				<span class="tv">{pct0(r.antes)} → <b>{pct0(r.ahora)}</b> {@render dch(r)}</span>
				<Spark vals={r.sem} />
			</div>
		{:else}
			<p class="note">Sin cambios de 3 puntos o más.</p>
		{/each}
	</div>
</Tarjeta>

<Tarjeta titulo="Todas las herramientas" pestana="herramientas">
	<p class="note">Ahora = últimas 2 semanas. La línea va semana a semana.</p>
	<div id="r-tools">
		{#each grupos as { g, rs } (g)}
			<div class="sub">{g}</div>
			{#each rs as r (r.herramienta)}
				<div class="trow">
					<span class="nm" title={r.como}>{r.herramienta}</span>
					<span class="tv" title="antes {pct0(r.antes)} → últimas 2 semanas {pct0(r.ahora)}"><b>{pct0(r.ahora)}</b> {@render dch(r)}</span>
					<Spark vals={r.sem} />
				</div>
			{/each}
		{/each}
	</div>
</Tarjeta>

<Tarjeta titulo="Detalle" pestana="herramientas" plegada>
	<Tabla id="t-tools" filas={T} cols={[
		{ k: 'grupo', t: 'Tipo' },
		{ k: 'herramienta', t: 'Herramienta' },
		{ k: 'como', t: 'Cuenta si lleva' },
		{ k: 'pct', t: '% total', n: true, f: (r) => pct(r.pct) },
		{ k: 'pct_top8', t: '% Top 8', n: true, f: (r) => pct(r.pct_top8) },
		{ k: 'antes', t: 'Antes', n: true, f: (r) => pct(r.antes) },
		{ k: 'ahora', t: 'Últimas 2 sem.', n: true, f: (r) => pct(r.ahora) },
		{ k: 'cambio', t: 'Cambio', n: true, f: (r) => spp(r.cambio), cls: (r) => (r.cambio > 0.02 ? 'pos' : r.cambio < -0.02 ? 'neg' : '') }
	] satisfies Col<H>[]} />
</Tarjeta>
