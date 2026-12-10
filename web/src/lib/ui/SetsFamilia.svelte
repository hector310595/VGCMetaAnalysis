<script lang="ts">
	import { num } from '#lib/meta/formato.ts';
	/* Sets de la familia: solo lo publicado (sets del Top 32, stat points de pastes recientes y ladder), sin combinar ni estimar. */
	import Sprite from './Sprite.svelte';
	import ItemImg from './ItemImg.svelte';
	import { copiarTexto } from './copiar.ts';
	import { usarMeta } from '#lib/contexto.ts';
	import { fichaMiembro, LS, miembros } from '#lib/meta/fichafam.ts';
	import { NATX, setShowdown } from '#lib/meta/pokemon.ts';
	import { habMega } from '#lib/meta/core.ts';
	let { a, sel = $bindable({}) }: { a: string; sel?: Record<string, string> } = $props();
	const M = usarMeta();
	const fn = M.formName;
	const MB = $derived(miembros(M, a));
	const actual = $derived(MB.mem.find((o) => o.f === sel[a]) ? sel[a] : MB.mem[0]?.f);
	const FM = $derived.by(() => {
		const m = MB.mem.find((o) => o.f === actual);
		return m ? fichaMiembro(M, a, MB.tids, MB.WC, MB.nt, m) : null;
	});
	let copiado = $state(false);
	const copiar = () => FM && copiarTexto(setShowdown(FM.copia.set), () => ((copiado = true), setTimeout(() => (copiado = false), 1500)));

	/* "Distinto a…" va en la columna que deja las dos más parejas */
	let hL = $state(0), hR = $state(0), hD = $state(0);
	let dxIzq = $state(false);
	/* Solo se mueve si deja las columnas 60+ px más parejas, y como mucho 2 veces por Pokémon: al abrir
	   "Repartos exactos" las alturas cambian y el bloque quedaba saltando de una columna a otra. */
	let cambios = 0, quien = '';
	$effect(() => {
		if (!hD) return;
		if (quien !== actual) (quien = actual ?? ''), (cambios = 0);
		const bL = dxIzq ? hL - hD : hL, bR = dxIzq ? hR : hR - hD;
		const dI = Math.abs(bL + hD - bR), dD = Math.abs(bL - bR - hD);
		const ahora = dxIzq ? dI : dD, otra = dxIzq ? dD : dI;
		if (otra < ahora - 60 && cambios < 2) (cambios++, (dxIzq = !dxIzq));
	});
	const sub = (pw: string) => M.WLAB(pw);
</script>

