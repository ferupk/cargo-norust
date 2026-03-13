import { Elysia, t } from 'elysia';
import { cors } from '@elysiajs/cors';
import { db } from './db';
import { charters, fleets } from './db/schema';
import { eq, and } from 'drizzle-orm';
import { publishEvent } from './events';

const app = new Elysia()
  .use(cors())
  .get('/api/fleets', async () => db.select().from(fleets))
  .get('/api/fleets/:fleetCode', async ({ params }) => {
		const results = await db.select().from(fleets).where(eq(fleets.fleetCode, params.fleetCode));
		if (!results[0]) {
			return new Response(JSON.stringify({ error: `Fleet of code ${params.fleetCode} not found` }), { status: 404 });
		}
		return results[0];
	})
	.get('/api/charters', async () => db.select().from(charters))
	.post('/api/fleets/charter', async ({ body }) => {
		// Fleet retrieval and validation
    const results = await db.select().from(fleets).where(eq(fleets.fleetCode, body.fleetCode));
		if (!results[0]) {
			return new Response(JSON.stringify({ error: `Fleet of code ${body.fleetCode} not found` }), { status: 404 });
		}
		const fleet = results[0];

		if (fleet.status != 'IDLE') {
			return new Response(JSON.stringify({ error: `Fleet of code ${body.fleetCode} is currently in service` }), { status: 422 });
		}

		// Charter creation
		const [charter] = await db.insert(charters).values({
      fleetCode: body.fleetCode,
			shipmentId: body.shipmentId,
			timestamp: body.timestamp,
    }).returning();
		if (!charter) {
      return new Response(JSON.stringify({ error: 'Failed to create fleet charter' }), { status: 500 });
    }

		// Update fleet data
		await db.update(fleets).set({ status: 'AT_PORT' }).where(eq(fleets.id, fleet.id));

    return new Response(JSON.stringify(charter), { status: 201 });
  }, {
    body: t.Object({
      fleetCode: t.String(),
      shipmentId: t.String({ format: 'uuid' }),
      timestamp: t.String(),
    }),
  })
	.patch('/api/fleets/depart/:fleetCode', async ({ params }) => {
		// Fleet validation
    const fleetResults = await db.select().from(fleets).where(eq(fleets.fleetCode, params.fleetCode));
    if (!fleetResults[0]) {
      return new Response(JSON.stringify({ error: `Fleet of code ${params.fleetCode} not found` }), { status: 404 });
    }
    const fleet = fleetResults[0];

		if (fleet.status == 'IDLE') {
			return new Response(JSON.stringify({ error: `Fleet of code ${params.fleetCode} is not in service` }), { status: 422 });
		}
		if (fleet.status == 'AT_SEA') {
			return new Response(JSON.stringify({ error: `Fleet of code ${params.fleetCode} already` }), { status: 422 });
		}

		// Charter validation
		const charterResults = await db.select().from(charters).where(
																																	and(
																																		eq(charters.fleetCode, params.fleetCode),
																																		eq(charters.ongoing, true)
																																	)
																																);
    if (!charterResults[0]) {
      return new Response(JSON.stringify({ error: `Ongoing charter not found` }), { status: 404 });
    }
    const charter = charterResults[0];

		await db.update(fleets).set({ status: 'AT_SEA' }).where(eq(fleets.id, fleet.id))

		await publishEvent('fleet.departed', {
      shipmentId: charter.shipmentId,
    });

		return new Response(JSON.stringify({ message: `Fleet of code ${params.fleetCode} is departing` }), { status: 200 });
  })
	.patch('/api/fleets/arrive/:fleetCode', async ({ params }) => {
		// Fleet validation
    const fleetResults = await db.select().from(fleets).where(eq(fleets.fleetCode, params.fleetCode));
    if (!fleetResults[0]) {
      return new Response(JSON.stringify({ error: `Fleet of code ${params.fleetCode} not found` }), { status: 404 });
    }
    const fleet = fleetResults[0];

		if (fleet.status == 'IDLE') {
			return new Response(JSON.stringify({ error: `Fleet of code ${params.fleetCode} is not in service` }), { status: 422 });
		}
		if (fleet.status == 'AT_PORT') {
			return new Response(JSON.stringify({ error: `Fleet of code ${params.fleetCode} has not departed` }), { status: 422 });
		}

		// Charter validation
		const charterResults = await db.select().from(charters).where(
																																	and(
																																		eq(charters.fleetCode, params.fleetCode),
																																		eq(charters.ongoing, true)
																																	)
																																);
    if (!charterResults[0]) {
      return new Response(JSON.stringify({ error: `Ongoing charter not found` }), { status: 404 });
    }
    const charter = charterResults[0];

		await db.update(charters).set({ ongoing: false }).where(eq(charters.id, charter.id))
		await db.update(fleets).set({ status: 'IDLE' }).where(eq(fleets.id, fleet.id))

		await publishEvent('fleet.arrived', {
      shipmentId: charter.shipmentId,
    });

		return new Response(JSON.stringify({ message: `Fleet of code ${params.fleetCode} is arriving` }), { status: 200 });
  })
  .get('/health', () => ({ status: 'ok', service: 'shipment-service' }))
  .listen(3001);

console.log(`Fleet Service running on port ${app.server?.port}`);
