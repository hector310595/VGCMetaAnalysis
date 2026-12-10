<script lang="ts">
	/* Página de error: rutas que no existen (GitHub Pages sirve 404.html y el router llega aquí). */
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
</script>

<svelte:head><title>Página no encontrada · Meta de Pokémon Champions</title><meta name="robots" content="noindex" /></svelte:head>

<main class="err404">
	<h1>{page.status === 404 ? 'Esta página no existe' : 'Algo salió mal'}</h1>
	<p class="note">{page.status === 404 ? 'Puede que el enlace esté mal escrito o que la sección haya cambiado de nombre.' : page.error?.message}</p>
	<p><a href={resolve('/')}>Ir al meta actual</a></p>
</main>

<style>
	.err404 { max-width: 560px; margin: 64px auto; padding: 0 16px; text-align: center; }
	.err404 h1 { font-size: 1.4rem; margin-bottom: 8px; }
</style>
