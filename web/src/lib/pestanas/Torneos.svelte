<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { detalle, ponerDetalle } from '#lib/navegacion.svelte.ts';
	import Sprite from '#lib/ui/Sprite.svelte';
	import Equipo from '#lib/ui/Equipo.svelte';
	import Fila from '#lib/ui/Fila.svelte';
	import Fam from '#lib/ui/Fam.svelte';
	import Enlace from '#lib/ui/Enlace.svelte';
	import Cuadro from '#lib/ui/Cuadro.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import Tabla from '#lib/ui/Tabla.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { detalleTorneo, famDe, fichasTorneo, filasEquipos, listaTorneos } from '#lib/meta/torneos.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { fmtDate, pct0 } from '#lib/meta/formato.ts';
	import type { Col } from '#lib/ui/tabla.ts';

	const M = usarMeta();
	const EVL = listaTorneos(M);
	const FICHAS = fichasTorneo(M, EVL);

	let ev = $state('');
	let q = $state('');
	/* en celular se muestran 6 torneos y el resto tras un botón */
	let celular = $state(false), todos = $state(false);

	const elegir = async (e: string) => {
		ev = e;
		await tick();
		document.getElementById('evd-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	};
	/* /torneos/<torneo>/ (lo usa el buscador) */
	$effect(() => {
		const k = detalle('equipos', EVL);
		if (k) untrack(() => k !== ev && elegir(k));
	});
	onMount(() => {
		celular = matchMedia('(max-width:620px)').matches;
	});

	const DET = $derived(ev ? detalleTorneo(M, ev) : null);
	const filas = $derived(filasEquipos(M, ev, q));
	type F = (typeof filas)[number];
	const corta = $derived(celular && FICHAS.length > 8 && !todos);
</script>

{#snippet equipo(r: F)}<Equipo mons={r.mons} tid={r.team_id} />{/snippet}
{#snippet fam(r: F)}<Fam a={r.arquetipo} />{/snippet}
{#snippet paste(r: F)}<Enlace u={r.paste} />{/snippet}

<Tarjeta titulo="Torneos" pestana="equipos">
	<p class="note">Campeón, familia ganadora y megas más usadas de cada torneo. Toca uno para ver sus equipos.</p>
	<div class="evs" id="g-ev">
		{#each FICHAS as f, i (f.ev)}
			<button type="button" class="ev" class:clamped={corta && i >= 6} onclick={() => (elegir(f.ev), ponerDetalle('equipos', f.ev))}>
				<div class="top"><b>{f.ev}</b><span class="chip">{f.r0.tier}</span></div>
				<div class="meta"><span>{fmtDate(f.r0.date)}</span><span><b>{(+f.r0.attendance).toLocaleString('es')}</b> jugadores</span></div>
				{#if f.ch}
					<div class="win"><span class="muted">Campeón</span> <b>{f.ch.player}</b></div>
					<Equipo mons={f.ch.mons} tid={f.ch.team_id} />
					<div class="meta"><Fam a={famDe(M, f.ch.team_id)} /></div>
				{/if}
				<div class="megs">{#each f.megas as [m, n] (m)}<span><Sprite n={m} />{n}</span>{/each}</div>
			</button>
		{/each}
	</div>
	{#if celular && FICHAS.length > 8}
		<button type="button" class="more clampb" onclick={() => (todos = !todos)}>{todos ? 'Ver menos' : `Ver todos los torneos (${FICHAS.length - 6})`}</button>
	{/if}
</Tarjeta>

{#if DET}
		<Tarjeta titulo={ev} pestana="equipos" id="evd-card">
			<p class="note" id="evd-n">{fmtDate(DET.r0.date)} · {(+DET.r0.attendance).toLocaleString('es')} jugadores · {DET.r0.tier}</p>
			<div class="sub">Top 8</div>
			<div class="evtop" id="evd-top">
				{#each DET.ts.filter((r) => +r.place <= 8) as r (r.team_id)}
					{@const a = famDe(M, r.team_id)}
					<div class="et"><b>{r.place}.º {r.player}</b><Equipo mons={r.mons} core={M.CORE[a]} tid={r.team_id} /><small><Fam {a} /></small></div>
				{/each}
			</div>
			{#if DET.br}
				<div class="sub" id="evd-bh">Corte final</div>
				<div class="brk" id="evd-br"><Cuadro br={DET.br} ts={DET.ts} /></div>
			{/if}
			{#if DET.campo}
				{@const mx = Math.max(...DET.campo.map((r) => Math.max(r.field, r.t32)), 0.05) * 1.05}
				<div class="sub" id="evd-fh">Familias: campo completo frente al Top 32</div>
				<p class="note" id="evd-fn"><span class="dkey"><span><i style="width:12px;height:12px;box-shadow:inset 0 0 0 2.5px var(--muted)"></i>% de los inscritos</span><span><i
								style="width:9px;height:9px;background:var(--accent)"></i>% del Top 32</span><span>Al final: win rate contra otras familias (atenuado si hay pocas partidas)</span></span></p>
				<div class="rows" id="evd-fam">
					{#each DET.campo as r (r.a)}
						{@const a = (Math.min(r.field, r.t32) / mx) * 100}
						{@const b = (Math.max(r.field, r.t32) / mx) * 100}
						<div class="db" title="{arqName(r.a)}: {r.t} de 32 en el Top 32, {r.k} de {DET.n} inscritos{r.g ? ', ' + r.w + ' de ' + r.g + ' partidas ganadas' : ''}">
							<span class="nm wi"><Sprite n={M.FORM_A(r.a)} /><span>{arqName(r.a)}</span></span>
							<span class="dtrk"><i class="seg {r.t32 > r.field + 0.01 ? 'up' : r.t32 < r.field - 0.01 ? 'dn' : 'fl'}" style:left="{a}%" style:width="{b - a}%"></i><i class="dot s"
									style:left="{(r.field / mx) * 100}%"></i><i class="dot o" style:left="{(r.t32 / mx) * 100}%"></i></span>
							<span class="val">{pct0(r.field)} → <b>{pct0(r.t32)}</b>{#if r.wr != null && r.g >= 10}{' '}<span class={r.g < 60 ? 'lowss' : ''}>· {pct0(r.wr)}</span>{/if}</span>
						</div>
					{/each}
				</div>
			{:else if DET.top32}
				{@const mx = Math.max(...DET.top32.map((x) => x.k), 1)}
				<div class="sub" id="evd-fh">Familias en el Top 32</div>
				<p class="note" id="evd-fn">Este torneo no tiene listas abiertas del campo completo en los datos.</p>
				<div class="rows" id="evd-fam">
					{#each DET.top32 as r (r.a)}
						<Fila n={M.FORM_A(r.a)} label={arqName(r.a)} barras={[[(r.k / mx) * 100]]}>{#snippet valor()}<b>{r.k}</b> de {DET.ts.length}{/snippet}</Fila>
					{/each}
				</div>
			{/if}
		</Tarjeta>
{/if}

<Tarjeta titulo="Todos los equipos" pestana="equipos" id="eq-card">
	<p class="note">Top 32 de cada torneo con su paste. El brillo azul marca las megas.</p>
	<div class="ctrl">
		<select id="f-ev" aria-label="Torneo" bind:value={ev}><option value="">Todos los torneos</option>{#each EVL as e (e)}<option value={e}>{e}</option>{/each}</select><input
			id="f-q" type="search" placeholder="Buscar jugador o Pokémon" aria-label="Buscar" bind:value={q} />
	</div>
	<Tabla id="t-eq" {filas} cols={[
		{ k: 'team_id', t: 'Torneo · puesto' }, { k: 'player', t: 'Jugador' }, { k: 'mons', t: 'Equipo', celda: equipo },
		{ k: 'arquetipo', t: 'Familia', celda: fam }, { k: 'paste', t: 'Paste', celda: paste }
	] satisfies Col<F>[]} />
</Tarjeta>
