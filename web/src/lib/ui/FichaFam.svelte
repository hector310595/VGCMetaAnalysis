<script lang="ts">
	/* Cabecera de la ficha de familia: datos, control de velocidad, núcleo, cruces, mejores equipos y noticias. */
	import Sprite from './Sprite.svelte';
	import Equipo from './Equipo.svelte';
	import Fam from './Fam.svelte';
	import { ir, usarMeta } from '#lib/contexto.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { num, pct, pct0, ptsWR } from '#lib/meta/formato.ts';
	import type { conversionFam, MxS } from '#lib/meta/matchups.ts';
	import type { controlVel, Grupo } from '#lib/meta/fichafam.ts';
	let { a, MXS, CONV, CTRL, TOPG }: { a: string; MXS: MxS[]; CONV: ReturnType<typeof conversionFam>; CTRL: ReturnType<typeof controlVel>; TOPG: Grupo[] } = $props();
	const M = usarMeta();
	const r = $derived(M.rank.find((x) => x.arquetipo === a));
	const me = $derived(MXS.find((o) => o.a === a));
	const cv = $derived(CONV[a]);
	const c = $derived(CTRL.find((o) => o.arquetipo === a));
	const ctrl = $derived(
		c
			? ([['Tailwind', c.p_tw], ['Trick Room', c.p_tr], ['Icy Wind / Electroweb', c.p_icy], ['Scarf', c.p_scarf], ['Habilidad', c.p_abil], ['Nada', c.p_nada]] as [string, number][])
					.filter((x) => x[1] >= 0.05).sort((x, y) => y[1] - x[1])
			: []
	);
	const core = $derived([...(M.CORE[a] || [])].filter((x) => !(M.CORE[a] || new Set()).has(x + '-Mega')));
	const nucleo = $derived.by(() => {
		const an = M.anatomia.find((o) => o.a === a);
		if (an) return an.fixed.map((x) => x.f);
		if (core.length) return core;
		/* sin anatomía (p. ej. Limitless): los Pokémon que van en el 85%+ de los equipos de la familia */
		const eqs = M.E0.filter((e) => M.AQA[e.team_id] === a);
		const n: Record<string, number> = {};
		eqs.forEach((e) => new Set(e.mons.split(' / ')).forEach((x) => (n[x] = (n[x] || 0) + 1)));
		return Object.keys(n).filter((x) => n[x] >= 0.85 * eqs.length).sort((x, y) => n[y] - n[x]);
	});
	const mr = $derived(
		M.mx.m.filter((x) => x[0] === a && x[1] !== a && x[1] !== 'Otros' && x[2] >= 15).map(([, b, n, w, e]) => ({ b, n, w, adj: (w - e) / n })).sort((x, y) => y.adj - x.adj)
	);
	const gana = $derived(mr.filter((o) => o.adj > 0).slice(0, 4));
	const cuesta = $derived(mr.filter((o) => o.adj < 0).reverse().slice(0, 4));
	const tops = $derived(TOPG.filter((x) => x.arquetipo === a).slice(0, 3));
	const nw = $derived(
		M.noticias.map((e, i) => ({ e, i }))
			.filter(({ e }) => (e.s || []).some((x) => (x.t === 'arq' && x.n === a) || (x.t === 'famhas' && x.a === a)) || (e.t + ' ' + (e.dato || '')).includes(arqName(a)))
	);
	const low = (n: number) => (n < 300 ? ' lowss' : '');
</script>

{#snippet linea(o: (typeof mr)[number])}
	<div class="mxl" class:lowss={o.n < 40} title="{o.n} partidas"><Sprite n={M.FORM_A(o.b)} /><span>{arqName(o.b)}</span><span class="v {o.adj > 0 ? 'pos' : 'neg'}"
			>{ptsWR(o.adj, 0)}<small>{o.w}-{o.n - o.w}</small></span></div>
{/snippet}

<div class="famx" id="fam-x">
	<div class="famhd"><Sprite n={M.FORM_A(a)} /><div><h3><Fam {a} /></h3></div></div>
	<div class="famst">
		{#if r}
			<div><span>Equipos en el Top 32</span><b class="">{r.equipos}</b></div>
			<div><span>En Top 8</span><b>{r.top8}</b></div><div><span>Títulos</span><b>{r.titulos}</b></div>
		{/if}
		{#if me}
			<div title="{num(me.n)} partidas sin espejos"><span>Win rate (campo)</span><b class={me.n < 300 ? 'lowss' : ''}>{pct(me.wr)}</b></div>
			<div><span>Win rate sobre lo esperado</span><b class={(me.adj > 0.02 ? 'pos' : me.adj < -0.02 ? 'neg' : '') + low(me.n)}>{ptsWR(me.adj)}</b></div>
		{/if}
		{#if cv}
			<div title="{cv.t32} de {cv.field} equipos en el Top 32 de {M.CAMPO} (media de las familias = 1,0×)"><span>Llega al Top 32 (vs. la media)</span><b
					class={(cv.rel >= 1.25 ? 'pos' : cv.rel <= 0.8 ? 'neg' : '') + (cv.field < 40 ? ' lowss' : '')}>{num(cv.rel, 1) + '×'}</b></div>
		{/if}
	</div>
	{#if c}
		<div class="famctl" title="% de sus equipos del Top 32 con cada forma de controlar la velocidad">
			<small title="Un equipo puede llevar varios, por eso suman más de 100%">Control de velocidad <span class="muted">(un equipo puede llevar varios)</span></small>{#each ctrl as [k, v] (k)}<span class="chip">{k} <b>{pct0(v)}</b></span>{/each}
		</div>
	{/if}
	<div class="famcols">
		<div class="c-core">
			<h4>Núcleo</h4>
			{#if nucleo.length}
				<Equipo mons={nucleo.join(' / ')} core={new Set(nucleo)} />
				<p class="note">Van en el 85% o más de sus equipos. El resto cambia según la variante (abajo).</p>
			{:else}
				<p class="note">Ningún Pokémon va en el 85% o más de sus equipos.</p>
			{/if}
		</div>
		<div class="c-win"><h4>Le gana a</h4>{#each gana as o (o.b)}{@render linea(o)}{:else}<p class="note">Sin cruces claros a favor.</p>{/each}</div>
		<div class="c-lose"><h4>Le cuesta contra</h4>{#each cuesta as o (o.b)}{@render linea(o)}{:else}<p class="note">Sin cruces claros en contra.</p>{/each}</div>
		<div class="c-best">
			<h4>Mejores equipos</h4>
			<div class="famtm">
				{#each tops as x (x.rs[0].team_id)}
					{@const b = x.rs[0]}
					<div class="r"><small>{b.place}.º {b.event} · {b.player}</small><Equipo mons={x.mons} core={M.CORE[a]} tid={b.team_id} /></div>
				{/each}
			</div>
		</div>
		{#if nw.length}
			<div class="c-news">
				<h4>Noticias</h4>
				<div class="famnw">
					{#each nw.slice(0, 5) as { e, i } (i)}<button type="button" onclick={() => ir.noticia(i)}><small>{e.dt}</small><br />{e.t}</button>{/each}
				</div>
			</div>
		{/if}
	</div>
</div>
