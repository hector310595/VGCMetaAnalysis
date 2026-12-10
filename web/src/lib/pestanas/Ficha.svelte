<script lang="ts">
	import Ayuda from '#lib/ui/Ayuda.svelte';
	/* Ficha de Pokémon: cabecera, set, roles, opciones, compañeros, sets completos, diferencias del Top 8 y spreads. */
	import { untrack } from 'svelte';
	import { detalle, ponerDetalle } from '#lib/navegacion.svelte.ts';
	import Sprite from '#lib/ui/Sprite.svelte';
	import Fila from '#lib/ui/Fila.svelte';
	import Barra from '#lib/ui/Barra.svelte';
	import ValorT8 from '#lib/ui/ValorT8.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import Tabla from '#lib/ui/Tabla.svelte';
	import SpChips from '#lib/ui/SpChips.svelte';
	import StatChips from '#lib/ui/StatChips.svelte';
	import Velbars from '#lib/ui/Velbars.svelte';
	import { ir, usarMeta } from '#lib/contexto.ts';
	import {
		cabecera, combinaciones, companeros, conteoSets, filasSet, formaPrincipal, ladderDe, nucleoSet, opciones, roles,
		setShowdown, spreadsTop, techsDe, techsTodos, tendenciaOpcion, velocidades, type Opcion
	} from '#lib/meta/pokemon.ts';
	import { t8dir } from '#lib/meta/t8.ts';
	import { habMega } from '#lib/meta/core.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { baseOf, disp, num, pct, pct0, sgn } from '#lib/meta/formato.ts';
	import type { Col } from '#lib/ui/tabla.ts';

	const M = usarMeta();
	const SC = conteoSets(M);
	const TECHS = techsTodos(M);
	const VEL = velocidades(M);
	const SPTOP = spreadsTop(M);
	const ALLSPE = M.SPW.map((r) => +r.spe_f).filter((x) => x > 0).sort((a, b) => a - b);

	/* ---------- estado: Pokémon elegido (va en el enlace #sets/<nombre>) y filtros ---------- */
	let p = $state(SC.lista[0] ?? '');
	let PKF = $state<Record<string, string>>({});
	let PKFAM = $state<Record<string, string>>({});
	let fiables = $state('fm');
	let spKeep = $state('');
	const alEnlace = () => ponerDetalle('sets', p);
	$effect.pre(() => {
		const k = detalle('sets', SC.lista);
		if (k) untrack(() => k !== p && (p = k));
	});

	/* ---------- derivados ---------- */
	const SP = $derived(M.S.filter((r) => r.pokemon === p));
	const fcount = $derived.by(() => {
		const c: Record<string, number> = {};
		SP.forEach((r) => (c[M.formOf(r)] = (c[M.formOf(r)] || 0) + 1));
		return c;
	});
	const forms = $derived(Object.entries(fcount).filter(([, c]) => c >= 3).sort((a, b) => b[1] - a[1]).map((e) => e[0]));
	const pkf = $derived(forms.length >= 2 && forms.includes(PKF[p]) ? PKF[p] : '');
	const FA = $derived(PKFAM[p] || '');
	const sel = $derived.by(() => {
		const s = pkf ? SP.filter((r) => M.formOf(r) === pkf) : SP;
		return FA ? s.filter((r) => M.AQA[r.team_id] === FA) : s;
	});
	const rows = $derived(filasSet(sel));
	const mov = $derived(rows.filter((r) => r.cat === 'Movimiento'));
	const OC: Record<string, number> = { Objeto: 0, Habilidad: 1, Naturaleza: 2 };
	const otros = $derived(rows.filter((r) => r.cat !== 'Movimiento' && (r.veces >= 2 || r.pct >= 0.1)).sort((a, b) => OC[a.cat] - OC[b.cat] || b.veces - a.veces));
	const trend = $derived(tendenciaOpcion(M, sel));
	/* habilidad que toma cada mega; la de las listas es la de antes de megaevolucionar */
	const hmeg = $derived([...new Set(sel.map(M.formOf))].filter((f) => habMega(f)).map((f) => [f, habMega(f)] as const));
	const soloMega = $derived(hmeg.length > 0 && sel.every((r) => habMega(M.formOf(r))));
	const cab = $derived(cabecera(M, p));
	const imgFicha = $derived(M.FORM[p] || M.S.find((x) => x.pokemon === p)?.forma || p);

	/* diferencias Top 8 vs resto */
	const tech = $derived.by(() => {
		const filt = !!(pkf || FA), s8 = sel.filter((r) => +r.place <= 8).length;
		const okF = sel.length >= 15 && s8 >= 5 && sel.length - s8 >= 5;
		const base = filt && okF ? techsDe({ [p]: sel }) : TECHS.filter((r) => r.pokemon === p);
		const ts = base.filter((r) => !fiables || r.senal !== 'Débil');
		const nota = !filt ? '' : okF
			? 'Solo ' + [pkf ? M.megaLabel(pkf) : '', FA ? arqName(FA) : ''].filter(Boolean).join(' · ') + ' · ' + sel.length + ' sets, ' + s8 + ' en Top 8'
			: 'Pocos sets con este filtro (' + s8 + ' en Top 8): se muestran todas las formas';
		const vacio = (filt && okF ? sel.length : SC.n[p]) < 15 ? 'Muestra pequeña: necesita 15+ equipos y 5+ en Top 8.' : 'Ninguna diferencia fiable entre su Top 8 y el resto.';
		return { ts, nota, vacio };
	});
	const comb = $derived(combinaciones(M, sel));
	type Comb = (typeof comb)[number];
	const comp = $derived(companeros(M, sel, baseOf(p)));

	/* campo completo: forma elegida o la más común */
	const ffF = $derived(pkf || formaPrincipal(M, SP));
	const ROL = $derived(roles(M, ffF));
	const OPC = $derived(opciones(M, ffF));

	/* spreads */
	const spForms = $derived(VEL.filter((r) => baseOf(r.forma) === baseOf(p)).sort((a, b) => b.n - a.n));
	/* como en la página vieja: la forma elegida (filtro o selector) se queda aunque se vuelva a "Todas las formas" */
	$effect.pre(() => {
		if (pkf) spKeep = pkf;
	});
	/* formas con spreads de torneo, más las que solo tienen repartos de la ladder */
	const spOpts = $derived.by(() => {
		const a = spForms.map((r) => ({ f: r.forma, n: r.n }));
		for (const f of forms.length ? forms : [p]) if (!a.some((x) => x.f === f) && ladderDe(M, f)) a.push({ f, n: 0 });
		return a;
	});
	const spF = $derived.by(() => {
		const k = spKeep;
		return spOpts.some((r) => r.f === k) ? k : spOpts[0]?.f ?? '';
	});
	const spRow = $derived(spForms.find((r) => r.forma === spF));
	const spLad = $derived(ladderDe(M, spF || p));
	const spVacia = $derived(!spOpts.length && !spLad);
	const SPK = ['hp', 'atk', 'def_', 'spa', 'spd', 'spe'] as const;
	const SPL = { hp: 'HP', atk: 'Atk', def_: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' };
	const spTop = $derived(SPTOP.filter((r) => r.forma === spF));
	/* una sola tabla: primero los spreads de torneo, después los repartos de la ladder */
	type SpT = Omit<(typeof spTop)[number], 'best'> & { fuente: 'Torneo' | 'Ladder'; uso: string; usoN: number; best: (typeof spTop)[number]['best'] | null };
	const spFilas = $derived<SpT[]>([
		...spTop.slice(0, 12).map((r) => ({ ...r, fuente: 'Torneo' as const, uso: r.veces + (r.veces === 1 ? ' set' : ' sets'), usoN: r.veces })),
		...(spLad?.rows ?? []).map((o) => ({
			forma: spF, nature: o.nat ? o.nat + ' (probable)' : '—', sp: o.v.join('/'), stats: o.stats, veces: 0, items: '', mejor: spLad!.tag, paste: '', best: null,
			fuente: 'Ladder' as const, uso: o.p + ' de la ladder', usoN: 0
		}))
	]);

	let copiado = $state<SpT | null>(null);
	const copiar = (r: SpT) => {
		if (!r.best) return;
		const t = setShowdown(r.best);
		const ok = () => {
			copiado = r;
			setTimeout(() => (copiado = null), 1500);
		};
		const fb = () => {
			const ta = document.createElement('textarea');
			ta.value = t;
			ta.style.position = 'fixed';
			ta.style.opacity = '0';
			document.body.appendChild(ta);
			ta.select();
			try {
				document.execCommand('copy');
				ok();
			} catch {
				/* nada */
			}
			ta.remove();
		};
		if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(ok, fb);
		else fb();
	};
	const corto = (u: string) => {
		const t = u.replace(/^https:\/\/(www\.)?/, '');
		return t.length > 24 ? t.split('/')[0] + ' ↗' : t;
	};
	const signoCls = (v: number, hi: number, lo: number) => (v >= hi ? 'pos' : v <= lo ? 'neg' : '');
</script>

{#snippet nucleo(rs: Opcion[])}{@const c = nucleoSet(rs)}<b title="En el 80%+ de sus sets">Fijos:</b> {c.fijos}. <b>Flexibles:</b> {c.flex}.{/snippet}

{#snippet opcion(r: Opcion)}
	{@const tr = trend(r)}
	<Barra label={r.opcion} item={r.cat === 'Objeto'} title="{r.opcion}: {r.veces} veces"
		barras={[[r.pct * 100], [r.pct_top8 == null ? null : r.pct_top8 * 100, 'm8 ' + t8dir(r.pct, r.pct_top8)]]}>
		{#snippet valor()}<ValorT8 a={r.pct} b={r.pct_top8} f={pct0} />{#if tr}{' '}<span class="trend {tr.dir}" title={tr.title}>{pct0(tr.a)} → {pct0(tr.b)}</span>{/if}{/snippet}
	</Barra>
{/snippet}

{#snippet cabeza()}
	<img id="set-img" alt="" src={M.sprite(imgFicha) || undefined} />
	<div class="t">
		<h2>Ficha de Pokémon</h2>
		<div class="ctrl">
			<select id="f-set" aria-label="Pokémon" bind:value={p} onchange={alEnlace}>
				{#each SC.lista as v (v)}<option value={v}>{disp(v)} ({SC.n[v]})</option>{/each}
			</select><span class="muted" id="set-n">{SC.n[p]} equipos · {SC.n8[p] || 0} en Top 8</span>
		</div>
	</div>
{/snippet}

<Tarjeta titulo="Ficha de Pokémon" pestana="sets" {cabeza}>
	<div class="pkstats" id="pk-stats">
		{#if cab.u}
			<div class="kp"><span>Uso en el Top 32</span><b class="">{pct0(cab.u.pct)}</b><small>{cab.u.equipos} equipos</small></div>
			<div class="kp"><span>En el Top 8</span><b class={cab.u.dir === 'up' ? 'pos' : cab.u.dir === 'down' ? 'neg' : ''}>{pct0(cab.u.pct_top8)}</b><small
					>{cab.u.dir === 'up' ? '▲ más que su uso' : cab.u.dir === 'down' ? '▼ menos que su uso' : '≈ igual que su uso'}</small></div>
		{/if}
		{#if cab.w}
			<div class="kp"><span>Win rate (todas las rondas)</span><b class={signoCls(cab.w.winrate, 0.52, 0.48)}>{pct(cab.w.winrate)}</b><small
					>{num(cab.w.partidas)} partidas</small></div>
		{/if}
		<div class="kp"><span>Títulos</span><b class="">{cab.titulos}</b><small>{cab.titulos === 1 ? 'torneo ganado' : 'torneos ganados'}</small></div>
		{#if cab.formas.length > 1}
			<div class="kp forms"><span>Formas</span><div>
					{#each cab.formas as o (o.f)}<span><Sprite n={o.f} cls={o.f.includes('-Mega') ? 'mega' : ''} />{M.megaLabel(o.f)} {pct0(o.p)}</span>{/each}
				</div></div>
		{/if}
	</div>
	<div class="pkfam" id="pk-fam">
		{#if cab.familias.length}
			<span class="lbl">Filtrar por familia</span>
			{#each cab.familias as o (o.a)}
				<button type="button" class="fchip" class:on={FA === o.a} title={FA === o.a ? 'Quitar el filtro' : 'Ver solo los sets de ' + arqName(o.a)}
					onclick={() => (PKFAM[p] = FA === o.a ? '' : o.a)}><Sprite n={M.FORM_A(o.a)} />{arqName(o.a)} <b>{pct0(o.p)}</b></button>
			{/each}
			{#if FA}<p class="famnote">Solo <b>{arqName(FA)}</b> · <button type="button" onclick={() => ir.familia(FA)}>ficha de la familia →</button></p>{/if}
		{/if}
	</div>
	<div class="pkfam" id="pk-forms">
		{#if forms.length > 1}
			<span class="lbl">Ver sets de</span>
			{#each ['', ...forms] as f (f)}
				<button type="button" class="fchip" class:on={pkf === f} onclick={() => (PKF[p] = f)}
					>{#if f}<Sprite n={f} cls={f.includes('-Mega') ? 'mega' : ''} />{M.megaLabel(f)} <b>{fcount[f]}</b>{:else}Todas las formas {/if}</button>
			{/each}
		{/if}
	</div>
	<p class="note" id="set-core">
		{#if forms.length > 1 && !pkf}
			{#each forms as f (f)}<span class="fline"><b>{M.megaLabel(f)}</b> ({fcount[f]} sets) · {@render nucleo(filasSet(SP.filter((r) => M.formOf(r) === f)))}</span>{/each}
		{:else}
			{#if pkf}<b>{M.megaLabel(pkf)}</b>{' · '}{/if}{@render nucleo(rows)}
		{/if}
	</p>
</Tarjeta>

<Tarjeta titulo="¿Qué set lleva?" pestana="sets">
	<div class="legend"><span><i></i>Top 32</span><span><i class="lm up"></i>Top 8 (más)</span><span><i class="lm down"></i>Top 8 (menos)</span><span
			title="Cambio de 12+ puntos entre la primera y la segunda mitad de la regulación">antes → ahora: cambio claro</span></div>
	<div class="setgrid">
		<div><div class="sub">Movimientos</div><div class="rows" id="r-set-mov">
				{#each mov.filter((r) => r.veces >= 2 || mov.length < 12).slice(0, 16) as r (r.opcion)}{@render opcion(r)}{/each}
			</div></div>
		<div><div class="rows" id="r-set-otros">
				{#each otros as r, i (r.cat + r.opcion)}
					{#if i === 0 || otros[i - 1].cat !== r.cat}
						{#if r.cat === 'Habilidad' && hmeg.length}
							<div class="sub">Habilidad</div>
							{#each hmeg as [f, h] (f)}<div class="hmega"><b>{h}</b><small>{M.megaLabel(f)} al megaevolucionar</small></div>{/each}
							<div class="sub sub2">{soloMega ? 'Antes de megaevolucionar' : 'Antes de megaevolucionar o sin mega'}</div>
						{:else}<div class="sub">{r.cat}</div>{/if}
					{/if}
					{@render opcion(r)}
				{/each}
			</div></div>
	</div>
</Tarjeta>

<div class="duo">
{#if ROL}
	<Tarjeta titulo="¿Qué roles cumple?" pestana="sets" id="role-card">
		<p class="note" id="role-n" title={ROL.title}>{M.megaLabel(ffF)} · {M.torneosCampo} torneos · {num(ROL.n)} equipos · media {pct(ROL.avg)}</p>
		<div class="roles" id="r-roles">
			{#each ROL.grupos as g (g.lab)}
				<div class="role">
					<h4>{g.lab}</h4>
					<div class="bar"><i style:width="{(100 * g.uso).toFixed(0)}%"></i></div>
					<div class="rs"><span title="de sus equipos"><b>{pct0(g.uso)}</b> uso</span><span class={!g.clara ? 'lowss' : g.wr > ROL.avg ? 'pos' : 'neg'}
							title="{num(g.G)} partidas · {g.clara ? 'diferencia clara frente al resto de la forma' : 'la diferencia con el resto de la forma puede ser azar'}"
							>gana <b>{pct(g.wr)}</b></span></div>
					<small>Compañeros</small>
					<div class="pt">{#each g.part as [x, pc] (x)}<span title="{disp(x)} en el {pc}% de estos equipos"><Sprite n={x} />{pc}%</span>{/each}</div>
					{#if g.fam.length}
						<small>Familias</small>
						<div class="pt">{#each g.fam as [a, pc] (a)}<span title="{arqName(a)}: {pc}% de estos equipos"><Sprite n={M.FORM_A(a)} />{pc}%</span>{/each}</div>
					{/if}
				</div>
			{/each}
		</div>
	</Tarjeta>
{/if}

{#if OPC}
	<Tarjeta titulo="¿Qué opción rinde mejor?" pestana="sets" id="ff-card">
		<p class="note" id="ff-n">{M.megaLabel(ffF)} · {M.torneosCampo} torneos · {num(OPC.G)} partidas · media {pct(OPC.avg)}</p>
		<div id="r-ff">
			{#each OPC.cats as c (c.cat)}
				<div class="sub ffcat">{c.cat}</div>
				{#each c.filas as r (r.v)}
					<div class="ffrow" class:lowss={!r.lv}
						title="{r.v} (la lleva el {pct0(r.uso)}): {r.w}-{r.l} con la opción ({pct(r.wr)}) frente a {r.wo}-{r.lo} sin ella ({pct(r.wr2)}){r.lv === 'clara' ? ' · diferencia clara' : r.lv === 'probable' ? ' · diferencia probable' : ' · puede ser azar'}">
						<span class="nm">{r.v}</span>
						<span class="trk dv"><i class={r.d >= 0 ? 'pos' : 'neg'} style:width="{Math.min(50, (Math.abs(r.d) / 0.1) * 50)}%"></i></span>
						<span class="val"><b class={r.d >= 0 ? 'pos' : 'neg'}>{sgn(r.d * 100, 1)}</b> · {pct0(r.wr)} vs {pct0(r.wr2)}{r.lv === 'clara' ? ' ✓' : ''}</span>
					</div>
				{/each}
			{/each}
		</div>
		<details class="how"><summary>¿Cómo leerlo?</summary><p class="note">Win rate con la opción frente a sin ella (campo completo de {M.CAMPO}). Gris: puede ser azar. <Ayuda>Compara el win rate de quienes llevan la opción con el de quienes no, en {M.CAMPO}. También refleja qué tipo de jugador la elige.</Ayuda></p></details>
	</Tarjeta>
{/if}
</div>

<div class="duo">
<Tarjeta titulo="¿Con quién va?" pestana="sets">
	<p class="note" id="comp-n">{comp.n} equipos · marca = Top 8</p>
	<div class="rows two" id="r-comp">
		{#each comp.filas as r (r.x)}
			<Fila n={r.x} barras={[[r.a * 100], [r.t == null ? null : r.t * 100, 'm8 ' + t8dir(r.a, r.t)]]} title="{r.k} equipos juntos, {r.k8} en Top 8">
				{#snippet valor()}<ValorT8 a={r.a} b={r.t} f={pct0} />{/snippet}
			</Fila>
		{/each}
	</div>
</Tarjeta>



<Tarjeta titulo="¿Qué lleva cuando llega lejos?" pestana="sets">
	<p class="note">Top 8 frente al 9.º–32.º.</p>
	<div class="ctrl">
		<select id="f-tech-sig" aria-label="Fiabilidad" bind:value={fiables} onchange={alEnlace}>
			<option value="fm">Diferencias fiables</option><option value="">Incluir las dudosas</option>
		</select>
	</div>
	<div class="rows" id="r-tech">
		{#if tech.nota}<p class="note">{tech.nota}</p>{/if}
		{#each tech.ts as r (r.cat + r.opcion)}
			<Barra label={r.opcion} dv barras={[[Math.min(50, (Math.abs(r.dif) / 0.5) * 50), r.dif > 0 ? 'pos' : 'neg']]}
				title="{r.cat}: {r.opcion} · Top 8 {pct(r.pct_top8)} vs resto {pct(r.pct_resto)}">
				{#snippet valor()}<b>{pct0(r.pct_top8)}</b> vs {pct0(r.pct_resto)} <span class="chip" class:fuerte={r.senal === 'Fuerte'}
						>{r.senal === 'Fuerte' ? 'fiable' : r.senal === 'Moderada' ? 'probable' : 'dudosa'}</span>{/snippet}
			</Barra>
		{:else}
			<p class="note">{tech.vacio}</p>
		{/each}
	</div>
</Tarjeta>
</div>

<Tarjeta titulo="¿Qué sets completos se repiten?" pestana="sets">
	<Tabla id="t-set-comb" filas={comb} lim={12} cols={[
		{ k: 'item', t: 'Objeto' }, { k: 'nature', t: 'Naturaleza' }, { k: 'moves', t: 'Movimientos' },
		{ k: 'veces', t: 'Veces', n: true }, { k: 'top8', t: 'Top 8', n: true }, { k: 'ejemplo', t: 'Mejor resultado' }
	] satisfies Col<Comb>[]} />
</Tarjeta>

{#snippet spSp(r: SpT)}<SpChips sp={r.sp} />{/snippet}
{#snippet spSt(r: SpT)}<StatChips st={r.stats} todas={ALLSPE} />{/snippet}
{#snippet spPaste(r: SpT)}{#if r.paste}<a href={r.paste} target="_blank" rel="noopener" title={r.paste}>{corto(r.paste)}</a>{/if}{/snippet}
{#snippet spFu(r: SpT)}<span class="fuente {r.fuente === 'Ladder' ? 'lad' : ''}" title={r.fuente === 'Ladder' ? spLad?.title : 'Spreads publicados de equipos de torneo'}>{r.fuente}</span>{/snippet}
{#snippet spCp(r: SpT)}{#if r.best}<button type="button" class="cpbtn" title="Copiar el set en formato Showdown (1 stat point = 8 EVs)" onclick={() => copiar(r)}
		>{copiado === r ? 'Copiado ✓' : 'Copiar'}</button>{/if}{/snippet}

<Tarjeta titulo="Stat points y spreads" pestana="sets" clase={spVacia ? 'empty' : ''}>
	<div class="ctrl">
		<select id="f-sp" aria-label="Forma" hidden={spOpts.length < 2} value={spF} onchange={(e) => (spKeep = (e.target as HTMLSelectElement).value)}>
			{#each spOpts as r (r.f)}<option value={r.f}>{M.megaLabel(r.f)} ({r.n ? r.n : 'solo ladder'})</option>{/each}
		</select><span class="muted" id="sp-n"
			>{#if spRow}{spOpts.length < 2 ? M.megaLabel(spF) + ' · ' : ''}{spRow.n} sets · velocidad base {spRow.base}{:else if spLad}{spOpts.length < 2 ? M.megaLabel(spF) + ' · ' : ''}sin spreads de torneo, solo repartos de la ladder{:else}Todavía no hay spreads publicados de este Pokémon en la regulación.{/if}</span>
	</div>
	{#if spRow}
		<div class="grid">
			<div><p class="note">Promedio (de 32)</p><div class="rows" id="r-spavg">
					{#each SPK as k (k)}
						{@const avg = spRow.rs.reduce((a, r) => a + +r[k], 0) / spRow.rs.length}
						{@const p32 = spRow.rs.filter((r) => +r[k] >= 32).length / spRow.rs.length}
						<Barra label={SPL[k]} barras={[[(avg / 32) * 100]]}>{#snippet valor()}<b>{num(avg, 1)}</b> · {pct0(p32)} con 32{/snippet}</Barra>
					{/each}
				</div></div>
			<div><p class="note">Velocidad final</p><Velbars dist={spRow.dist} /></div>
		</div>
	{/if}
	{#if spFilas.length}
		<Tabla id="t-sptop" filas={spFilas} cols={[
			{ k: 'fuente', t: 'Fuente', celda: spFu }, { k: 'nature', t: 'Naturaleza' }, { k: 'sp', t: 'Stat points', celda: spSp },
			{ k: 'stats', t: 'Stats finales', celda: spSt }, { k: 'usoN', t: 'Uso', n: true, f: (r) => r.uso }, { k: 'items', t: 'Objeto' },
			{ k: 'mejor', t: 'Mejor resultado' }, { k: 'paste', t: 'Paste', celda: spPaste }, { k: 'best', t: 'Showdown', celda: spCp }
		] satisfies Col<SpT>[]} />
		{#if spLad}<p class="note" title={spLad.title}>Ladder in-game: naturalezas más usadas {spLad.nats}. No liga naturaleza y reparto: la de la tabla es la más usada que calza con cada reparto, y las stats finales salen con ella.{spLad.note ? ' ' + spLad.note : ''}</p>{/if}
	{/if}
</Tarjeta>
