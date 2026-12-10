<script lang="ts">
	/* Mapa del meta: puntos sobre lo esperado (horizontal) frente a llegar al Top 32 (vertical). */
	import { usarMeta } from '#lib/contexto.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { pct } from '#lib/meta/formato.ts';
	import { veces, type MxS } from '#lib/meta/matchups.ts';
	import { mostrarTip, ocultarTip } from './tip.ts';
	let { filas, conv, elegir }: { filas: MxS[]; conv: Record<string, { field: number; t32: number; rel: number }>; elegir: (a: string) => void } = $props();
	const M = usarMeta();
	let ancho = $state(0);
	type B = { x: number; y: number; w: number; h: number };
	const g = $derived.by(() => {
		const rows = filas.filter((o) => o.a !== 'Otros' && conv[o.a] && o.n >= 100).map((o) => ({ ...o, rel: conv[o.a].rel, field: conv[o.a].field }));
		if (!rows.length) return null;
		const W = Math.max(300, ancho || 900), narrow = W < 560, H = narrow ? Math.round(W * 1.1) : Math.min(520, Math.max(380, W * 0.5)), m = { t: 24, r: 14, b: 42, l: 52 };
		const xa = Math.min(-0.03, ...rows.map((r) => r.adj)) - 0.015, xb = Math.max(0.03, ...rows.map((r) => r.adj)) + 0.02, ya = 0, yb = Math.min(2.6, Math.max(2, ...rows.map((r) => r.rel)) * 1.08);
		const xs = (v: number) => m.l + ((W - m.l - m.r) * (v - xa)) / (xb - xa), ys = (v: number) => m.t + (H - m.t - m.b) * (1 - (Math.min(yb, v) - ya) / (yb - ya));
		const xst = narrow ? 0.04 : 0.02, xt: number[] = [], yt: number[] = [];
		for (let v = Math.ceil(xa / xst) * xst; v <= xb; v += xst) xt.push(v);
		for (let v = 0; v <= yb + 1e-9; v += 0.5) yt.push(v);
		const nmax = Math.max(...rows.map((r) => r.n));
		const P = rows.map((r) => ({ r, R: Math.round((narrow ? 20 : 26) + (narrow ? 16 : 30) * Math.sqrt(r.n / nmax)), x: xs(r.adj), y: ys(r.rel) }));
		const boxes: B[] = P.map((o) => ({ x: o.x - o.R / 2 - 2, y: o.y - o.R / 2 - 2, w: o.R + 4, h: o.R + 4 }));
		const free = (b: B) => b.x >= m.l - 6 && b.x + b.w <= W - 2 && b.y >= m.t - 2 && b.y + b.h <= H - m.b + 2 && !boxes.some((o) => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
		const orden = P.slice().sort((a, b) => b.r.n - a.r.n);
		const arriba: { x: number; y: number; t: string }[] = [];
		orden.forEach(({ r, R, x, y }) => {
			if (r.rel > yb) {
				arriba.push({ x, y: y - R / 2 - 4, t: '↑ ' + veces(r.rel) });
				boxes.push({ x: x - 20, y: y - R / 2 - 16, w: 40, h: 14 });
			}
		});
		const nombres: { x: number; y: number; t: string; fs: number; few: boolean }[] = [];
		orden.forEach(({ r, R, x, y }) => {
			const nm = arqName(r.a), fs = narrow ? 10 : 11, tw = nm.length * fs * 0.58 + 4, th = fs + 3;
			const cand = [[x - tw / 2, y + R / 2 + 3], [x - tw / 2, y - R / 2 - th - 3], [x + R / 2 + 4, y - th / 2], [x - R / 2 - 4 - tw, y - th / 2], [x - tw / 2, y + R / 2 + th + 4], [x - tw / 2, y - R / 2 - 2 * th - 4],
				[x + R / 2, y + R / 2 - 2], [x - R / 2 - tw, y + R / 2 - 2], [x + R / 2, y - R / 2 - th + 2], [x - R / 2 - tw, y - R / 2 - th + 2]]; // diagonales si no cabe al lado
			const c = cand.map(([bx, by]) => ({ x: bx, y: by, w: tw, h: th })).find(free);
			if (c) {
				boxes.push(c);
				nombres.push({ x: c.x + tw / 2, y: c.y + th - 3, t: nm, fs, few: r.n < 300 || r.field < 40 });
			}
		});
		/* rótulos de cuadrante al final: solo donde no tapan círculos ni nombres */
		const cuad: { x: number; y: number; anc: string; t: string; c: string }[] = [];
		const q = (pos: [number, number, string][], t: string, c: string) => {
			const fs = narrow ? 11 : 12, tw = t.length * fs * 0.56 + 4;
			const p = pos.map(([x, y, anc]) => ({ x: anc === 'end' ? x - tw : x, y, anc, tx: x })).find((o) => o.y < m.t || free({ x: o.x, y: o.y - fs, w: tw, h: fs + 3 }));
			if (!p) return;
			boxes.push({ x: p.x, y: p.y - fs, w: tw, h: fs + 3 });
			cuad.push({ x: p.tx, y: p.y, anc: p.anc, t, c });
		};
		const R0 = W - m.r - (narrow ? 2 : 6), L0 = m.l + (narrow ? 4 : 6), X0 = xs(0) + (narrow ? 4 : 6), T = [ys(1) - 8, m.t + 14, (m.t + ys(1)) / 2], Bt = [H - m.b - 8, ys(1) + 16];
		const at = (xx: number[], yy: number[], anc: string) => yy.flatMap((y) => xx.map((x) => [x, y, anc] as [number, number, string]));
		q([...at([R0], T, 'end'), ...at([X0], T, 'start'), [R0, m.t - 8, 'end']], narrow ? '↗ gana y llega lejos' : 'Gana y llega lejos', 'var(--up)');
		q([...at([L0], Bt, 'start'), ...at([xs(0) - (narrow ? 4 : 6)], Bt, 'end')], narrow ? 'ni gana ni llega' : 'Ni gana ni llega', 'var(--down)');
		if (!narrow) {
			q([...at([L0], T, 'start'), ...at([xs(0) - 6], T, 'end')], 'Llega lejos sin ganar más', 'var(--muted)');
			q([...at([R0], Bt, 'end'), ...at([X0], Bt, 'start')], 'Gana, pero se queda antes', 'var(--muted)');
		}
		return { W, H, narrow, m, xs, ys, xt, yt, orden, arriba, nombres, cuad, yc: (m.t + H - m.b) / 2 };
	});
	const txt = (r: MxS & { rel: number; field: number }) =>
		arqName(r.a) + ': ' + (r.adj > 0 ? '+' : '') + (r.adj * 100).toFixed(1) + ' pts sobre lo esperado (' + r.n.toLocaleString('es') + ' partidas, ' + pct(r.wr) + ') · llega al Top 32 ' +
		veces(r.rel) + ' (' + conv[r.a].t32 + ' de ' + r.field + ' equipos)';
</script>

<div class="chart" id="ch-mxmap" bind:clientWidth={ancho}>
	{#if g && ancho}
		{@const { W, H, m, xs, ys } = g}
		<svg viewBox="0 0 {W} {H}">
			<rect x={xs(0)} y={m.t} width={W - m.r - xs(0)} height={ys(1) - m.t} fill="var(--up)" fill-opacity="0.07" />
			<rect x={m.l} y={ys(1)} width={xs(0) - m.l} height={H - m.b - ys(1)} fill="var(--down)" fill-opacity="0.07" />
			{#each g.xt as v (v)}
				{@const c = Math.abs(v) < 1e-9}
				<line x1={xs(v)} x2={xs(v)} y1={m.t} y2={H - m.b} stroke={c ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={c ? '4 4' : ''} />
				<text x={xs(v)} y={H - m.b + 16} text-anchor="middle">{(v > 0.001 ? '+' : '') + Math.round(v * 100)}</text>
			{/each}
			{#each g.yt as v (v)}
				{@const c = Math.abs(v - 1) < 1e-9}
				<line x1={m.l} x2={W - m.r} y1={ys(v)} y2={ys(v)} stroke={c ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={c ? '4 4' : ''} />
				<text x={m.l - 6} y={ys(v) + 4} text-anchor="end">{veces(v)}</text>
			{/each}
			<text x={(m.l + W - m.r) / 2} y={H - 6} text-anchor="middle">puntos sobre lo esperado (sin espejos) →</text>
			<text x="10" y={g.yc} text-anchor="middle" transform="rotate(-90 10 {g.yc})">llega al Top 32 →</text>
			{#each g.orden as { r, R, x, y } (r.a)}
				{@const few = r.n < 300 || r.field < 40}
				<circle cx={x} cy={y} r={R / 2 + 2} fill="var(--panel)" stroke={r.adj > 0 ? 'var(--up)' : 'var(--down)'} stroke-width="2" stroke-opacity={few ? 0.35 : 0.85} />
				<image href={M.sprite(M.FORM_A(r.a)) || ''} x={x - R / 2 + 3} y={y - R / 2 + 3} width={R - 6} height={R - 6} opacity={few ? '.45' : undefined} />
			{/each}
			{#each g.arriba as t, i (i)}<text x={t.x} y={t.y} text-anchor="middle" class="lb">{t.t}</text>{/each}
			{#each g.orden as { r, R, x, y } (r.a)}
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
				<circle cx={x} cy={y} r={R / 2 + 2} fill="transparent" style:cursor="pointer" onmousemove={(e) => mostrarTip(e, txt(r))} onmouseleave={ocultarTip}
					onclick={() => (ocultarTip(), elegir(r.a))} />
			{/each}
			{#each g.nombres as t, i (i)}<text x={t.x} y={t.y} text-anchor="middle" class="lb" style:font-size="{t.fs}px" opacity={t.few ? '.55' : undefined}>{t.t}</text>{/each}
			{#each g.cuad as t, i (i)}<text x={t.x} y={t.y} text-anchor={t.anc} class="q" style:fill={t.c} style:font-size={g.narrow ? '11px' : undefined}>{t.t}</text>{/each}
		</svg>
	{/if}
</div>
