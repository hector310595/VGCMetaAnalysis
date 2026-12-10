<script lang="ts">
	import { untrack } from 'svelte';
	import { detalle, ponerDetalle } from '#lib/navegacion.svelte.ts';
	import Equipo from '#lib/ui/Equipo.svelte';
	import Fam from '#lib/ui/Fam.svelte';
	import Enlace from '#lib/ui/Enlace.svelte';
	import Spark from '#lib/ui/Spark.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import Tabla from '#lib/ui/Tabla.svelte';
	import FichaFam from '#lib/ui/FichaFam.svelte';
	import SetsFamilia from '#lib/ui/SetsFamilia.svelte';
	import Anatomia from '#lib/ui/Anatomia.svelte';
	import { ir, usarMeta } from '#lib/contexto.ts';
	import { arqName, arqTag, tagClass } from '#lib/meta/familias.ts';
	import { fmtDate, num, pct, pct0 } from '#lib/meta/formato.ts';
	import { conversionFam, resumenMx, veces } from '#lib/meta/matchups.ts';
	import { controlVel, mejoresEquipos, type Anat } from '#lib/meta/fichafam.ts';
	import type { Col } from '#lib/ui/tabla.ts';

	const M = usarMeta();
	const f0 = (v: number) => num(v);
	/* el índice se muestra como parte del total de la regulación; por equipo, frente a la media */
	const TOT = M.rank.reduce((s, r) => s + r.indice, 0) || 1;
	const NEQ = M.rank.reduce((s, r) => s + r.equipos, 0) || 1;
	const cuota = (v: number) => pct0(v / TOT);
	const ra = M.rank.filter((r) => !r.otros);
	const CONV = conversionFam(M);
	const MXS = resumenMx(M, CONV);
	const CTRL = controlVel(M);
	const TOPG = mejoresEquipos(M);
	const DOCE = ra.slice(0, 12);
	const FMX = Math.max(0.05, ...DOCE.map((r) => Math.max(...M.ARQW(r.arquetipo))));
	const ANm: Record<string, Anat> = {};
	(M.anatomia as unknown as Anat[]).forEach((o) => (ANm[o.a] = o));
	/* todas las familias del ranking; la anatomía (win rate por pieza) solo aparece si existe */
	const ARQS = ra.map((r) => r.arquetipo);

	/* familia de la ficha (va en el enlace #arquetipos/<familia>) */
	let fam = $state(ARQS[0] ?? '');
	let BLDSEL = $state<Record<string, string>>({});
	const alEnlace = () => ponerDetalle('arquetipos', fam);
	$effect.pre(() => {
		const k = detalle('arquetipos', ARQS);
		if (k) untrack(() => k !== fam && (fam = k));
	});

	let topN = $state(12);
	type R = (typeof ra)[number];
	const conv = (a: string) => CONV[a];
</script>

