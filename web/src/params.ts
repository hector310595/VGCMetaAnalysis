import { defineParams } from '@sveltejs/kit/params';
import regs from './lib/generated/regs.json' with { type: 'json' };

export const params = defineParams({
	/** solo las regulaciones que ya tienen datos */
	reg: (p: string) => (regs.todas.some((r) => r.id === p && r.datos) ? p : undefined)
});
