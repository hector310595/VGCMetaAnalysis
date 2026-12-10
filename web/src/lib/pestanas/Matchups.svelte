<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { detalle, ponerDetalle } from '#lib/navegacion.svelte.ts';
	import Sprite from '#lib/ui/Sprite.svelte';
	import Equipo from '#lib/ui/Equipo.svelte';
	import Fam from '#lib/ui/Fam.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import Tabla from '#lib/ui/Tabla.svelte';
	import MxMapa from '#lib/ui/MxMapa.svelte';
	import MxBarras from '#lib/ui/MxBarras.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { pct } from '#lib/meta/formato.ts';
	import { barrasMx, conversionFam, mxColor, mxZ, resumenMx, sppMx, statDe, veces, type MxS } from '#lib/meta/matchups.ts';
	import type { Col } from '#lib/ui/tabla.ts';

	const M = usarMeta();
	const MX = M.mx;
	const CONV = conversionFam(M);
	const MXS = resumenMx(M, CONV);
	const OPC = MXS.filter((o) => o.a !== 'Otros').map((o) => o.a);
	const nT = (MX.mn?.torneos ?? 1) - 1;

	/* todo el campo o solo día 2 (se recuerda) */
	let modo = $state<'all' | 'd2'>('all');
	try {
		if (localStorage.getItem('vgc-mc-mx') === 'd2' && MX.m2) modo = 'd2';
	} catch {
		/* sin localStorage */
	}
	const ponerModo = (m: 'all' | 'd2') => {
		modo = m;
		try {
			localStorage.setItem('vgc-mc-mx', m);
		} catch {
			/* sin localStorage */
		}
	};
	const d2 = $derived(modo === 'd2');
	const MM = $derived(d2 && MX.m2 ? MX.m2 : MX.m);
	const celdas = $derived(Object.fromEntries(MM.map(([a, b, n, w, e, gw, gl]) => [a + '|' + b, { n, w, e, gw, gl }])));

	/* familia elegida (va en el enlace #matchups/<familia>) */
	let fam = $state(OPC[0] ?? '');
	const alEnlace = () => ponerDetalle('matchups', fam);
	$effect.pre(() => {
		const k = detalle('matchups', OPC);
		if (k) untrack(() => k !== fam && (fam = k));
	});
	const elegir = async (a: string) => {
		fam = a;
		alEnlace();
		await tick();
		document.getElementById('mx-pick')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	};

	const nucleo = $derived(M.anatomia.find((o) => o.a === fam)?.fixed.map((x) => x.f) ?? []);
	const me = $derived(d2 ? statDe(MM, fam) : MXS.find((o) => o.a === fam));
	const barras = $derived(barrasMx(MM, fam, d2 ? 10 : 15));

	/* matriz */
	const ARQS = MXS.filter((o) => o.a !== 'Otros' && o.n >= 120).map((o) => o.a).slice(0, 16);
	const COLS = [...ARQS, 'Otros'];
	let hl = $state<[number, number] | null>(null);
	let hover = $state('Pasa el cursor (o toca) una celda para ver el cruce.');
	const desc = (i: number, j: number) => {
		const a = ARQS[i], b = COLS[j], c = celdas[a + '|' + b];
		return '#' + (i + 1) + ' ' + arqName(a) + '  vs  ' + (b === 'Otros' ? 'Otros' : '#' + (j + 1) + ' ' + arqName(b)) + ': ' +
			(c ? c.w + '-' + (c.n - c.w) + ' en ' + c.n + ' partidas (' + pct(c.w / c.n) + ')' + (c.gw + c.gl ? ', juegos en VR y ESM ' + c.gw + '-' + c.gl : '') +
				'. Según el récord de los jugadores se esperaba ' + pct(c.e / c.n) + (c.n < 8 ? ' (muy pocas partidas)' : Math.abs(mxZ(c.w / c.n, c.n)) >= 2 ? ' · diferencia clara' : ' · puede ser azar')
				: 'sin partidas');
	};
	const marcar = (i: number, j: number) => {
		hl = [i, j];
		hover = desc(i, j);
	};

	const low = (r: MxS) => (r.n < 300 ? 'lowss' : '');
