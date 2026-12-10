<script lang="ts">
	/* Velocidad: escalera por escenario y duelo entre dos formas. */
	import Sprite from '#lib/ui/Sprite.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import { ir, usarMeta } from '#lib/contexto.ts';
	import { duelo, filasEscalera, spreadsVel, velocidades, type FilaLad, type Modo, type SV } from '#lib/meta/pokemon.ts';
	import { fmtDate, pct0 } from '#lib/meta/formato.ts';

	const M = usarMeta();
	const SVs = spreadsVel(M);
	const VEL = velocidades(M);
	const equipos = new Set(M.SPW.map((r) => r.paste)).size;

	/* ---------- escalera ---------- */
	const MODOS: [Modo, string][] = [['eff', 'Normal'], ['tw', 'Tailwind'], ['tr', 'Trick Room'], ['ab', 'Con habilidad']];
	const HINT: Record<Modo, string> = {
		eff: 'Velocidad final a nivel 50 con su objeto (Choice Scarf ×1.5). La barra va del spread más lento al más rápido; la marca es el más repetido. Toca uno para ver sus spreads.',
		tw: 'Equipos que llevan Tailwind, con la velocidad ×2.',
		tr: 'Equipos que llevan Trick Room: arriba el más lento, que es el que se mueve primero.',
		ab: 'Con su habilidad de velocidad activa (Swift Swim, Chlorophyll, Sand Rush, Unburden…), en equipos que la activan.'
	};
	let modo = $state<Modo>('eff');
	let q = $state('');
	let todos = $state(false);
	let abierta = $state<string | null>(null);
	const rows = $derived(filasEscalera(M, SVs, modo));
	const esc = $derived.by(() => {
		if (!rows.length) return null;
		const lo = Math.floor(Math.min(...rows.map((r) => r.min)) / 20) * 20, hi = Math.ceil(Math.max(...rows.map((r) => r.max)) / 20) * 20;
		const p = (v: number) => ((v - lo) / (hi - lo)) * 100;
		const stp = hi - lo > 320 ? 80 : hi - lo > 160 ? 40 : 20, tk: number[] = [];
		for (let v = lo; v <= hi; v += stp) tk.push(v);
		const main = rows.filter((r) => !r.few), qq = q.trim().toLowerCase();
		const vis = qq ? rows.filter((r) => (r.name + ' ' + (r.sub || '')).toLowerCase().includes(qq)) : todos ? rows : main.slice(0, 25);
		return { p, tk, vis, mas: !qq && rows.length > Math.min(25, main.length) };
	});
	const clave = (r: FilaLad) => r.img + '|' + r.sub;
	const alternar = (r: FilaLad) => (abierta = abierta === clave(r) ? null : clave(r));

	/* ---------- duelo ---------- */
	const SVF: Record<string, SV[]> = {};
	SVs.forEach((s) => (SVF[s.f] ||= []).push(s));
	const fs = Object.keys(SVF).filter((f) => SVF[f].length >= 5).sort((a, b) => SVF[b].length - SVF[a].length);
	let fA = $state(fs.includes('Sneasler') ? 'Sneasler' : fs[0] ?? '');
	let fB = $state(fs.includes('Garchomp') ? 'Garchomp' : fs[0] ?? '');
	const D = $derived(fs.length >= 2 ? duelo(M, SVF, fA, fB) : null);
	const cambiar = () => ([fA, fB] = [fB, fA]);
	/** une los tramos de texto seguidos en un solo nodo (así se dibuja igual que la app vieja) */
	const juntar = (xs: { t?: string; b?: string }[]) =>
		xs.reduce<{ t?: string; b?: string }[]>((o, x) => {
			const u = o[o.length - 1];
			if (!x.b && u && !u.b) u.t = (u.t || '') + (x.t || '');
			else o.push({ ...x });
			return o;
		}, []);
</script>

