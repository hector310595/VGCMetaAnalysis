<script lang="ts">
	import Sprite from '#lib/ui/Sprite.svelte';
	import Fila from '#lib/ui/Fila.svelte';
	import Lineas from '#lib/ui/Lineas.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import Recorte from '#lib/ui/Recorte.svelte';
	import EarlyMeta from '#lib/ui/EarlyMeta.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { disp, fmtDate, megaLabel, pct, pct0, pp } from '#lib/meta/formato.ts';
	import { COLORS } from '#lib/meta/tendencias.ts';

	const M = usarMeta();
	type Modo = 'pokemon' | 'mega';
	let modo = $state<Modo>('pokemon');
	const inicial = (m: Modo) => M.tend.filter((r) => r.tipo === m).sort((a, b) => Math.abs(b.cambio) - Math.abs(a.cambio)).slice(0, 5).map((r) => r.nombre);
	let sel = $state<Record<Modo, string[]>>({ pokemon: inicial('pokemon'), mega: inicial('mega') });
	const tr = $derived(M.tend.filter((r) => r.tipo === modo));
	const picks = $derived(tr.slice().sort((a, b) => b.reciente - a.reciente));
	const filas = $derived(M.semana.filter((r) => r.tipo === modo));
	const mxc = $derived(Math.max(...tr.map((r) => Math.abs(r.cambio))));
	const sube = $derived(tr.filter((r) => r.cambio > 0).sort((a, b) => b.cambio - a.cambio).slice(0, 14));
	const baja = $derived(tr.filter((r) => r.cambio < 0).sort((a, b) => a.cambio - b.cambio).slice(0, 14));
	const elegir = (n: string) => {
		const s = sel[modo], i = s.indexOf(n);
		sel[modo] = i >= 0 ? s.filter((x) => x !== n) : s.length < 6 ? [...s, n] : s;
	};
	const spp = (v: number) => pp(v);
	type T = (typeof tr)[number];
</script>

{#snippet fila(r: T, oculto: boolean)}
		<Fila clase={oculto ? 'clamped' : ''} n={r.nombre} label={megaLabel(r.nombre)} dv barras={[[(Math.abs(r.cambio) / mxc) * 50, r.cambio > 0 ? 'pos' : 'neg']]}
			title="{disp(r.nombre)}: antes {pct(r.antes)}, {M.PREV >= M.RECW ? M.fmtSem(M.PREV) + ' ' + pct(r.prev) + ', ' : ''}{M.fmtSem(M.LAST)} {pct(r.last)}">
			{#snippet valor()}<span class={r.cambio > 0 ? 'pos' : 'neg'}>{spp(r.cambio)}</span>{' · ' + pct0(r.antes) + ' → ' + pct0(r.reciente)}{/snippet}
		</Fila>
{/snippet}

{#if M.early}<EarlyMeta E={M.early} />{/if}

<Tarjeta titulo="Uso por fin de semana" pestana="tend-uso">
	<p class="note">% de equipos del Top 32 de cada fin de semana. Elige hasta 6.</p>
	<div class="ctrl"><select id="f-tend-modo" aria-label="Tipo" bind:value={modo}><option value="pokemon">Pokémon</option><option value="mega">Megas</option></select></div>
	<Recorte id="tend-picks" clase="pickgrid" n={12} lab="Más Pokémon" total={picks.length} fijos={(i) => sel[modo].includes(picks[i].nombre)}>
		{#snippet hijo(i, oculto)}
			{@const r = picks[i]}
			{@const k = sel[modo].indexOf(r.nombre)}
			<button class="pick" class:clamped={oculto} type="button" aria-pressed={k >= 0} style:--c={k >= 0 ? COLORS[k % COLORS.length] : undefined} onclick={() => elegir(r.nombre)}><Sprite n={r.nombre} />{megaLabel(r.nombre)}</button>
		{/snippet}
	</Recorte>
	<Lineas id="ch-tend" rows={filas} names={sel[modo]} />
</Tarjeta>
<div class="grid">
	<Tarjeta titulo="Suben" pestana="tend-uso">
		<p class="note" id="tend-note-a">{M.reg === 'mc' ? 'Septiembre (13–27 sep) frente a los dos últimos fines de semana (' + fmtDate(M.PREV) + ' y ' + fmtDate(M.LAST) + ')' : M.VT.txtTemp + ' frente a ' + M.VT.txtTard}.</p>
		<Recorte id="r-sube" clase="rows" n={6} lab="Ver todos" total={sube.length}>{#snippet hijo(i, oculto)}{@render fila(sube[i], oculto)}{/snippet}</Recorte>
	</Tarjeta>
	<Tarjeta titulo="Bajan" pestana="tend-uso">
		<p class="note" id="tend-note-b">Mismo corte, ordenado por la mayor caída.</p>
		<Recorte id="r-baja" clase="rows" n={6} lab="Ver todos" total={baja.length}>{#snippet hijo(i, oculto)}{@render fila(baja[i], oculto)}{/snippet}</Recorte>
	</Tarjeta>
</div>
