<script lang="ts">
	/* Anatomía de una familia: núcleo fijo, huecos con sus opciones y casos excepcionales. */
	import Sprite from './Sprite.svelte';
	import Equipo from './Equipo.svelte';
	import Spark from './Spark.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { disp, megaLabel, pct, pct0 } from '#lib/meta/formato.ts';
	import { adjOf, CLIMA, comboName, huecos, pTxt, relName, spp, type Anat, type Notable } from '#lib/meta/fichafam.ts';
	let { o }: { o: Anat } = $props();
	const M = usarMeta();
	const A = $derived(o.all);
	const H = $derived(huecos(M, o));
	const nombreFijo = (f: string) => (f.includes('-Mega') ? megaLabel(f) : disp(f));

	const lineasNotable = (x: Notable) => {
		const L: string[] = [];
		L.push('<b>' + comboName(x.fs) + '</b>: ' + (x.n_glob <= 1 ? 'único equipo así' : x.n_glob + ' equipos así' + (x.oth && x.oth.length ? ' (también ' + x.oth.join(', ') + ')' : '')));
		if (x.anade.length || x.falta.length)
			L.push((x.anade.length ? 'Añade <b>' + x.anade.map(relName).join(', ') + '</b>' : '') + (x.anade.length && x.falta.length ? '; ' : '') +
				(x.falta.length ? (x.anade.length ? 'quita' : 'Quita') + ' <b>' + x.falta.map(relName).join(', ') + '</b>' : ''));
		const cm = x.clima_mega || [], cb = x.clima_base || [], cl = new Set([...cm, ...cb].map((z) => z[1]));
		if (cm.length >= 2 && new Set(cm.map((z) => z[1])).size >= 2)
			L.push('<b>' + [...new Set(cm.map((z) => CLIMA[z[1]]))].join(' o ') + ', nunca ambos</b>: las dos megas ponen clima y solo una megaevoluciona por partida.');
		else if (cl.size >= 2) L.push('<b>' + [...cl].join(' y ') + '</b> en la misma partida: ' + cb.map((z) => disp(z[0])).join(', ') + ' pone clima sin megaevolucionar.');
		if (x.dep && x.dep.length) L.push('Dependen del clima: ' + x.dep.map((d) => '<b>' + disp(d.p) + '</b>: ' + d.mv.join(', ')).join(' · '));
		return L;
	};
</script>

<div class="anat-sum" id="anat-sum">
	<span><b>{A.k}</b> equipos</span><span><b>{A.g}</b> partidas</span><span>win rate <b>{pct(A.w / A.g)}</b></span><span>vs esperado <b class={adjOf(A) >= 0 ? 'pos' : 'neg'}>{spp(adjOf(A))}</b></span><span><b>{A.t8}</b> Top 8</span>
