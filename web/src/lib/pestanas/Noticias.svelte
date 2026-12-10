<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { detalle, ponerDetalle } from '#lib/navegacion.svelte.ts';
	import Sprite from '#lib/ui/Sprite.svelte';
	import Spark from '#lib/ui/Spark.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { fmtDate, pct0 } from '#lib/meta/formato.ts';
	import { arPooled, benchLinks, pfmt, verName } from '#lib/meta/tendencias.ts';

	const M = usarMeta();
	const AR = M.noticias;
	const LVL: Record<string, [string, string]> = { solida: ['up', 'Dato sólido'], probable: ['flat', 'Dato probable'], debil: ['down', 'Puede ser azar'] };
	const sinTildes = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
	const fmtD = (d: string) => fmtDate(d) + ' de ' + +d.slice(0, 4);
	const BENCH = AR.some((e) => e.bench) ? benchLinks(M) : [];

	const N = AR.map((e, i) => {
		const r = e.res;
		const L = r ? LVL[r.lvl] : ['flat', 'Aviso de lectura'];
		return {
			e, i, lv: r ? r.lvl : '', pill: L[0], pillT: r ? L[1] : e.pill || L[1],
			corte: r ? (r.ta ? [r.ta, r.tb] : r.cut ? ['antes del ' + fmtDate(r.cut), 'desde el ' + fmtDate(r.cut)] : ['hasta el 5 oct', '12–25 oct']) : null,
			series: (e.s || []).map((x) => ({ x, v: M.arSeries(x, e).filter((y): y is number => y != null), ab: arPooled(M, x, e) })),
			bench: e.bench ? BENCH.filter((l) => l.f === e.bench || l.t.f === e.bench).sort((a, b) => b.k - a.k).slice(0, 6) : [],
			q: sinTildes(e.t + ' ' + e.sh + ' ' + (e.dato || '') + ' ' + (e.s || []).map((x) => (x.n || '') + ' ' + (x.p || '') + ' ' + (x.a || '') + ' ' + x.l).join(' ')),
			nueva: i === 0 || AR[i - 1].d !== e.d
		};
	});
	const NEWEST = AR.reduce((a, e) => (e.d > a ? e.d : a), '');
	const nOld = AR.filter((e) => e.d !== NEWEST).length;

	let LV = $state('');
	let q = $state('');
	let viejas = $state(false);
	let abiertas = $state<Record<number, boolean>>({});
	const oculta = (n: (typeof N)[number]) => {
		const t = sinTildes(q).trim();
		return !!((LV && n.lv !== LV) || (t && !n.q.includes(t)) || (!viejas && !LV && !t && n.e.d !== NEWEST));
	};
	const vistas = $derived(N.map(oculta));
	const fechaVisible = (i: number) => {
		for (let k = i; k < N.length && (k === i || !N[k].nueva); k++) if (!vistas[k]) return true;
		return false;
	};
	/* la noticia abierta va en la ruta (/noticias/<n>/); `propia` evita volver a desplazar la que se acaba de abrir */
	let propia = '';
	const enlace = (i: number) => {
		propia = String(i + 1);
		ponerDetalle('tendencias', propia);
	};
	const alternar = (i: number) => {
		abiertas[i] = !abiertas[i];
		if (abiertas[i]) enlace(i);
	};
	/* abre la noticia i y la muestra (desde la ruta /noticias/<n>/) */
	const arts: HTMLElement[] = [];
	onMount(() => {
		(window as unknown as { arGo: (i: number) => void }).arGo = async (i0: number) => {
			const i = Math.max(0, Math.min(N.length - 1, i0));
			if (vistas[i]) {
				viejas = true;
				LV = '';
				q = '';
			}
			abiertas[i] = true;
			await tick();
			arts[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		};
	});
	$effect(() => {
		const n = detalle('tendencias', N.map((_, i) => String(i + 1)));
		if (n && n !== propia) {
			propia = n;
			setTimeout(() => (window as unknown as { arGo: (i: number) => void }).arGo(+n - 1), 60);
		}
	});
	const NIV: [string, string][] = [['', 'Todas'], ['solida', 'Sólidas'], ['probable', 'Probables'], ['debil', 'Puede ser azar']];
</script>

<Tarjeta titulo="Acción y reacción: cómo se ha movido el meta" pestana="tendencias" id="ar-card">
	<p class="pernote">Usa todo el periodo para comparar antes y después.</p>
	<details class="how">
		<summary>Cómo leer las noticias</summary>
		<p class="note">Cada noticia trae el dato, una explicación posible y qué tan sólido es.</p>
		<p class="note">Cuatro pruebas antes de creer una reacción del meta: orden, lugar, tamaño y copia. <button class="qm" type="button" aria-label="Más detalle" aria-expanded="false">?</button></p>
		<p class="note qmx" hidden><b>1. Orden:</b> la reacción tiene que llegar después de la amenaza, no antes ni a la vez por casualidad. <b>2. Lugar:</b> el cambio debería verse en los equipos que sufren esa amenaza. <b>3. Tamaño:</b> con 5–10 sets por semana un 20% de diferencia puede ser una sola persona. <b>4. Copia:</b> tras ganar un torneo grande un equipo se copia entero; sus movimientos suben por arrastre, no necesariamente porque respondan a algo.</p>
	</details>
	<div class="arfilt" id="ar-filt">
		<div class="chips" id="ar-lv">
			{#each NIV as [k, t] (k)}<button type="button" aria-pressed={k === LV} onclick={() => (LV = k)}>{t} ({k ? N.filter((n) => n.lv === k).length : N.length})</button>{/each}
		</div>
		<input id="ar-q" type="search" placeholder="Filtrar por Pokémon, familia o palabra" aria-label="Filtrar noticias" bind:value={q} />
	</div>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="ar" id="ar" tabindex="0" aria-label="Noticias del meta">
		{#each N as n, i (i)}
			{@const e = n.e}
			{@const r = e.res}
			{#if n.nueva}<h4 class="ardate" data-d={e.d} hidden={!fechaVisible(i)}>Publicadas el {fmtD(e.d)}</h4>{/if}
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
			<article class="arx" class:closed={!abiertas[i]} hidden={vistas[i]} bind:this={arts[i]}
				onclick={(ev) => (!abiertas[i] || (ev.target as HTMLElement).closest('h3,.top')) && alternar(i)}>
				<div class="top"><span class="dt">{e.dt}</span><span class="pill {n.pill}">{n.pillT}</span></div>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<h3 tabindex="0" onkeydown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), alternar(i))}>{e.t}</h3>
				{#if r && n.corte && e.test}
					<div class="solid">
						<b>{e.test.l}</b>: {n.corte[0]} <span class="mono">{r.ka}/{r.na} ({pct0(r.ka / (r.na || 1))})</span> → {n.corte[1]} <span class="mono">{r.kb}/{r.nb} ({pct0(r.kb / (r.nb || 1))})</span><br /><span
							class="muted">{r.kind === 'wr' ? 'Probabilidad de ganar tanto por pura casualidad (si fuera un 50%)' : 'Probabilidad de ver un cambio así por pura casualidad'}: <b class="mono">{pfmt(r.p)}</b> · {r.up ? 'aparece' : 'aparecía'} en <b>{r.ev}</b> torneo{r.ev === 1 ? '' : 's distintos'}</span>
					</div>
				{/if}
				{#if n.series.length}
					<div class="srs">
						<div class="dt" style="text-align:right">por semana · antes → ahora</div>
						{#each n.series as { x, v, ab: [a, b] }, k (k)}
							<div class="sr"><Sprite n={M.iconOf(x)} /><span class="l" title={x.l}>{x.l}</span><Spark vals={v} /><span class="v">{pct0(a)} → <b class={b > a + 0.01 ? 'pos' : b < a - 0.01 ? 'neg' : ''}>{pct0(b)}</b></span></div>
						{/each}
					</div>
				{/if}
				{#if e.dato}<div class="sec">Qué muestran los datos</div><p class="">{e.dato}</p>{/if}
				{#if e.hip || e.no}
					<details class="arwhy">
						<summary>Por qué pasa y qué falta comprobar</summary>
						{#if e.hip}<div class="sec">Interpretación (hipótesis)</div><p class="">{e.hip}</p>{/if}
						{#if e.no}<div class="sec">Lo que no encaja o falta comprobar</div><p class="nope">{e.no}</p>{/if}
					</details>
				{/if}
				{#if n.bench.length}
					<div class="sec">Velocidades relacionadas (spreads)</div>
					<div class="ch" style="display:flex;flex-wrap:wrap;gap:6px">
						{#each n.bench as l, k (k)}
							<span class="bchip"><Sprite n={l.f} /><span>{M.formName(l.f)} <span class="mono">{l.vs + (l.sc === 'tw' ? ' ×2 TW' : '') + ' ×' + l.k + ' › ' + verName(M, l.t.ver) + ' ' + l.t.v}</span></span></span>
						{/each}
					</div>
				{/if}
				<button type="button" class="arm" onclick={(ev) => (ev.stopPropagation(), alternar(i))}>{abiertas[i] ? 'Ocultar el detalle' : 'Ver el detalle'}</button>
			</article>
		{/each}
	</div>
	<button type="button" class="more" id="ar-old" hidden={!!(LV || q.trim()) || !nOld} onclick={() => (viejas = !viejas)}>{viejas ? 'Ver solo las últimas' : `Ver noticias anteriores (${nOld})`}</button>
</Tarjeta>
