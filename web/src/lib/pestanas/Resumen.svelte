<script lang="ts">
	import type { Snippet } from 'svelte';
	import Sprite from '#lib/ui/Sprite.svelte';
	import Equipo from '#lib/ui/Equipo.svelte';
	import Fila from '#lib/ui/Fila.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import { ir, usarMeta } from '#lib/contexto.ts';
	import { resumen, NIVEL } from '#lib/meta/resumen.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { disp, fmtDate, megaLabel, pct, pct0, pp } from '#lib/meta/formato.ts';

	const M = usarMeta();
	const R = resumen(M);
	const icono = (e: (typeof M.noticias)[number]) => (e.s?.[0] ? M.iconOf(e.s[0]) : null);
</script>

{#snippet pill(lvl: keyof typeof NIVEL)}<span class="pill {NIVEL[lvl][0]}">{NIVEL[lvl][1]}</span>{/snippet}

{#snippet tile(lab: string, big: string, ic: string, go: () => void, cls: string, sub: Snippet)}
	<button type="button" class="stile {cls}" onclick={go}>
		<Sprite n={ic} cls={ic.includes('-Mega') ? 'mega' : ''} />
		<div><span>{lab}</span><b>{big}</b><small>{@render sub()}</small></div>
	</button>
{/snippet}

<div class="lead" id="sum-lead">
	{#if R.principal}
		{@const e = R.principal.e}
		<button type="button" class="lead-b" onclick={() => ir.noticia(R.principal!.i)}>
			{#if icono(e)}<Sprite n={icono(e)!} cls="lead-i" />{/if}
			<div>
				<small>La noticia de la semana · {e.dt} {@render pill(e.res!.lvl)}</small>
				<strong>{e.t}</strong>
				<span class="lead-go">Ver el detalle</span>
			</div>
		</button>
	{/if}
</div>

<div class="sumgrid" id="sum-kpi">
	{#if R.mejor}
		{@const f = R.mejor}
		{#snippet s1()}{f.titulos} {f.titulos === 1 ? 'título' : 'títulos'} · {f.top8} Top 8{/snippet}
		{@render tile('Familia mejor posicionada', arqName(f.arquetipo), M.FORM_A(f.arquetipo), () => ir.familia(f.arquetipo), '', s1)}
	{/if}
	{#if R.sube && R.baja}
		{#snippet s2()}{pct0(R.sube!.old)} → <b>{pct0(R.sube!.rec)}</b> del Top 32<br /><span class="muted">{M.RECTXT} vs. antes</span>{/snippet}
		{@render tile('Familia que más sube', arqName(R.sube.a), M.FORM_A(R.sube.a), () => ir.familia(R.sube!.a), 'up', s2)}
		{#snippet s3()}{pct0(R.baja!.old)} → <b>{pct0(R.baja!.rec)}</b> del Top 32<br /><span class="muted">{M.RECTXT} vs. antes</span>{/snippet}
		{@render tile('Familia que más baja', arqName(R.baja.a), M.FORM_A(R.baja.a), () => ir.familia(R.baja!.a), 'down', s3)}
	{/if}
	{#if R.megaMomento}
		{@const m = R.megaMomento}
		{#snippet s4()}{pct0(m.reciente)} de los equipos<br /><span class="muted">{M.RECTXT}</span>{/snippet}
		{@render tile('Mega del momento', megaLabel(m.nombre), m.nombre, () => ir.pokemon(m.nombre), '', s4)}
	{/if}
	{#if R.campeon}
		{@const c = R.campeon.campeon}
		<a class="stile champ" href={c.paste} target="_blank" rel="noopener">
			<div>
				<span>Último campeón · {R.campeon.torneo} ({fmtDate(R.campeon.fecha)})</span>
				<b>{c.player}</b>
				<small>{arqName(M.AQA[c.team_id] || '')} · {c.paste.includes('pokedata') ? 'ver lista ↗' : 'ver paste ↗'}</small>
			</div>
			<Equipo mons={c.mons} />
		</a>
	{/if}
</div>

<Tarjeta titulo="Otras noticias" pestana="resumen" clase={R.hayNoticias ? '' : 'vacia'}>
	<div class="sumnews" id="sum-news">
		{#each R.otras as { e, i } (i)}
			<button type="button" class="snew" onclick={() => ir.noticia(i)}>
				{#if icono(e)}<Sprite n={icono(e)!} />{/if}
				<div><small>{e.dt} · {@render pill(e.res!.lvl)}</small><b>{e.t}</b></div>
			</button>
		{/each}
		<button type="button" class="more" onclick={() => ir.pestana('tendencias')}>Ver todas las noticias</button>
	</div>
</Tarjeta>

<div class="grid">
	{#each [['Pokémon que suben', R.suben, 'sum-up'], ['Pokémon que bajan', R.bajan, 'sum-down']] as const as [titulo, filas, id] (id)}
		<Tarjeta {titulo} pestana="resumen">
			<p class="note">% de equipos del Top 32 · {M.reg === 'mc' ? 'septiembre' : 'antes'} → {M.RECTXT}</p>
			<div class="rows" {id}>
				{#each filas as o (o.nombre)}
					<Fila n={o.nombre} barras={[[(o.reciente / 0.5) * 100]]}
						title="{disp(o.nombre)}: {M.reg === 'mc' ? 'septiembre' : 'antes'} {pct(o.antes)} → {M.RECTXT} {pct(o.reciente)}">
						{#snippet valor()}
							<b class={o.cambio > 0 ? 'pos' : 'neg'}>{o.cambio > 0 ? '▲ ' : '▼ '}{pp(o.cambio, 0)}</b>
							· {pct0(o.antes)} → {pct0(o.reciente)}
						{/snippet}
					</Fila>
				{/each}
			</div>
		</Tarjeta>
	{/each}
</div>