<Tarjeta titulo="¿Quién es más rápido?" pestana="stat-points">
	<p class="note" id="sp-src">
		{#if SVs.length}Stat points de <b>{equipos}</b> equipos publicados {M.WLAB(M.SPCUT)}{M.SPREF < M.REF ? ' (los más recientes que hay)' : ''}; si un Pokémon tiene menos de 5, todos los de la
			regulación. Stats a nivel 50.{:else}Todavía no hay stat points publicados de esta regulación.{/if}
	</p>
	<div class="ladctl">
		<div class="seg" id="lad-mode" role="tablist" aria-label="Escenario">
			{#each MODOS as [m, t] (m)}<button type="button" role="tab" data-m={m} aria-selected={modo === m} onclick={() => (modo = m)}>{t}</button>{/each}
		</div>
		<input id="lad-q" type="search" placeholder="Buscar Pokémon" aria-label="Buscar Pokémon" autocomplete="off" bind:value={q} />
	</div>
	<p class="note" id="lad-hint">{HINT[modo]}</p>
	<div id="r-ladder">
		{#if esc}
			<div class="lad axis"><span></span><span class="ltrk">{#each esc.tk as v (v)}<em style:left="{esc.p(v)}%">{v}</em>{/each}</span><span></span></div>
			{#each esc.vis as r (clave(r))}
				<div class="lad" class:few={r.few} class:on={abierta === clave(r)} tabindex="0" role="button" title="{r.min}–{r.max}, la más usada {r.moda} ({r.n} spreads)"
					onclick={() => alternar(r)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), alternar(r))}>
					<span class="pk"><Sprite n={r.img} /><span class="nm2"><span>{r.name}</span>{#if r.sub}<small>{r.sub}</small>{/if}</span></span>
					<span class="ltrk"><i class="rng" style:left="{esc.p(r.min)}%" style:width="{Math.max(0.6, esc.p(r.max) - esc.p(r.min))}%"></i><i class="md"
							style:left="{esc.p(r.moda)}%"></i></span>
					<span class="val"><b>{r.moda}</b>{#if r.few}<small>{' (' + r.n + ')'}</small>{/if}</span>
				</div>
				{#if abierta === clave(r)}
					{@const v = VEL.find((x) => x.forma === r.img)}
					<div class="ladd">
						{#if v}
							<div class="ladkv">
								<span><small>Vel. base</small><b>{v.base}</b></span><span><small>Spreads</small><b>{v.n}</b></span><span><small>Rango</small><b>{v.min}–{v.max}</b></span><span
									><small>Casi al máximo</small><b>{pct0(v.pct_max)}</b></span><span><small>Para Trick Room</small><b>{pct0(v.pct_tr)}</b></span>
							</div>
							<div class="ladfr"><small>Velocidades más usadas</small>
								{#each v.dist.slice().sort((a, b) => b.sets - a.sets).slice(0, 6) as o (o.vel)}<span class="chip">{o.vel} <small>×{o.sets}</small></span>{/each}</div>
							<button type="button" class="more" onclick={() => ir.pokemon(r.img)}>Ver ficha de {M.formName(r.img)} →</button>
						{:else}Sin detalle de spreads.{/if}
					</div>
				{/if}
			{:else}
				<p class="note">Ningún Pokémon con ese nombre en este escenario.</p>
			{/each}
		{:else}
			<p class="note">Sin spreads para este escenario.</p>
		{/if}
	</div>
	{#if esc?.mas}
		<button type="button" class="more ladmore" id="lad-more" onclick={() => (todos = !todos)}>{todos ? 'Ver menos' : `Ver todos (${rows.length}, incluye los de pocos spreads)`}</button>
	{/if}
</Tarjeta>

{#if D}
	{#snippet lado(id: string, x: typeof D.a, v: string, set: (f: string) => void, aria: string)}
		<div class="dside" {id}>
			<select aria-label={aria} id={id === 'duel-a' ? 'f-duA' : 'f-duB'} value={v} onchange={(e) => set((e.target as HTMLSelectElement).value)}>
				{#each fs as f (f)}<option value={f}>{M.formName(f)} ({SVF[f].length} spreads)</option>{/each}
			</select>
			<div class="dmon"><Sprite n={x.f} /><div class="t"><b>{x.nombre}</b><small>Tailwind en el {pct0(x.tw)} de sus equipos · Trick Room en el {pct0(x.tr)}</small><div
						class="vers">{#each x.vers as s (s.t)}<span title={s.title}>{s.t}</span>{/each}</div></div></div>
		</div>
	{/snippet}
	<Tarjeta titulo="¿Quién se mueve primero?" pestana="stat-points" id="duel-card">
		<div class="duelhd">
			{@render lado('duel-a', D.a, fA, (f) => (fA = f), 'Pokémon 1')}
			<button class="nb dswap" type="button" id="duel-swap" aria-label="Intercambiar" title="Intercambiar" onclick={cambiar}>⇄</button>
			{@render lado('duel-b', D.b, fB, (f) => (fB = f), 'Pokémon 2')}
		</div>
		<p class="dsum" id="duel-sum">{#each juntar(D.sum) as s, i (i)}{#if s.b}<b>{s.b}</b>{:else}{s.t}{/if}{/each}</p>
		<div class="dtab" id="r-duel">
			<div class="dtr hd"><span>Situación</span><span>Va primero</span><span class="dlgd"><i class="la">{D.nA}</i><i class="lb">{D.nB}</i></span></div>
			{#each D.filas as r (r.lab)}
				<div class="dtr" title={r.why}>
					<span class="dl">{r.lab}</span>
					<span class="dw">{#if r.win}<Sprite n={r.win} /><span><b>{pct0(Math.max(r.pa, r.pb))}</b></span>{:else}<span class="muted">parejo</span>{/if}</span>
					<span class="split"><i class="sa" style:width="{(r.pa * 100).toFixed(1)}%"></i><i class="sb" style:width="{(r.pb * 100).toFixed(1)}%"></i></span>
				</div>
			{/each}
		</div>
		<p class="note" id="duel-ctx">Cruza todos sus spreads; empates = 50%. Sin prioridad (Fake Out, Prankster…).</p>
	</Tarjeta>
{/if}