</div>
<div id="anat">
	<div class="anat-core">
		<span class="lbl">Núcleo fijo · siempre van</span>
		<div class="corechips">
			{#each o.fixed as x (x.f)}
				<span class="cchip"><Sprite n={x.f} cls={x.f.includes('-Mega') ? 'mega' : ''} /><span>{nombreFijo(x.f)}</span><small
						>{pct0(x.p) + (x.rol && x.rol.length ? ' · ' + x.rol.join(', ') : '') + (x.alt && x.alt.length ? ' · a veces ' + x.alt.map((a) => (a.includes('-Mega') ? megaLabel(a) : disp(a) + ' sin mega')).join(', ') : '')}</small></span>
			{/each}
		</div>
	</div>
	{#if !o.slots.length}
		<p class="note">Lista casi cerrada: los seis van en el 85%+ de los equipos.</p>
	{:else}
		{#each H as h, i (i)}
			<section class="slot">
				<header><h3>{h.titulo}</h3><span class="muted" style="font-size:.88rem">{h.cv}</span></header>
				<p class="verdict" hidden={!h.veredicto} title={h.vtitle || undefined}>{@html h.veredicto}</p>
				<div class="opts">
					{#each h.ops as x, j (j)}
						{@const few = x.k < 8}
						<article class="opt" class:best={x.best} class:combo={x.combo}>
							<div class="hd">
								{#if x.combo}<span class="cmb">{#each x.fs || [] as f (f)}<Sprite n={f} cls="mega" />{/each}</span>{:else}<Sprite n={x.f} cls={x.mega ? 'mega' : ''} />{/if}
								<div class="t">
									<b title={x.name}>{x.name}</b><small>{x.k} equipos · {pct0(x.k / A.k)}</small>
									{#if x.rol && x.rol.length}<div class="roles">{#each x.rol as z (z)}<span>{z}</span>{/each}</div>{/if}
								</div>
							</div>
							<div class="trk" title="Uso dentro de la familia"><i style:width="{Math.round((x.k / A.k) * 100)}%"></i></div>
							{#if x.tend}
								<div class="tr" title={x.tend.title}><Spark vals={x.tend.vals} /><span class={x.tend.lab.startsWith('▲') ? 'pos' : x.tend.lab.startsWith('▼') ? 'neg' : undefined}>{x.tend.lab}</span></div>
							{/if}
							<span class="pill {few ? 'few' : x.sg ? (x.d > 0 ? 'up' : 'down') : 'flat'}"
								title="Frente al resto de la familia: {spp(x.d)} · probabilidad de que sea azar {pTxt(x.p).replace('p=', '').replace('p<', '<')}"
								>{few ? 'Pocos datos' : x.sg ? (x.d > 0 ? 'Rinde mejor' : 'Rinde peor') : 'Sin diferencia clara'}</span>
							<div class="kv"><span>win rate <b>{pct(x.w / x.g)}</b></span><span>vs resto <b class={x.sg ? (x.d >= 0 ? 'pos' : 'neg') : undefined}>{spp(x.d)}</b></span><span>Top 8 <b>{x.t8}</b></span></div>
							{#if (x.con && x.con.length) || (x.sus && x.sus.length)}
								<div class="rel">
									{#if x.con && x.con.length}<div title="% de los equipos con {x.name} que también la llevan"><span class="muted">Suele ir con</span>{' '}{#each x.con as z, k (k)}{k ? ' · ' : ''}<b>{relName(z.s)}</b>{' ' + pct0(z.p)}{/each}</div>{/if}
									{#if x.sus && x.sus.length}<div title="Coinciden muchas menos veces de lo que tocaría por azar: suelen cumplir el mismo papel o no encajan juntas"><span class="muted">Casi nunca con</span>{' '}{#each x.sus as z, k (k)}{k ? ' · ' : ''}<b>{relName(z.s)}</b>{/each}</div>{/if}
								</div>
							{/if}
							{#if (x.gana && x.gana.length) || (x.pierde && x.pierde.length)}
								<ul>
									{#each [...(x.gana || []).map((m) => [m, true] as const), ...(x.pierde || []).map((m) => [m, false] as const)] as [m, up], k (k)}
										<li title="{m.g} partidas con {x.name} ({pct0(m.wr)} ganadas) frente a {m.gr} partidas sin ella ({pct0(m.wrr)}), {pTxt(m.p)}">
											<i class={up ? 'pos' : 'neg'}>{up ? '↑' : '↓'}</i><span class="a"><span class="vs">{(up ? 'Mejor' : 'Peor') + ' contra ' + arqName(m.vs)}</span><span class="d"><b class={up ? 'pos' : 'neg'}>{pct0(m.wr)}</b>{' con · ' + pct0(m.wrr) + ' sin · ' + m.g + ' partidas'}</span></span>
										</li>
									{/each}
								</ul>
							{/if}
							{#if x.ej && x.ej.u}<a href={x.ej.u} target="_blank" rel="noopener">Mejor equipo: {x.ej.t} ({x.ej.pl}) ↗</a>{/if}
						</article>
					{/each}
				</div>
				{#if h.sl.otros && h.sl.otros.k >= 3}
					<p class="otros-line">{(h.sl.tipo === 'mega' ? 'Otras combinaciones (menos de 3 equipos cada una): ' : 'Otras opciones o el hueco vacío: ') + h.sl.otros.k + ' equipos.'}</p>
				{/if}
			</section>
			{#if h.sl.tipo === 'mega' && o.notables && o.notables.length}
				<section class="slot notables">
					<header><h3>Casos excepcionales</h3><span class="muted" style="font-size:.88rem">megas casi sin uso que llegaron al Top 8 · anécdota, no tendencia</span></header>
					<div class="nots">
						{#each o.notables as x, k (k)}
							<article class="notc" class:win={x.place === 1}>
								<div class="nhd"><b>{x.t}</b><span>{x.pl + (x.att ? ' · ' + x.att.toLocaleString('es') + ' jug.' : '')}</span></div>
								<Equipo mons={x.m} />
								<ul>{#each lineasNotable(x) as l, q (q)}<li>{@html l}</li>{/each}</ul>
								{#if x.u}<a href={x.u} target="_blank" rel="noopener">{x.u.includes('pokedata') ? 'Ver lista ↗' : 'Ver paste ↗'}</a>{/if}
							</article>
						{/each}
					</div>
				</section>
			{/if}
		{/each}
	{/if}
</div>
