import { fail, type Actions } from '@sveltejs/kit';
import { z } from 'zod';
import { prisma } from '$lib/server/prisma';
import type { PageServerLoad } from './$types';

const OrderSchema = z.array(z.string()).max(1000);

export const load: PageServerLoad = async () => {
	return {
		projects: await prisma.project.findMany({
			orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
			select: {
				id: true,
				slug: true,
				title: true,
				year: true,
				bannerImgUrl: true,
				featured: true,
				visible: true
			}
		})
	};
};

export const actions: Actions = {
	toggleVisibility: async ({ request }) => {
		const slug = String((await request.formData()).get('slug') ?? '');
		const project = await prisma.project.findUnique({ where: { slug }, select: { visible: true } });
		if (!project) return fail(404, { error: 'Project not found.' });

		await prisma.project.update({ where: { slug }, data: { visible: !project.visible } });
	},

	delete: async ({ request }) => {
		const slug = String((await request.formData()).get('slug') ?? '');
		const { count } = await prisma.project.deleteMany({ where: { slug } });
		if (count === 0) return fail(404, { error: 'Project not found.' });
	},

	/** Expects every project id, in the new order, as a JSON array. */
	reorder: async ({ request }) => {
		let raw: unknown;
		try {
			raw = JSON.parse(String((await request.formData()).get('order')));
		} catch {
			return fail(400, { error: 'Invalid order.' });
		}

		const order = OrderSchema.safeParse(raw);
		const existing = await prisma.project.findMany({ select: { id: true } });
		const ids = new Set(order.data);
		const complete = ids.size === existing.length && existing.every(({ id }) => ids.has(id));

		if (!order.success || order.data.length !== ids.size || !complete) {
			return fail(409, { error: 'The list of projects has changed. Reload the page.' });
		}

		await prisma.$transaction(
			order.data.map((id, position) => prisma.project.update({ where: { id }, data: { position } }))
		);
	}
};
