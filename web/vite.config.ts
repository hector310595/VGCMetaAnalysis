import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// En GitHub Pages el sitio vive en /VGCMetaAnalysis; el workflow lo pasa en BASE_PATH. En local va en la raíz.
const base = (process.env.BASE_PATH ?? '') as '' | `/${string}`;

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.replaceAll('\\', '/').split('/').includes('node_modules') ? undefined : true
			},
			adapter: adapter({ pages: 'build', assets: 'build', strict: true }),
			paths: { base }
		})
	],
	// la app vieja (src/app.js, src/app.css, src/template.html) vive fuera de web/ mientras dura la migración
	server: { fs: { allow: ['..'] } }
});