{#snippet cFam(r: R)}<Fam a={r.arquetipo} />{/snippet}
{#snippet cPaste(r: R)}<Enlace u={r.paste} />{/snippet}

<Tarjeta titulo="¿Qué familias de equipos dominan?" pestana="arquetipos">
	<details class="how">
		<summary>¿Cómo se calcula el índice?</summary>
		<p class="note">Índice: puntos por puesto × tamaño del torneo × recencia (hasta el <span id="ref-date">{fmtDate(M.REF)}</span>). Se muestra como % del total: qué parte de los buenos resultados se lleva cada familia. <button class="qm" type="button" aria-label="Más detalle" aria-expanded="false">?</button></p>
		<p class="note qmx" hidden>Cada equipo suma puntos por puesto (1.º 100 · 2.º 75 · 3–4 55 · 5–8 40 · 9–16 22 · 17–32 10), multiplicados por el tamaño del torneo (√(jugadores / 256): un regional de ~1,000 pesa ×2, un VR de ~250 ×1) y por la recencia (vale la mitad cada 3 semanas antes de la última fecha). El índice de la familia es la suma de sus equipos. <b>Núcleo</b>: Pokémon presentes en el 85% o más de sus equipos.{M.reg === 'mc' ? ' Big 6, Y-Chu Balance, Delphox Balance, Sun Rain y Gengar Perish son nombres de la comunidad; el resto son descriptivos.' : ' Árbol provisorio de M-D, armado con los torneos de Limitless; se revisa con los primeros torneos del circuito.'}</p>
	</details>
	<p class="note glow-key"><span><i class="gk-core"></i>Brillo dorado: núcleo de la familia (va en casi todos sus equipos)</span><span><i class="gk-mega"></i>Brillo azul: mega</span></p>
	<div class="arqs" id="g-arq">
		{#each DOCE as r, i (r.arquetipo)}
			{@const tg = arqTag(r.arquetipo)}
			{@const cv = conv(r.arquetipo)}
			{@const vals = M.ARQW(r.arquetipo)}
			<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
			<article class="arq" tabindex="0" role="link" aria-label="Abrir la ficha de {arqName(r.arquetipo)}" onclick={() => ir.familia(r.arquetipo)}
				onkeydown={(e) => e.key === 'Enter' && ir.familia(r.arquetipo)}>
				<div class="top"><span class="rk">#{i + 1}</span>{#if tg}<span class="chip {tagClass(r.arquetipo)}">{tg}</span>{/if}</div>
				<h3>{arqName(r.arquetipo)}</h3>
				<Equipo mons={r.bestMons} core={M.CORE[r.arquetipo]} tid={r.bestId} />
				<div class="meta">
					<span title="Índice {f0(r.indice)} de {f0(TOT)}"><b>{cuota(r.indice)}</b> del índice</span><span><b>{r.equipos}</b> equipos</span><span><b>{r.top8}</b> Top 8</span><span><b>{r.titulos}</b> {r.titulos === 1 ? 'título' : 'títulos'}</span>
					{#if cv}<span title="En {M.CAMPO}, con campo completo: {cv.t32} de {cv.field} equipos llegaron al Top 32, frente a la media de las familias" class={cv.field < 40 ? 'lowss' : undefined}
							>llega al Top 32 <b class={cv.rel >= 1.25 ? 'pos' : cv.rel <= 0.8 ? 'neg' : ''}>{veces(cv.rel)}</b> la media</span>{/if}
				</div>
				<div class="sprow">
					<span class="muted" title="Misma escala para todas las familias: de 0% a {pct0(FMX)} del Top 32 de cada fin de semana">% del Top 32 por semana</span><Spark {vals} max={FMX} /><span class="muted">última <b class="mono">{pct0(vals[vals.length - 1])}</b></span>
				</div>
			</article>
		{/each}
	</div>
</Tarjeta>

<Tarjeta titulo="Ficha de familia" pestana="arquetipos" id="anat-card">
	<p class="pernote">Usa todo el periodo: no le aplica el filtro.</p>
	<p class="note">Toca una familia de arriba para abrir su ficha.</p>
	<div class="ctrl"><select id="f-var" aria-label="Familia" bind:value={fam} onchange={alEnlace}>{#each ARQS as a (a)}<option value={a}>{arqName(a)}</option>{/each}</select></div>
	{#if fam}
		{#key fam}<FichaFam a={fam} {MXS} {CONV} {CTRL} {TOPG} />{/key}
		<div class="sub">Sets de la familia</div>
		<SetsFamilia a={fam} bind:sel={BLDSEL} />
		{#if ANm[fam]}
		<details class="how anatw">
			<summary>¿Qué piezas rinden mejor? (win rate por opción)</summary>
			<Anatomia o={ANm[fam]} />
			<details class="how">
				<summary>¿Cómo leerlo?</summary>
				<p class="note"><b>Núcleo</b>: en el 85%+ de los equipos. <button class="qm" type="button" aria-label="Más detalle" aria-expanded="false">?</button></p>
				<p class="note qmx" hidden><b>Núcleo</b>: en el 85%+ de los equipos. <b>Megas</b>: cada equipo lleva una combinación, así que se comparan entre sí. <b>Piezas</b>: se suman, no compiten por un hueco.</p>
				<p class="note"><b>Vs resto</b>: win rate frente a la familia sin esa opción, descontando el nivel de los jugadores. <button class="qm" type="button" aria-label="Más detalle" aria-expanded="false">?</button></p>
				<p class="note qmx" hidden><b>Vs resto</b>: puntos de win rate frente a los equipos de la familia sin esa opción, descontando el nivel de los jugadores. Solo se marca "mejor" o "peor" si la diferencia difícilmente es azar (menos de 5% de probabilidad). Aun así no prueba que la pieza sea la causa.</p>
				<p class="note"><b>Suele ir con</b>: en el 60%+ de sus equipos. <b>Casi nunca con</b>: menos de lo normal. <button class="qm" type="button" aria-label="Más detalle" aria-expanded="false">?</button></p>
				<p class="note qmx" hidden><b>Suele ir con</b>: en el 60%+ de sus equipos. <b>Casi nunca con</b>: coinciden mucho menos de lo normal; suelen cumplir el mismo papel.</p>
				<p class="note"><b>Mejor / peor contra</b>: solo cruces con diferencia clara (8+ partidas).</p>
			</details>
		</details>
		{/if}
	{/if}
</Tarjeta>

<Tarjeta titulo="Ranking completo" pestana="arquetipos" plegada>
	<p class="note">"Antes" y "Ahora" = % de los equipos del Top 32 que son de esta familia antes del {fmtDate(M.RECINI)} y desde entonces.</p>
	<Tabla id="t-rank" filas={M.rank} cols={[
		{ k: 'arquetipo', t: 'Familia', celda: cFam }, { k: 'nucleo', t: 'Núcleo' },
		{ k: 'equipos', t: 'Equipos', n: true }, { k: 'top8', t: 'Top 8', n: true }, { k: 'titulos', t: 'Títulos', n: true },
		{ k: 'indice', t: '% del índice', n: true, f: (r) => cuota(r.indice) }, { k: 'indice_medio', t: 'Por equipo (vs. media)', n: true, f: (r) => veces(r.indice_medio / (TOT / NEQ)) },
		{ k: 'cuota_sep', t: 'Antes', n: true, f: (r) => pct(r.cuota_sep) }, { k: 'cuota_oct', t: 'Ahora', n: true, f: (r) => pct(r.cuota_oct) },
		{ k: 'mejor', t: 'Mejor resultado' }, { k: 'paste', t: 'Paste', celda: cPaste }
	] satisfies Col<R>[]} />
</Tarjeta>

<Tarjeta titulo="Equipos destacados" pestana="arquetipos">
	<p class="note">{M.reg === 'mdl' ? 'Por puesto y tamaño del torneo.' : 'Primero internacionales, luego regionales y VR.'} Los equipos repetidos se agrupan.</p>
	<div class="tops" id="g-top">
		{#each TOPG.slice(0, topN) as r, i (r.rs[0].team_id)}
			{@const b = r.rs[0]}
			<article class="tcard">
				<div class="thd"><span class="rk">#{i + 1}</span><span class="tfam"><Fam a={r.arquetipo} /></span></div>
				<Equipo mons={r.mons} core={M.CORE[r.arquetipo]} tid={b.team_id} />
				<div class="tres"><b>{b.place}.º {b.event}</b><span>{b.player}</span></div>
				<div class="tft">
					{#if r.n > 1}
						{@const same = r.dif === 'Todos idénticos'}
						<span class="pill {same ? 'up' : 'flat'}">{same ? 'Mismo equipo ×' + r.n : r.n + ' resultados · con cambios'}</span>
					{/if}
					<span class="mono muted">índice {num(r.indice)}</span>
					{#if r.paste}<a href={r.paste} target="_blank" rel="noopener">Paste ↗</a>{/if}
				</div>
				{#if r.n > 1}<button type="button" class="tmore-b" onclick={() => ir.grupo(i)}>Ver los {r.n} resultados</button>{/if}
			</article>
		{/each}
	</div>
	<button class="more" type="button" id="top-more" hidden={TOPG.length <= 12} onclick={() => (topN = topN === 12 ? 30 : 12)}>{topN === 12 ? 'Ver más equipos (30)' : 'Ver menos'}</button>
</Tarjeta>
