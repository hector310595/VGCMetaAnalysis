<script lang="ts">
	/*
	 * Carga los datos de la regulación (un JSON por sección y los sprites como archivos) y arma la página.
	 */
	import { onMount } from 'svelte';
	import { crearMeta, type Meta } from '#lib/meta/core.ts';
	import type { DatosCrudos, Periodo } from '#lib/meta/tipos.ts';
	import Pagina from '#lib/Pagina.svelte';
	import { asset, resolve } from '$app/paths';
	import { page } from '$app/state';
	import regs from '#lib/generated/regs.json';
	import { SITIO } from '#lib/rutas.ts';

	type Archivo = Parameters<typeof asset>[0];
	const archivo = (p: string) => asset(p as Archivo);

	let { reg, portada = false }: { reg: string; portada?: boolean } = $props();

	const nombre = $derived(regs.todas.find((r) => r.id === reg)?.nombre ?? reg);
	const fuentes = $derived(reg === 'mdl' ? 'torneos online de Limitless con 64 o más jugadores' : 'regionales, internacionales, VR Challenges y ESM Madrid');
	/** selector de regulación: enlace a las que tienen datos */
	const lista = $derived(
		regs.todas.map((r) => ({
			id: r.id,
			nombre: r.nombre,
			href: r.datos ? (r.id === regs.portada ? resolve('/') : resolve('/[reg=reg]/[...ruta]', { reg: r.id, ruta: '' })) : null
		}))
	);

	/** periodo elegido (se guarda por regulación) */
	const leerPeriodo = (r: string): Periodo => {
		let v = '';
		try {
			v = localStorage.getItem('vgc-' + r + '-periodo') || '';
		} catch {
			/* sin localStorage */
		}
		if (!v && (window.name || '').startsWith('periodo=')) v = window.name.slice(8);
		return v === 'oct' || v === '2w' ? v : '';
	};

	let error = $state('');
	let M = $state.raw<Meta | null>(null);

	onMount(async () => {
		try {
			/* ?v= cambia con el contenido: Pages guarda los JSON 10 minutos en el navegador */
			const pedir = (k: string) => fetch(archivo(`data/${reg}/${k}.json`) + '?v=' + ((regs.version as Record<string, string>)[`data/${reg}/${k}.json`] ?? '')).then((r) => {
				if (!r.ok) throw new Error(k + ': ' + r.status);
				return r.json();
			});
			const [spr, ...secs] = await Promise.all([pedir('sprites'), ...regs.secciones.map(pedir)]);
			const conBase = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, archivo(v)]));
			const D: Record<string, unknown> = { sprites: conBase(spr.sprites), items_spr: conBase(spr.items_spr) };
			regs.secciones.forEach((k, i) => (D[k] = secs[i]));
			M = crearMeta(D as DatosCrudos, reg, leerPeriodo(reg));
		} catch (e) {
			console.error(e);
			error = 'No se pudieron cargar los datos. Recarga la página.';
		}
	});
</script>

<svelte:head>
	<title>Meta de Pokémon Champions · {nombre}</title>
	<meta name="description" content="Meta de la Regulación {nombre} de Pokémon Champions: familias, matchups, sets, stat points y tendencias del Top 32 de {fuentes}." />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="Meta de Pokémon Champions · Regulación {nombre}" />
	<meta property="og:description" content="Familias, matchups, sets, stat points y tendencias del Top 32 de {fuentes}." />
	<meta property="og:image" content="https://raw.githubusercontent.com/hector310595/VGCMetaAnalysis/main/og.png" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta property="og:url" content={SITIO + page.url.pathname} />
	{#if !portada}<link rel="canonical" href={SITIO + page.url.pathname} />{/if}
</svelte:head>

{#if error}<p class="note" style="text-align:center;margin:24px">{error}</p>
{:else if M}<Pagina {M} regs={lista} />
{:else}<p class="note" style="text-align:center;margin:24px">Cargando…</p>{/if}
