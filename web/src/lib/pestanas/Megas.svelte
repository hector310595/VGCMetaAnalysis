<script lang="ts">
	import Sprite from '#lib/ui/Sprite.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import Tabla from '#lib/ui/Tabla.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { parejas } from '#lib/meta/meta.ts';
	import { pct0 } from '#lib/meta/formato.ts';
	import type { Col } from '#lib/ui/tabla.ts';

	const M = usarMeta();
	const megas = M.megas, mx = megas[0]?.pct || 1;
	const pares = parejas(M);
	type P = (typeof pares)[number];

	let todas = $state(false), todosPares = $state(false), filtro = $state('');
	const PR = $derived(pares.filter((r) => !filtro || r.tipo === filtro));
	const conv = (r: (typeof megas)[number]) => (r.equipos < 10 ? 'muted' : r.conv_top8 >= 0.29 ? 'pos' : r.conv_top8 <= 0.21 ? 'neg' : '');
</script>

{#snippet pareja(r: P)}
	<span class="pk">{#each r.ms as m (m)}<Sprite n={m} />{/each}{r.ms.map((m) => M.megaLabel(m).replace('Mega ', '')).join(' + ') || '(sin mega)'}</span>
{/snippet}

<div class="duo">
<Tarjeta titulo="¿Qué megas se juegan?" pestana="megas">
	<p class="note">Uso: % de equipos del Top 32 (tramo intenso: única mega del equipo). A Top 8: % de sus equipos que llegan (media 25%).</p>
	<div class="mtab" id="r-megas">
		<div class="mrow hd"><span>Mega</span><span>Uso</span><span class="n">A Top 8</span><span class="n">Títulos</span></div>
		{#each todas ? megas : megas.slice(0, 12) as r (r.mega)}
			<div class="mrow" class:lowss={r.equipos < 10}
				title="{r.equipos} equipos ({r.sola} como única mega, {r.con_otra} con otra{r.companera !== '—' ? '; la compañera más común es ' + r.companera : ''}) · {r.top8} en Top 8{r.campeon ? ' · ganó ' + r.ganados : ''}">
				<span class="pk"><Sprite n={r.mega} cls="mega" />{M.megaLabel(r.mega)}</span>
				<span class="mu"><span class="trk"><i class="b2" style:width="{(r.pct / mx) * 100}%"></i><i style:width="{(r.pct_sola / mx) * 100}%"></i></span><b>{pct0(r.pct)}</b></span>
				<span class="n {conv(r)}">{pct0(r.conv_top8)}</span>
				<span class="n">{r.campeon || '—'}</span>
			</div>
		{/each}
	</div>
	{#if megas.length > 12}
		<button type="button" class="more" id="megas-more" onclick={() => (todas = !todas)}>{todas ? 'Ver menos' : `Ver todas (${megas.length})`}</button>
	{/if}
</Tarjeta>

<Tarjeta titulo="¿Con qué pareja de megas?" pestana="megas">
	<p class="note">Cada equipo cuenta una vez, con su mega o su pareja de megas.</p>
	<div class="ctrl">
		<select id="f-pares" aria-label="Filtro" bind:value={filtro}>
			<option value="">Todas</option><option value="Única mega">Solo única mega</option><option value="Doble mega">Solo doble mega</option>
		</select>
	</div>
	<Tabla id="t-pares" filas={PR} lim={todosPares ? 0 : 8} cols={[
		{ k: 'pareja', t: 'Megas del equipo', celda: pareja },
		{ k: 'equipos', t: 'Equipos', n: true },
		{ k: 'top8', t: 'Top 8', n: true },
		{ k: 'campeon', t: 'Títulos', n: true },
		{ k: 'ganados', t: 'Torneos ganados' }
	] satisfies Col<P>[]} />
	{#if PR.length > 8}
		<button type="button" class="more" id="pares-more" onclick={() => (todosPares = !todosPares)}>{todosPares ? 'Ver menos' : `Ver todas (${PR.length})`}</button>
	{/if}
</Tarjeta>
</div>