<p class="bldn" id="bld-n">
	{#if !MB.nt}Sin sets publicados.{:else}Sets de <b>{MB.nt}</b> equipos del Top 32 · {M.WLAB(MB.WC)}{#if MB.WC !== M.W2}{' '}<span class="muted">(se amplía porque hay menos de 10 equipos en 2 semanas{MB.WC ? '' : ' y en 4'})</span>{/if}{/if}
</p>
<div class="bld" id="bld">
	{#if MB.nt && MB.mem.length && FM}
		<div class="blstrip" role="tablist">
			{#each MB.mem as o (o.f)}
				<button type="button" role="tab" aria-selected={o.f === actual} aria-label={fn(o.f)} title={fn(o.f)} onclick={() => (sel = { ...sel, [a]: o.f })}
					><Sprite n={o.f} cls={o.f.includes('-Mega') ? 'mega' : ''} /><small>{Math.round((o.te / MB.nt) * 100)}%</small></button>
			{/each}
		</div>
		{@const S = FM.sp}
		{#key a + '|' + FM.f}
		<article class="bk">
			<header class="bk-h">
				<Sprite n={FM.f} cls={(FM.f.includes('-Mega') ? 'mega ' : '') + 'bk-sp'} />
				<div class="bk-t"><h3>{fn(FM.f)}</h3><p class="bk-sub">En {FM.te} de {FM.nt} equipos de la familia</p></div>
				<div class="bk-kit">
					{#snippet opcion(lab: string, e: typeof FM.it, item: boolean, nat: boolean)}
						<div class="kv"><span class="kv-k">{lab}</span><div class="kv-v">
								{#each e as c (c.x)}
									<span class="kv-o" class:alt={c.alt} title="{c.x}: {c.k} de {FM.n}">{#if item}<ItemImg n={c.x} />{/if}{c.x}{#if nat && NATX[c.x]}<small class="nat">+{NATX[c.x][0]} −{NATX[c.x][1]}</small>{/if}{#if c.pc}<small
												class="pc">{c.pc}</small>{/if}</span>
								{/each}
							</div></div>
					{/snippet}
					{@render opcion('Objeto', FM.it, true, false)}
					{#if habMega(FM.f)}
						<div class="kv"><span class="kv-k">Habilidad</span><div class="kv-v"><span class="kv-o">{habMega(FM.f)}</span>{#if FM.ab}<small class="kv-pre"
										title="Habilidad en la lista, antes de megaevolucionar">antes de megaevolucionar: {FM.ab.map((c) => c.x + (c.pc ? ' ' + c.pc : '')).join(', ')}</small>{/if}</div></div>
					{:else if FM.ab}{@render opcion('Habilidad', FM.ab, false, false)}{/if}
					{@render opcion('Naturaleza', FM.na, false, true)}
				</div>
				<button type="button" class="bk-cp" title={FM.copia.title} onclick={copiar}>{copiado ? 'Copiado ✓' : 'Copiar set'}</button>
			</header>
			{#snippet distinto()}
				<div class="bk-c bk-dx" bind:offsetHeight={hD}>
					<h4 class="bk-k">Distinto a {fn(FM.f)} en otras familias</h4>
					<div class="bk-df">
						{#each FM.dx as d (d.v)}
							<div class="df" title="{d.v}: {Math.round(d.pa * 100)}% aquí ({FM.n} sets) frente a {Math.round(d.pb * 100)}% en otras familias ({FM.nr} sets)">
								<span class="df-n">{d.v}</span>
								<div class="df-t"><i class="ln" style:left="{Math.min(d.pa, d.pb) * 100}%" style:width="{Math.abs(d.pa - d.pb) * 100}%"></i><i class="a" style:left="{d.pb * 100}%"></i><i
										class="b {d.pa > d.pb ? 'up' : 'dn'}" style:left="{d.pa * 100}%"></i></div>
								<span class="df-v"><b class={d.pa > d.pb ? 'pos' : 'neg'}>{Math.round(d.pa * 100)}%</b>{' '}<small>vs {Math.round(d.pb * 100)}%</small></span>
							</div>
						{/each}
					</div>
				</div>
			{/snippet}
			<div class="bk-b">
				<div class="bk-c" bind:offsetHeight={hL}>
					<h4 class="bk-k">Movimientos</h4>
					<div class="bk-mv">
						{#each FM.fx as m (m.v)}<div class="mv fx" title="{m.v}: {m.k} de {FM.n}">{m.v}{#if m.pc}<small>{m.pc}</small>{/if}</div>{/each}
						{#if FM.free > 0 && FM.flex.length}
							<div class="mv fl" class:wide={FM.free >= 2 && FM.flex.length > 3} style:grid-column={FM.free >= 2 ? '1 / -1' : 'auto'}>
								<span class="mv-l">{FM.free === 1 ? 'Último hueco' : 'Últimos ' + FM.free + ' huecos'}</span>
								{#each FM.flex as m (m.v)}
									<div class="mv-o" title="{m.v}: {m.k} de {FM.n}"><i style:width="calc((100% - 16px) * {m.p.toFixed(3)})"></i><span>{m.v}</span><small>{Math.round(m.p * 100)}%</small></div>
								{/each}
							</div>
						{/if}
					</div>
					{#if FM.dx.length && dxIzq}{@render distinto()}{/if}
				</div>
				<div class="bk-c" bind:offsetHeight={hR}>
					<h4 class="bk-k">Stat points</h4>
					{#if S.pool.length}
						<div class="spx" class:few={S.pool.length && S.pool.length < 5}>
							{#each LS as lab, i (lab)}
								<div class="spx-r"
									title="{lab}: {S.A ? 'promedio ' + (S.own ? 'de esta familia ' : 'de spreads recientes ') + num(S.A[i], 1) : 'sin spreads de torneo'}{S.B ? ' · otras familias ' + num(S.B[i], 1) : ''}">
									<span class="spx-l">{lab}</span>
									<div class="spx-t">{#if S.A}<i class="bar" style:width="{(S.A[i] / 32) * 100}%"></i>{/if}{#if S.B}<i class="tk" style:left="{(S.B[i] / 32) * 100}%"></i>{/if}</div>
									<b class="spx-v">{S.A ? String(Math.round(S.A[i])) : '–'}</b>
								</div>
							{/each}
						</div>
						<div class="spx-lg">
							{#if S.A}<span class="k-bar">{(S.own ? 'Esta familia' : 'Otros equipos con ' + fn(FM.f)) + ' · ' + sub(S.pw) + ' · ' + S.pool.length + (S.pool.length === 1 ? ' spread' : ' spreads')}</span>{/if}
							{#if S.B}<span class="k-tk">Otras familias · {S.oth.length} {S.oth.length === 1 ? 'spread' : 'spreads'}</span>{/if}
						</div>
						{#if !S.own && S.pool.length}<p class="bk-note">Esta familia no tiene spreads de este Pokémon en esas fechas: se muestran los de otros equipos.</p>{/if}
						{#if S.vel}
							<p class="bk-spe">Velocidad típica <b>{S.vel.med}</b>{#if S.vel.lo !== S.vel.hi}{' '}<small>(de {S.vel.lo} a {S.vel.hi})</small>{/if}{' · más rápido que el ' + S.vel.pct + '% de los spreads del formato'}</p>
						{/if}
					{:else if S.LF && S.LF.rows.length}
						<p class="bk-note">Sin stat points de torneo: los repartos de la ladder están en "Repartos exactos".</p>
					{:else}
						<p class="bk-note">Sin stat points publicados ni datos de ladder.</p>
					{/if}
					{#if FM.dx.length && !dxIzq}{@render distinto()}{/if}
				</div>
			</div>
			{#if S.top.length || (S.LF && S.LF.rows.length)}
				{@const LF = S.LF && S.LF.rows.length ? S.LF : null}
				<details class="bk-ex">
					<summary>Repartos exactos</summary>
					<div class="bk-exw">
						<table class="spt">
							<colgroup><col class="cf" /><col class="c0" />{#each Array(7) as _, k (k)}<col />{/each}</colgroup>
							<thead><tr><th>Fuente</th><th></th><th>HP</th><th>Atk</th><th>Def</th><th>SpA</th><th>SpD</th><th>Spe</th><th class="vl">Vel.</th></tr></thead>
							<tbody>
								{#snippet celda(v: string | number)}<td class={+v ? '' : 'z'}>{+v ? v : '·'}</td>{/snippet}
								{#each S.top as r (r.nat + r.vals.join('/'))}
									<tr title={r.title}><td><span class="fuente" title={(S.own ? 'Esta familia' : 'Otros equipos con ' + fn(FM.f)) + ' · ' + sub(S.pw)}>Torneo</span></td><th><b>{r.nat}</b><small>{r.sub}</small></th>{#each r.vals as v, k (k)}{@render celda(v)}{/each}<td class="vl">{r.spe}</td></tr>
								{/each}
								{#if LF}
									{#each LF.rows as o, k (k)}<tr title={LF.title}><td><span class="fuente lad">Ladder</span></td><th><b>{o.nat || '—'}</b><small>{o.p} de la ladder{o.nat ? ' · naturaleza probable' : ''}</small></th>{#each o.v as v, q (q)}{@render celda(v)}{/each}<td class="vl">{o.stats === '—' ? '–' : o.stats.split(' / ')[5]}</td></tr>{/each}
								{/if}
							</tbody>
						</table>
						{#if LF}<p class="bk-note" title={LF.title}>Ladder in-game: naturalezas más usadas {LF.nats}; la de cada fila es la más usada que calza con ese reparto.{LF.tag ? ' ' + LF.tag + ': ' + LF.note : ''}</p>{/if}
					</div>
				</details>
			{/if}
		</article>
		{/key}
	{/if}
</div>
