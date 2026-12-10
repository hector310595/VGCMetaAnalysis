<script lang="ts">
	/* Diálogos de la página: ficha de equipo, ficha de jugador y resultados de un equipo repetido. */
	import { usarMeta, ir } from '#lib/contexto.ts';
	import { dlg } from '#lib/dialogos.svelte.ts';
	import { extraGC, fichaEquipo, jugadores, pkKey, showdownEquipo } from '#lib/meta/dialogos.ts';
	import { mejoresEquipos } from '#lib/meta/fichafam.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { fmtDate, megaLabel } from '#lib/meta/formato.ts';
	import { copiarTexto } from './copiar.ts';
	import Sprite from './Sprite.svelte';
	import ItemImg from './ItemImg.svelte';
	import Equipo from './Equipo.svelte';
	import Fam from './Fam.svelte';

	const M = usarMeta();
	let elTm = $state<HTMLDialogElement>(), elTg = $state<HTMLDialogElement>(), elPl = $state<HTMLDialogElement>();

	const T = $derived(dlg.equipo ? fichaEquipo(M, dlg.equipo.tid, dlg.equipo.gc ? extraGC(M, dlg.equipo.gc) ?? undefined : undefined) : null);
	const P = $derived(dlg.jugador != null ? jugadores(M)[dlg.jugador] : null);
	let TOPG: ReturnType<typeof mejoresEquipos> | null = null;
	const G = $derived.by(() => {
		if (dlg.grupo == null) return null;
		TOPG ||= mejoresEquipos(M);
		return TOPG[dlg.grupo] || null;
	});

	// abre o cierra cada <dialog> según el estado
	const sync = (el: HTMLDialogElement | undefined, on: boolean) => {
		if (!el) return;
		if (on && !el.open) el.showModal ? el.showModal() : el.setAttribute('open', '');
		else if (!on && el.open) el.close();
	};
	$effect(() => sync(elTg, !!G));
	$effect(() => sync(elTm, !!T));
	$effect(() => sync(elPl, !!P));

	const fuera = (e: MouseEvent, el?: HTMLDialogElement) => {
		const t = e.target as HTMLElement;
		if (t === el || t.closest('[data-close]')) el?.close();
	};
	const irPk = (k: string) => {
		dlg.equipo = null;
		ir.pokemon(k);
	};
	let copiado = $state(false);
	const copiar = () => T && copiarTexto(showdownEquipo(T.filas), () => ((copiado = true), setTimeout(() => (copiado = false), 1500)));

	const famJ = (rs: { team_id: string }[]) => {
		const f: Record<string, number> = {};
		rs.forEach((r) => {
			const a = M.AQA[r.team_id];
			if (a && !a.startsWith('Otros')) f[a] = (f[a] || 0) + 1;
		});
		return Object.entries(f).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([a]) => arqName(a));
	};
	const piedra = (it: string) => /ite( [XYZ])?$/.test(it);

	// grupos de resultados con los mismos cambios respecto del primero
	const grupos = $derived.by(() => {
		if (!G) return [];
		const key = (x: (typeof G.dd)[number]) =>
			x === null ? '?' : x.map((o) => o.pk + ':' + o.add.join(',') + '/' + o.rem.join(',') + '/' + (o.it || '') + '/' + (o.na || '') + '/' + (o.fc || '')).sort().join('|');
		const out: { k: string; d: (typeof G.dd)[number]; rs: typeof G.rs }[] = [];
		G.rs.forEach((x, k) => {
			const kk = key(G.dd[k]);
			let gg = out.find((q) => q.k === kk);
			if (!gg) out.push((gg = { k: kk, d: G.dd[k], rs: [] }));
			gg.rs.push(x);
		});
		return out;
	});
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog class="dlg" id="tm-dlg" aria-labelledby="tm-t" bind:this={elTm} onclick={(e) => fuera(e, elTm)} onclose={() => (dlg.equipo = null)}>
	{#if T}
		{@const r = T.r}
		<div class="dlgh"><h3 id="tm-t">{r.place}.º {r.event} · {#if T.jugador}<button type="button" class="plink" title="Ver sus {T.jugador.rs.length} resultados"
					onclick={() => { const k = T.jugador!.key; dlg.equipo = null; dlg.jugador = k; }}>{r.player}</button>{:else}{r.player}{/if}</h3><button type="button" class="dlgx" data-close aria-label="Cerrar">×</button></div>
		<p class="note" id="tm-s">{#if T.fam === 'Otros'}Sin familia{:else}<Fam a={T.fam || 'Otros (menos de 5 equipos)'} />{/if}{' · ' + fmtDate(r.date) + ' · ' + (+r.attendance).toLocaleString('es') + ' jugadores' + (r.rating ? ' · rating ' + r.rating : '')}</p>
		<div class="tsets" id="tm-b">
			{#each T.filas as { x, f }, i (i)}
				{@const core = M.CORE[T.fam]}
				{@const k = pkKey(M, f)}
				<div class="tset">
					<div class="th"><Sprite n={f} cls={[f.includes('-Mega') ? 'mega' : '', core && (core.has(f) || core.has(f.split('-Mega')[0])) ? 'core' : ''].filter(Boolean).join(' ')} /><div><b>{M.formName(f)}</b>{#if x.ability}<br /><small>{x.ability + (x.nature ? ' · ' + x.nature : '')}</small>{/if}{#if x.sp}<br /><small class="mono" title="Stat points HP/Atk/Def/SpA/SpD/Spe">{x.sp}</small>{/if}</div></div>
					{#if x.item}<div class="it2"><ItemImg n={x.item} />{x.item}</div>{/if}
					{#if [x.move1, x.move2, x.move3, x.move4].some(Boolean)}<ul>{#each [x.move1, x.move2, x.move3, x.move4].filter(Boolean) as m, j (j)}<li>{m}</li>{/each}</ul>{/if}
					{#if k}<button type="button" class="arm" onclick={() => irPk(k)}>Ficha del Pokémon →</button>{/if}
				</div>
			{/each}
		</div>
		<p class="note" id="tm-f">{#if T.sets.length}<button type="button" class="cpbtn" title="Sin stat points: las listas abiertas no los publican" onclick={copiar}>{copiado ? 'Copiado ✓' : 'Copiar equipo (Showdown)'}</button>{' '}{:else}{dlg.equipo?.gc ? 'El jugador solo publicó la pantalla de resultado.' : 'Este equipo no tiene sets publicados en los datos.'}{/if}{#if r.paste}{#if !T.sets.length}{' '}{/if}<a href={r.paste} target="_blank" rel="noopener">{r.paste.includes('pokedata') ? 'Ver la lista en pokedata ↗' : /x\.com/.test(r.paste) ? 'Ver el post ↗' : 'Ver el paste original ↗'}</a>{/if}</p>
	{/if}
</dialog>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog class="dlg wide" id="tg-dlg" aria-labelledby="tg-t" bind:this={elTg} onclick={(e) => fuera(e, elTg)} onclose={() => (dlg.grupo = null)}>
	{#if G}
		<div class="dlgh"><h3 id="tg-t">#{(dlg.grupo ?? 0) + 1} {arqName(G.arquetipo)} · {G.n} resultados</h3><button type="button" class="dlgx" data-close aria-label="Cerrar">×</button></div>
		<div id="tg-b">
			<Equipo mons={G.mons} core={M.CORE[G.arquetipo]} tid={G.rs[0].team_id} />
			<div class="tgrp">
				{#each grupos as gg, gi (gg.k)}
					<div class="tg">
						<div class="tg-h">
							{#if gi === 0 && gg.k === ''}<span class="tg-base">Este equipo</span>
							{:else if gg.d === null}<span class="tg-na">Sin sets publicados</span>
							{:else}
								{#each gg.d as o (o.pk)}
									<span class="tg-pk"><Sprite n={o.fc ? o.fc[0] : o.pk} />{#if o.fc}<span class="ad it"><ItemImg n={o.fc[2]} />{megaLabel(o.fc[0]) + (o.fc[2] && !piedra(o.fc[2]) ? ' · ' + o.fc[2] : '')}</span><span class="rm">{megaLabel(o.fc[1]) + (o.fc[3] && !piedra(o.fc[3]) ? ' · ' + o.fc[3] : '')}</span>{/if}{#each o.add as m (m)}<span class="ad">{m}</span>{/each}{#each o.rem as m (m)}<span class="rm">{m}</span>{/each}{#if o.it}<span class="ad it"><ItemImg n={o.it[0]} />{o.it[0]}</span><span class="rm">{o.it[1]}</span>{/if}{#if o.na}<span class="ad">{o.na[0]}</span><span class="rm">{o.na[1]}</span>{/if}</span>
								{/each}
							{/if}
						</div>
						<div class="tg-r">{#each gg.rs as x (x.team_id)}<button type="button" onclick={() => (dlg.equipo = { tid: x.team_id })}><b>{x.place}.º {x.event}</b> {x.player}</button>{/each}</div>
					</div>
				{/each}
				<p class="tg-lg"><span class="ad">verde</span> lo que lleva ese equipo · <span class="rm">tachado</span> lo que cambia del primero</p>
			</div>
		</div>
	{/if}
</dialog>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog class="dlg" id="pl-dlg" aria-labelledby="pl-t" bind:this={elPl} onclick={(e) => fuera(e, elPl)} onclose={() => (dlg.jugador = null)}>
	{#if P}
		{@const t8 = P.rs.filter((r) => +r.place <= 8).length}
		{@const ti = P.rs.filter((r) => +r.place === 1).length}
		{@const fj = famJ(P.rs)}
		<div class="dlgh"><h3 id="pl-t">{P.name}</h3><button type="button" class="dlgx" data-close aria-label="Cerrar">×</button></div>
		<p class="note" id="pl-s">{P.rs.length + ' resultados en el Top 32 · ' + t8 + ' en Top 8' + (ti ? ' · ' + ti + (ti === 1 ? ' título' : ' títulos') : '') + (fj.length ? ' · juega sobre todo ' + fj.join(' y ') : '')}</p>
		<div class="plist" id="pl-b">
			{#each P.rs as r (r.team_id)}
				{@const a = M.AQA[r.team_id] || 'Otros (menos de 5 equipos)'}
				<div class="plr"><div class="plh"><b>{r.place}.º {r.event}</b><small>{fmtDate(r.date)} · {(+r.attendance).toLocaleString('es')} jugadores</small><small><Fam {a} /></small></div><Equipo mons={r.mons} core={M.CORE[a]} tid={r.team_id} /></div>
			{/each}
		</div>
	{/if}
</dialog>