</script>

{#snippet modos()}
	{#if MX.m2}
		<div class="mxmode" role="group" aria-label="Qué partidas">
			<button type="button" class="fchip" class:on={modo === 'all'} onclick={() => ponerModo('all')}>Todo el campo</button><button type="button" class="fchip" class:on={modo === 'd2'}
				title="Solo partidas entre dos jugadores que pasaron al día 2 de los regionales y el LAIC" onclick={() => ponerModo('d2')}>Solo día 2</button>
		</div>
	{/if}
{/snippet}
{#snippet cFam(r: MxS)}<Fam a={r.a} />{/snippet}
{#snippet cConv(r: MxS)}{#if r.conv == null}—{:else}<span title="{CONV[r.a].t32} de {CONV[r.a].field} equipos en el Top 32 (se esperaban {CONV[r.a].e32.toFixed(1)} por tamaño)">{veces(r.conv)}</span>{/if}{/snippet}

{#if MX.m?.length}
<Tarjeta titulo="Mapa del meta: ¿gana partidas o llega lejos?" pestana="matchups">
	{#if MX.mn}<p class="note" id="mx-src">{MX.mn.partidas.toLocaleString('es')} partidas {M.reg === 'mdl' ? 'de los ' + MX.mn.torneos + ' torneos de Limitless' : 'de los ' + nT + ' regionales y el LAIC con campo completo'}. Cada equipo cuenta en una sola familia.</p>{/if}
	<p class="note">Horizontal: gana sobre lo esperado. Vertical: llega al Top 32. Toca una familia para ver sus cruces.</p>
	<MxMapa filas={MXS} conv={CONV} {elegir} />
</Tarjeta>

<Tarjeta titulo="¿Contra quién gana cada familia?" pestana="matchups" id="mx-pick">
	{@render modos()}
	<div class="mxhead">
		<select id="f-mx" aria-label="Familia" bind:value={fam} onchange={alEnlace}>{#each OPC as a (a)}<option value={a}>{arqName(a)}</option>{/each}</select>
		<div class="team" id="mx-team">{#if nucleo.length}<Equipo mons={nucleo.join(' / ')} core={new Set(nucleo)} />{/if}</div>
		<span class="muted" id="mx-n">{me ? me.n.toLocaleString('es') + ' partidas' + (d2 ? ' de día 2' : '') + ' · ' + pct(me.wr) + ' · ' + sppMx(me.adj) + ' vs esperado' : ''}</span>
	</div>
	<p class="note">Puntos sobre o bajo lo esperado contra cada rival, descontado el nivel de los jugadores. <button class="qm" type="button" aria-label="Más detalle" aria-expanded="false">?</button></p>
	<p class="note qmx" hidden>Puntos sobre o bajo lo esperado contra cada rival (15+ partidas{MX.m2n ? '; 10+ en solo día 2' : ''}), ya descontado el nivel de los jugadores. Si la línea fina cruza el centro, el cruce puede ser parejo.</p>
	<MxBarras a={fam} rows={barras} min={d2 ? 10 : 15} {elegir} />
</Tarjeta>

<Tarjeta titulo="Resumen por familia" pestana="matchups" plegada>
	<p class="note">Atenuado: menos de 300 partidas (o menos de 40 equipos en "Llega al Top 32").</p>
	<Tabla id="t-mxsum" filas={MXS} cols={[
		{ k: 'a', t: 'Familia', celda: cFam },
		{ k: 'eq', t: 'Equipos', n: true },
		{ k: 'n', t: 'Partidas', n: true, f: (r) => r.n.toLocaleString('es'), cls: low },
		{ k: 'wr', t: 'Win rate', n: true, f: (r) => pct(r.wr), cls: low },
		{ k: 'adj', t: 'Vs esperado', n: true, f: (r) => sppMx(r.adj), cls: (r) => [r.adj > 0.02 ? 'pos' : r.adj < -0.02 ? 'neg' : '', low(r)].filter(Boolean).join(' ') },
		{ k: 'conv', t: 'Llega al Top 32', n: true, celda: cConv,
			ayuda: 'Cuántas veces llega al Top 32 de ' + M.CAMPO + ' frente a la media de las familias, ya descontado el tamaño de cada torneo',
			cls: (r) => r.conv == null ? 'muted' : [r.conv >= 1.25 ? 'pos' : r.conv <= 0.8 ? 'neg' : '', CONV[r.a].field < 40 ? 'lowss' : ''].filter(Boolean).join(' ') }
	] satisfies Col<MxS>[]} />
	<p class="note">"Llega al Top 32": cuántos de sus equipos entraron frente a lo esperado (1,0× = la media). <button class="qm" type="button" aria-label="Más detalle" aria-expanded="false">?</button></p>
	<p class="note qmx" hidden>"Llega al Top 32": en {M.CAMPO}, con campo completo, cuántos equipos de la familia entraron al Top 32 frente a lo esperado por el tamaño de cada torneo, comparado con la media de las familias (1,0× = la media). Separa ganar partidas de llegar lejos.</p>
</Tarjeta>

<Tarjeta titulo="Quién le gana a quién" pestana="matchups" id="mx-card">
	{@render modos()}
	<p class="pernote">Usa todo el periodo: no le aplica el filtro.</p>
	<p class="note" id="mx-note">{(d2 && MX.m2n ? 'Solo día 2: ' + MX.m2n.partidas.toLocaleString('es') + ' partidas entre los ' + MX.m2n.jugadores + ' jugadores que pasaron al día 2 de los ' + nT + ' regionales y el LAIC (sin VR). ' : '') +
			'Fila = tu familia, columna = rival. Cada celda es el win rate de la fila contra la columna. Toca una celda para ver el detalle, o el nombre de una familia para ver todos sus cruces arriba.'}</p>
	<div class="mxleg"><span>pierde</span><i></i><span>gana</span><em>Color más intenso = diferencia más clara (no solo más grande). Gris: menos de 8 partidas.</em></div>
	<p class="note" id="mx-hover">{hover}</p>
	<div class="mxwrap">
		<table class="mx" id="mx" style:--mxn={COLS.length}>
			<thead>
				<tr>
					<th class="rh"></th>
					{#each COLS as a, j (a)}<th class="ch" class:hl={hl?.[1] === j} title={arqName(a)}>{#if a !== 'Otros'}<Sprite n={M.FORM_A(a)} />{/if}<span>{a === 'Otros' ? 'Otros' : '#' + (j + 1)}</span></th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each ARQS as a, i (a)}
					<tr>
						<th class="rh" class:hl={hl?.[0] === i} title="Ver todos los cruces de {arqName(a)}" onclick={() => elegir(a)}><Sprite n={M.FORM_A(a)} /><span><b class="mono">#{i + 1}</b>{' ' + arqName(a)}</span></th>
						{#each COLS as b, j (b)}
							{@const c = celdas[a + '|' + b]}
							{#if a === b}
								<td class="self">·</td>
							{:else}
								<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_mouse_events_have_key_events -->
								<td class={!c || c.n < 8 ? 'lo' : undefined} class:hl={hl?.[0] === i && hl?.[1] === j} style:background={c && c.n >= 8 ? mxColor(c.w / c.n, c.n) : undefined}
									onmouseenter={() => marcar(i, j)} onclick={() => marcar(i, j)}>{!c || c.n < 8 ? '–' : Math.round((c.w / c.n) * 100)}</td>
							{/if}
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</Tarjeta>
{:else}
	<Tarjeta titulo="Matchups" pestana="matchups"><p class="note">Los cruces salen del campo completo de los regionales e internacionales (pokedata). Esta vista todavía no tiene ninguno.</p></Tarjeta>
{/if}
