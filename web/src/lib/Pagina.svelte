<script lang="ts">
	/* La página completa de una regulación: cabecera, pestañas, secciones, diálogos y pie. */
	import { onMount, untrack, type Component } from 'svelte';
	import type { Meta } from '#lib/meta/core.ts';
	import { ponerMeta } from '#lib/contexto.ts';
	import { dlg } from '#lib/dialogos.svelte.ts';
	import { GRUPOS, desdeHashViejo, desdeRuta, grupoDe, irPokemon, nav, navegar, ponerMetaNav } from '#lib/navegacion.svelte.ts';
	import { page } from '$app/state';
	import { fmtDate, megaLabel, pct0 } from '#lib/meta/formato.ts';
	import { pkKey } from '#lib/meta/dialogos.ts';
	import Buscador from '#lib/ui/Buscador.svelte';
	import Dialogos from '#lib/ui/Dialogos.svelte';
	import Glosario from '#lib/ui/Glosario.svelte';
	import Sprite from '#lib/ui/Sprite.svelte';
	import Resumen from '#lib/pestanas/Resumen.svelte';
	import Uso from '#lib/pestanas/Uso.svelte';
	import Megas from '#lib/pestanas/Megas.svelte';
	import Herramientas from '#lib/pestanas/Herramientas.svelte';
	import Rendimiento from '#lib/pestanas/Rendimiento.svelte';
	import Ficha from '#lib/pestanas/Ficha.svelte';
	import Velocidad from '#lib/pestanas/Velocidad.svelte';
	import Familias from '#lib/pestanas/Familias.svelte';
	import Matchups from '#lib/pestanas/Matchups.svelte';
	import Torneos from '#lib/pestanas/Torneos.svelte';
	import Noticias from '#lib/pestanas/Noticias.svelte';
	import TendUso from '#lib/pestanas/TendUso.svelte';
	import TendSets from '#lib/pestanas/TendSets.svelte';
	import GlobalChallenge from '#lib/pestanas/GlobalChallenge.svelte';

	type Reg = { id: string; nombre: string; href: string | null };
	const props: { M: Meta; regs: Reg[] } = $props();
	// los datos no cambian mientras la página está abierta (cambiar el periodo recarga)
	const M = untrack(() => props.M);
	ponerMeta(M);
	ponerMetaNav(M);

	/** secciones en el orden de la plantilla vieja */
	const SECCIONES: [string, Component][] = [
		['resumen', Resumen], ['uso', Uso], ['arquetipos', Familias], ['matchups', Matchups], ['tendencias', Noticias], ['tend-uso', TendUso],
		['tend-sets', TendSets], ['tend-gc', GlobalChallenge], ['megas', Megas], ['rendimiento', Rendimiento], ['sets', Ficha], ['herramientas', Herramientas],
		['stat-points', Velocidad], ['equipos', Torneos]
	];

	/* ---------- cabecera ---------- */
	const nEv = new Set(M.E.map((r) => r.event)).size;
	const m0 = M.megas[0], p0 = M.uso[0];
	const fechas = M.E0.map((r) => r.date).sort();
	const desde = M.PCUT || M.INI;
	const todo = fechas.length ? 'Todo (' + fmtDate(fechas[0]) + ' – ' + fmtDate(fechas[fechas.length - 1]) + ')' : 'Todo';

	const cambiarPeriodo = (e: Event) => {
		const v = (e.target as HTMLSelectElement).value;
		try {
			localStorage.setItem('vgc-' + M.reg + '-periodo', v);
		} catch {
			/* sin localStorage */
		}
		window.name = 'periodo=' + v;
		location.reload();
	};

	/* ---------- pie ---------- */
	const pie = (() => {
		const yJ = (a: string[]) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : a.join(''));
		const ev: Record<string, { n: string; t: string; d: string }> = {};
		M.E0.forEach((r) => (ev[r.event] ||= { n: r.event, t: r.tier, d: r.date }));
		const by = (t: string) => Object.values(ev).filter((o) => o.t === t).sort((a, b) => (a.d < b.d ? -1 : 1)).map((o) => o.n);
		const mes = (a: string[]) => {
			const m = [...new Set(a.map((n) => fmtDate(ev[n].d).split(' ')[1]))];
			return m.length > 1 ? m[0] + '–' + m[m.length - 1] : m[0];
		};
		const P: string[] = [];
		if (by('Internacional').length) P.push((by('Internacional').length > 1 ? 'los internacionales ' : 'el internacional ') + yJ(by('Internacional')));
		if (by('Regional').length) P.push('regionales de ' + yJ(by('Regional')));
		if (by('VR Challenge').length) P.push(by('VR Challenge').length + ' VR Challenges (' + mes(by('VR Challenge')) + ')');
		if (by('Grassroots').length) P.push(yJ(by('Grassroots')));
		if (by('PBL').length) P.push(yJ(by('PBL')));
		if (by('Limitless').length) P.push(by('Limitless').length + ' torneos online de Limitless con 64 jugadores o más (' + mes(by('Limitless')) + ')');
		return (
			'Datos: Top 32 de ' + yJ(P) + '.' +
			(M.gc2.length ? ' Global Challenge II: Top 150 recopilado por liberty-note.com con los equipos que publicaron los jugadores.' : '') +
			(M.reg === 'mdl'
				? ' Listas, récords y rondas de play.limitlesstcg.com (sin stat points); va aparte del circuito oficial. Stat points de los 30 equipos de referencia de la planilla de Hibiki (@openvgcengine)' + (M.ladder.length ? ' y de la ladder in-game (Munch Stats, datos leídos del juego; junta las formas de cada especie y se separan por la inversión)' : '') + '. Cada equipo cae en una sola familia por un árbol de reglas. Actualizado al '
				: ' Sets leídos de VR Pastes; matchups y conversión del campo completo de los regionales y el LAIC en pokedata.ovh (listas abiertas y emparejamientos, sin stat points); win rate de piezas también con el campo de VR y ESM (circuit.victoryroad.pro, esm.victoryroad.pro). Cada equipo cae en una sola familia por un árbol de reglas (Gengar con Perish Song, Psyspam, lluvia, Torkoal, arena, Charizard según su compañero, y después por mega); stat points de pastes de torneo de las últimas 4 semanas (VGCPastes y equipos de referencia) y de la ladder in-game (pokemon-zone, temporada 7). Sprites: iconos de Pokémon Champions vía PokeAPI. Actualizado al ') +
			fmtDate(M.REF) + ' de ' + M.REF.slice(0, 4) + '.'
		);
	})();

	/* ---------- orbe (sprite de la mega más usada sobre un degradado tramado) ---------- */
	let orb = $state<HTMLCanvasElement>();
	function pintarOrbe() {
		if (!orb) return;
		const x = orb.getContext('2d')!, N = orb.width, B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
		const css = getComputedStyle(document.documentElement);
		const hex = (h: string) => {
			h = h.trim().replace('#', '');
			return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
		};
		const A = hex(css.getPropertyValue('--accent')), P = hex(css.getPropertyValue('--panel-2')), S = hex(css.getPropertyValue('--sun'));
		for (let i = 0; i < N; i++)
			for (let j = 0; j < N; j++) {
				const dx = (i - N * 0.38) / N, dy = (j - N * 0.3) / N, r = Math.sqrt(dx * dx + dy * dy);
				const t = Math.max(0, Math.min(1, 1 - r * 1.5)), th = B[j % 4][i % 4] / 16;
				const c = t > th + 0.35 ? S : t > th ? A : P;
				x.fillStyle = 'rgb(' + c.join(',') + ')';
				x.fillRect(i, j, 1, 1);
			}
	}

	/* ---------- tema claro / oscuro (por defecto el del sistema; se recuerda) ---------- */
	const KT = 'vgc-mc-tema';
	let tema = $state<'light' | 'dark'>('dark');
	const temaActual = () => (document.documentElement.dataset.theme as 'light' | 'dark') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
	const cambiarTema = () => {
		const t = temaActual() === 'light' ? 'dark' : 'light';
		try {
			localStorage.setItem(KT, t);
		} catch {
			/* nada */
		}
		document.documentElement.dataset.theme = t;
		tema = t;
		pintarOrbe();
	};

	/* ---------- pestañas ---------- */
	let tabsEl = $state<HTMLElement>(), flechaL = $state(true), flechaR = $state(true), pegada = $state(false), tabbar = $state<HTMLElement>();
	const flechas = () => {
		if (!tabsEl) return;
		const max = tabsEl.scrollWidth - tabsEl.clientWidth;
		flechaL = tabsEl.scrollLeft <= 4;
		flechaR = tabsEl.scrollLeft >= max - 4;
	};
	const G = $derived(grupoDe(nav.cur));
	// la sección y su detalle salen de la ruta
	$effect.pre(() => desdeRuta(page.params.ruta ?? ''));
	$effect(() => {
		document.body.classList.toggle('home', nav.cur === 'resumen');
		setTimeout(flechas, 0);
	});
	const rueda = (e: WheelEvent) => {
		if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && tabsEl && tabsEl.scrollWidth > tabsEl.clientWidth) {
			tabsEl.scrollLeft += e.deltaY;
			e.preventDefault();
		}
	};
	const teclas = (e: KeyboardEvent) => {
		if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
		const bs = [...tabsEl!.querySelectorAll('button')];
		const i = bs.indexOf(document.activeElement as HTMLButtonElement);
		if (i < 0) return;
		const n = bs[(i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length];
		n.focus();
		n.click();
		e.preventDefault();
	};

	onMount(() => {
		tema = temaActual();
		// como en la app vieja: abrir una ficha de equipo desde fuera (pruebas y consola)
		(window as unknown as { openTeam: (t: string) => void }).openTeam = (t) => (dlg.equipo = { tid: t });
		pintarOrbe();
		if (M.periodo) document.body.classList.add('filtered');
		desdeHashViejo();
		const onHash = () => desdeHashViejo();
		addEventListener('hashchange', onHash);
		const onRes = () => flechas();
		addEventListener('resize', onRes);
		const onScroll = () => tabbar && (pegada = tabbar.getBoundingClientRect().top <= 0 && window.scrollY > 40);
		addEventListener('scroll', onScroll, { passive: true });
		onScroll();
		// rueda con passive:false (para poder frenar el scroll vertical)
		tabsEl?.addEventListener('wheel', rueda, { passive: false });

		// un sprite de Pokémon en cualquier sección lleva a su ficha
		const clicSprite = (e: MouseEvent) => {
			const im = (e.target as HTMLElement).closest('.pg img') as HTMLImageElement | null;
			if (!im || im.classList.contains('it') || !im.alt) return;
			if (im.closest('a,button,select,summary,label,#p-sets .focus,.dside,#mx,#r-mx,#mx-team')) return;
			if (pkKey(M, im.alt)) irPokemon(im.alt);
		};
		// botón "?" que muestra el párrafo siguiente (.qmx). Si el detalle repite la frase corta, la reemplaza
		// (el botón pasa al detalle para poder cerrarlo); si no, se muestran los dos.
		const clicQm = (e: MouseEvent) => {
			const b = (e.target as HTMLElement).closest('.qm');
			if (!b) return;
			const p = b.closest('p') as HTMLElement | null;
			if (!p) return;
			const abierto = p.classList.contains('qmx');
			const corto = (abierto ? p.previousElementSibling : p) as HTMLElement | null;
			const x = (abierto ? p : p.nextElementSibling) as HTMLElement | null;
			if (!corto || !x || !x.classList.contains('qmx')) return;
			const ini = (el: HTMLElement) => (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 9);
			const repite = ini(x) === ini(corto);
			x.hidden = abierto;
			if (repite) {
				corto.hidden = !abierto;
				(abierto ? corto : x).append(b);
			}
			b.setAttribute('aria-expanded', String(!abierto));
		};
		document.addEventListener('click', clicSprite);
		document.addEventListener('click', clicQm);
		// en pantallas táctiles, tocar algo con title muestra el texto unos segundos
		const tip = document.getElementById('tip')!;
		let tt: ReturnType<typeof setTimeout>;
		const ocultar = () => (tip.style.display = 'none');
		const clicTitle = (e: MouseEvent) => {
			const el = (e.target as HTMLElement).closest('[title]');
			if (!el || el.tagName === 'IMG' || el.closest('a,button,select,input,summary,.tabbar')) return;
			const t = el.getAttribute('title');
			if (!t) return;
			tip.style.display = 'block';
			tip.textContent = t;
			tip.style.left = Math.min(e.pageX + 12, document.body.clientWidth - 280) + 'px';
			tip.style.top = e.pageY + 14 + 'px';
			clearTimeout(tt);
			tt = setTimeout(ocultar, 4000);
		};
		const tactil = matchMedia('(hover: none)').matches;
		if (tactil) {
			document.addEventListener('click', clicTitle);
			addEventListener('scroll', ocultar, { passive: true });
		}
		return () => {
			removeEventListener('hashchange', onHash);
			removeEventListener('resize', onRes);
			removeEventListener('scroll', onScroll);
			document.removeEventListener('click', clicSprite);
			document.removeEventListener('click', clicQm);
			if (tactil) {
				document.removeEventListener('click', clicTitle);
				removeEventListener('scroll', ocultar);
			}
		};
	});

	const ICO = {
		light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
		dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
	};
</script>

<div class="wrap">
	<header class="hero">
		<div class="orb" aria-hidden="true"><canvas id="orb" width="33" height="33" bind:this={orb}></canvas><img id="orb-img" alt="" src={M.sprite(m0.mega)} /></div>
		<div class="min0">
			<div class="brand">VGC dobles · <span id="upd">Actualizado al {fmtDate(M.REF)}</span></div>
			<h1>Meta de Pokémon Champions</h1>
			<div class="regline"><span>Regulación</span><span class="regsel" aria-label="Regulación">{#each props.regs as r (r.id)}{#if r.id === M.reg}<span aria-current="page">{r.nombre}</span>{:else if r.href}<a href={r.href} data-sveltekit-reload>{r.nombre}</a>{:else}<span class="off" title="Todavía sin torneos" aria-label="{r.nombre} (todavía sin torneos)">{r.nombre}</span>{/if}{/each}</span></div>
			<p class="lede" id="lede"><strong>{nEv}</strong>{nEv === 1 ? ' torneo' : ' torneos'} · <strong>{M.E.length}</strong> equipos del Top 32 · <span class="nw">{desde === M.REF ? fmtDate(M.REF) : fmtDate(desde) + ' – ' + fmtDate(M.REF)}</span></p>
			<div class="perctl">{#if M.PERIODOS.oct || M.PERIODOS['2w']}<label for="f-per">Periodo</label><select id="f-per" value={M.periodo} onchange={cambiarPeriodo}><option value="">{todo}</option>{#if M.PERIODOS.oct}<option value="oct">Desde el {fmtDate(M.MID)}</option>{/if}{#if M.PERIODOS['2w']}<option value="2w">Últimos 2 fines de semana</option>{/if}</select>{:else}<span class="perfijo"><span class="k">Periodo</span> {todo}</span>{/if}<span class="perbadge" id="per-badge" hidden={!M.periodo}>{M.periodo ? 'Filtrado desde el ' + fmtDate(M.PCUT) + ' · ' + M.E.length + ' equipos' : ''}</span></div>
			<div class="gtools"><Buscador /><button type="button" class="ghelp" id="gl-btn" onclick={() => (dlg.glosario = true)}>Glosario</button><button type="button" class="themebtn" id="th-btn" aria-label="Cambiar tema" title={tema === 'light' ? 'Pasar a modo oscuro' : 'Pasar a modo claro'} onclick={cambiarTema}>{@html ICO[tema]}<span>{tema === 'light' ? 'Oscuro' : 'Claro'}</span></button></div>
		</div>
	</header>
	<div class="stats" id="stats">
		{#each [['Mega más usada', megaLabel(m0.mega).replace('Mega ', ''), pct0(m0.pct), m0.mega], ['Pokémon más usado', p0.pokemon, pct0(p0.pct), p0.pokemon]] as [k, v, s, n] (k)}
			<div class="stat">{#if n}<Sprite {n} />{/if}<div class="min0"><div class="k">{k}</div><div class="v">{v}<small>{s}</small></div></div></div>
		{/each}
	</div>

	<div class="tabbar" class:stuck={pegada} bind:this={tabbar}>
		<div class="tabrow">
			<button class="tabarrow l" id="tab-l" type="button" aria-label="Ver pestañas anteriores" hidden={flechaL} onclick={() => tabsEl?.scrollBy({ left: -tabsEl.clientWidth * 0.7 })}><span>‹</span></button>
			<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
			<nav class="tabs" id="tabs" role="tablist" aria-label="Secciones" bind:this={tabsEl} onscroll={flechas} onkeydown={teclas}>
				<!-- svelte-ignore a11y_role_supports_aria_props_implicit -->
				{#each GRUPOS as g (g.g)}<button data-group={g.g} aria-selected={G?.g === g.g} onclick={() => navegar(nav.ultima[g.g] || g.p[0][0])}>{g.lab}</button>{/each}
			</nav>
			<button class="tabarrow r" id="tab-r" type="button" aria-label="Ver más pestañas" hidden={flechaR} onclick={() => tabsEl?.scrollBy({ left: tabsEl.clientWidth * 0.7 })}><span>›</span></button>
		</div>
		<nav class="subtabs" id="subtabs" aria-label="Subsecciones" hidden={!G || G.p.length < 2}>
			<!-- svelte-ignore a11y_role_supports_aria_props_implicit -->
			{#if G && G.p.length > 1}{#each G.p as [pid, lab] (pid)}<button type="button" data-tab={pid} aria-selected={pid === nav.cur} onclick={() => navegar(pid)}>{lab}</button>{/each}{/if}
		</nav>
	</div>

	{#each SECCIONES as [id, C] (id)}
		<section class="pg" id="p-{id}" hidden={nav.cur !== id}>{#if nav.vistas[id]}<C />{/if}</section>
	{/each}

	<details class="footd"><summary>Fuentes de datos</summary><p class="foot" id="foot">{pie}</p></details>
</div>
<Dialogos />
<Glosario />
<div class="tip" id="tip"></div>
