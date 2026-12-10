<script lang="ts">
	import { tick } from 'svelte';
	import Fila from '#lib/ui/Fila.svelte';
	import Lineas from '#lib/ui/Lineas.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import Recorte from '#lib/ui/Recorte.svelte';
	import { usarMeta } from '#lib/contexto.ts';
	import { pct0 } from '#lib/meta/formato.ts';
	import { cambiosFuertes, COLORS, conteoSpreads, nSemana, pfmt, setOpts, setRows, SPRF, sprRows, type Cambio } from '#lib/meta/tendencias.ts';

	const M = usarMeta();
	const SCNT = conteoSpreads(M);
	const CAMBIOS = cambiosFuertes(M, SCNT);
	let kind = $state<'m' | 'i' | 's'>('m');
	const isS = $derived(kind === 's');
	const cnt = $derived(isS ? SCNT : M.FCNT);
	const pks = $derived(Object.keys(cnt).filter((p) => cnt[p] >= 10).sort((a, b) => cnt[b] - cnt[a]));
	let elegido = $state(Object.keys(M.FCNT).some((p) => p === 'Garchomp-Mega-Z' && M.FCNT[p] >= 10) ? 'Garchomp-Mega-Z' : '');
	const p = $derived(pks.includes(elegido) ? elegido : pks[0] ?? '');
	const opts = $derived(isS ? SPRF.map((n): [string, number] => [n, 1]) : setOpts(p, kind, M.SETF).filter((o) => o[1] >= 3).slice(0, kind === 'm' ? 12 : 8));
	const rowsOf = (names: string[]) => (isS ? sprRows(M, p, names) : setRows(M, p, kind, names, M.SETF));
	/* null = elegir solas las opciones que más se movieron */
	let picks = $state<string[] | null>(null);
	const auto = $derived.by(() => {
		const rng = opts
			.map(([nm]): [string, number, boolean] => {
				const v = rowsOf([nm]).filter((r) => r.total >= 6).map((r) => r.pct);
				return [nm, v.length ? Math.max(...v) - Math.min(...v) : 0, v.some((x) => x > 0)];
			})
			.filter((x) => !isS || x[2])
			.sort((a, b) => b[1] - a[1]);
		return rng.slice(0, isS ? 3 : 4).map((x) => x[0]);
	});
	const sel = $derived(picks ?? auto);
	const elegir = (nm: string) => {
		const s = [...sel], j = s.indexOf(nm);
		if (j >= 0) s.splice(j, 1);
		else if (s.length < 6) s.push(nm);
		picks = s;
	};
	const nW = $derived(nSemana(M, p, isS));
	const pocos = $derived(M.WEEKS.filter((w) => nW(w) < 6));
	const evn = $derived(
		(pocos.length ? 'Pocos datos: ' + pocos.map((w) => { const t = nW(w); return M.fmtSem(w) + (t ? ' (' + t + ')' : ' (sin datos)'); }).join(', ') : '') +
			(isS ? (pocos.length ? ' · ' : '') + 'Fuente: pastes públicos (VGCPastes y Victory Road).' : '')
	);
	/* al pasar de sets a spreads (o al revés) la lista cambia y se vuelve al primero */
	const cambiarKind = (k: 'm' | 'i' | 's') => {
		elegido = (k === 's') !== isS ? '' : p;
		kind = k;
		picks = null;
	};
	const verCambio = async (x: Cambio) => {
		kind = x.k as 'm' | 'i' | 's';
		elegido = x.p;
		picks = [x.nm];
		await tick();
		document.getElementById('ev-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	};
</script>

<Tarjeta titulo="Cómo evolucionan los sets" pestana="tend-sets" id="ev-card">
	<p class="note">% de sets con cada movimiento u objeto, por fin de semana. Elige hasta 6.</p>
	<div class="ctrl">
		<select id="f-ev-pk" aria-label="Pokémon" value={p} onchange={(e) => ((elegido = e.currentTarget.value), (picks = null))}>
			{#each pks as x (x)}<option value={x}>{M.formName(x) + ' (' + cnt[x] + (isS ? ' spreads)' : ' sets)')}</option>{/each}
		</select><select id="f-ev-kind" aria-label="Qué mirar" value={kind} onchange={(e) => cambiarKind(e.currentTarget.value as 'm' | 'i' | 's')}>
			<option value="m">Movimientos</option><option value="i">Objetos</option><option value="s">Reparto de stats</option>
		</select>
	</div>
	<Recorte id="ev-picks" clase="pickgrid" n={10} lab="Más opciones" total={opts.length} fijos={(i) => sel.includes(opts[i][0])}>
		{#snippet hijo(i, oculto)}
			{@const nm = opts[i][0]}
			{@const k = sel.indexOf(nm)}
			<button class="pick" class:clamped={oculto} type="button" aria-pressed={k >= 0} style:--c={k >= 0 ? COLORS[k % COLORS.length] : undefined} onclick={() => elegir(nm)}>{nm}</button>
		{/snippet}
	</Recorte>
	<Lineas id="ch-ev" rows={rowsOf(sel)} names={sel} />
	<p class="note mono" id="ev-n" title="{isS ? 'Spreads' : 'Sets'} por fin de semana: {M.WEEKS.map((w) => M.fmtSem(w) + ' ' + nW(w)).join(' · ')}">{evn}</p>
	<h3 style="font-size:1rem;margin-top:6px">Los cambios más fuertes</h3>
	<p class="note">{M.reg === 'mc' ? 'Septiembre frente a los dos últimos fines de semana' : M.VT.txtTemp + ' frente a ' + M.VT.txtTard}. Toca uno para verlo arriba.</p>
	<Recorte id="r-shift" clase="rows shift" n={6} lab="Ver todos" total={CAMBIOS.length}>
		{#snippet hijo(i, oculto)}
			{@const x = CAMBIOS[i]}
			{@const lab = M.formName(x.p) + ' · ' + (x.k === 'i' ? 'objeto ' : '') + x.nm}
			<Fila clase={oculto ? 'clamped' : ''} n={x.p} label={lab} barras={[[Math.max(x.e, x.l) * 100, 'b2'], [Math.min(x.e, x.l) * 100, '']]}
				title="{lab}: {x.et} antes, {x.lt} después · probabilidad de que sea casualidad {pfmt(x.pv)}" onclick={() => verCambio(x)}>
				{#snippet valor()}<b class={x.d > 0 ? 'pos' : 'neg'}>{pct0(x.e) + ' → ' + pct0(x.l)}</b>{' '}<span class="muted">· {pfmt(x.pv)}</span>{/snippet}
			</Fila>
		{/snippet}
	</Recorte>
</Tarjeta>
