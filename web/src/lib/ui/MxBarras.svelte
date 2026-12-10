<script lang="ts">
	/* Cruces de una familia: puntos sobre lo esperado contra cada rival, con margen. */
	import { usarMeta } from '#lib/contexto.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { pct } from '#lib/meta/formato.ts';
	import type { barrasMx } from '#lib/meta/matchups.ts';
	import { mostrarTip, ocultarTip } from './tip.ts';
	let { a, rows, min, elegir }: { a: string; rows: ReturnType<typeof barrasMx>; min: number; elegir: (a: string) => void } = $props();
	const M = usarMeta();
	let ancho = $state(0);
	const g = $derived.by(() => {
		const W = Math.max(300, ancho || 800), narrow = W < 560, LW = narrow ? Math.min(128, W * 0.36) : 210, VW = narrow ? 70 : 120, RH = 34, mt = 24, mb = 28;
		const H = mt + mb + rows.length * RH;
		const D = Math.min(0.35, Math.max(0.12, ...rows.map((r) => Math.abs(r.adj) + r.ci * 0.6)));
		const x0 = LW + 6, x1 = W - VW - 6, xs = (v: number) => x0 + ((x1 - x0) * (Math.max(-D, Math.min(D, v)) + D)) / (2 * D);
		const st = narrow ? (D > 0.2 ? 0.2 : 0.1) : D > 0.2 ? 0.1 : 0.05, tk: number[] = [];
		for (let v = -Math.floor(D / st) * st; v <= D + 1e-9; v += st) tk.push(v);
		const maxc = Math.floor((LW - 36) / 7.4);
		return { W, H, narrow, mt, mb, RH, x0, x1, xs, tk, maxc };
	});
	const nombre = (b: string) => {
		const nm = b === 'Otros' ? 'Otros' : arqName(b);
		return nm.length > g.maxc ? nm.slice(0, g.maxc - 1) + '…' : nm;
	};
	const txt = (r: (typeof rows)[number]) =>
		arqName(a) + ' vs ' + (r.b === 'Otros' ? 'Otros' : arqName(r.b)) + ': ' + r.w + '-' + (r.n - r.w) + ' (' + pct(r.w / r.n) + '), ' + (r.adj > 0 ? '+' : '') + (r.adj * 100).toFixed(1) +
		' pts sobre lo esperado (margen ±' + Math.round(r.ci * 100) + ')' + (Math.abs(r.adj) > r.ci ? ' · diferencia clara' : ' · puede ser parejo');
</script>

<div class="chart" id="ch-mxbar" bind:clientWidth={ancho}>
	{#if !rows.length}
		<p class="note">Sin cruces con {min}+ partidas.</p>
	{:else if ancho}
		{@const { W, H, narrow, mt, mb, RH, x0, x1, xs } = g}
		<svg viewBox="0 0 {W} {H}">
			<rect x={xs(0)} y={mt - 6} width={x1 - xs(0)} height={H - mt - mb + 12} fill="var(--up)" fill-opacity="0.05" />
			<rect x={x0} y={mt - 6} width={xs(0) - x0} height={H - mt - mb + 12} fill="var(--down)" fill-opacity="0.05" />
			{#each g.tk as v (v)}
				{@const c = Math.abs(v) < 1e-9}
				<line x1={xs(v)} x2={xs(v)} y1={mt - 6} y2={H - mb + 6} stroke={c ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={c ? '' : '2 3'} />
				<text x={xs(v)} y={H - 8} text-anchor="middle">{(v > 0.001 ? '+' : '') + Math.round(v * 100)}</text>
			{/each}
			<text x={x0} y="12" text-anchor="start">{narrow ? '← pierde' : '← le cuesta'}</text>
			<text x={x1} y="12" text-anchor="end">{narrow ? 'gana →' : 'le gana →'}</text>
			{#each rows as r, i (r.b)}
				{@const y = mt + i * RH + RH / 2}
				{@const xa = xs(0)}
				{@const xb = xs(r.adj)}
				{#if r.b !== 'Otros'}
					<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
					<image href={M.sprite(M.FORM_A(r.b)) || ''} x="0" y={y - 14} width="28" height="28" onclick={() => elegir(r.b)} />
				{/if}
				<text x="34" y={y + 4} class="nm">{nombre(r.b)}</text>
				<rect x={Math.min(xa, xb)} y={y - 9} width={Math.max(2, Math.abs(xb - xa))} height="18" rx="4" fill={r.adj >= 0 ? 'var(--up)' : 'var(--down)'}
					fill-opacity={(0.35 + 0.65 * Math.min(1, r.n / 150)).toFixed(2)} />
				<line x1={xs(r.adj - r.ci)} x2={xs(r.adj + r.ci)} y1={y} y2={y} stroke="var(--fg)" stroke-width="1.5" stroke-opacity="0.55" />
				{#each [r.adj - r.ci, r.adj + r.ci] as v, k (k)}<line x1={xs(v)} x2={xs(v)} y1={y - 5} y2={y + 5} stroke="var(--fg)" stroke-width="1.5" stroke-opacity="0.55" />{/each}
				<text x={W - 2} y={y + 4} text-anchor="end" class="v" style:font-size={narrow ? '11px' : undefined} opacity={r.n < 40 ? '.55' : undefined}
					>{(r.adj > 0 ? '+' : '') + Math.round(r.adj * 100) + (narrow ? ' · ' : ' pts · ') + r.w + '-' + (r.n - r.w)}</text>
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
				<rect x="0" y={y - RH / 2} width={W} height={RH} fill="transparent" onmousemove={(e) => mostrarTip(e, txt(r))} onmouseleave={ocultarTip} onclick={(e) => mostrarTip(e, txt(r))} />
			{/each}
		</svg>
	{/if}
</div>
