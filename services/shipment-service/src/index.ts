import { Elysia, t } from 'elysia';
import { cors } from '@elysiajs/cors';
import { db } from './db';
import { shipments } from './db/schema';
import { eq } from 'drizzle-orm';
import { startConsumer } from './consumer';

const FLEET_SERVICE_URL = process.env.FLEET_SERVICE_URL || 'http://localhost:3001';

interface Fleet {
  shipName: string;
  capacity: number;
  inService: boolean;
}

const app = new Elysia()
  .use(cors())
  .get('/api/shipments', async () => db.select().from(shipments))
  .post('/api/shipments', async ({ body }) => {
    // Fleet retrieval and validation
    const fleetResponse = await fetch(`${FLEET_SERVICE_URL}/api/fleets/${body.fleetCode}`);
    if (!fleetResponse.ok) {
      return new Response(JSON.stringify({ error: `Fleet of code ${body.fleetCode} not found` }), { status: 404 });
    }
    const fleet = await fleetResponse.json() as Fleet;

    if (fleet.inService) {
      return new Response(JSON.stringify({ error: `Fleet of code ${body.fleetCode} is currently in service` }), { status: 422 });
    }
    if (fleet.capacity < body.cargoWeight) {
      return new Response(JSON.stringify({ error: `Cargo weight exceeds fleet capacity` }), { status: 422 });
    }

    // Fleet chartering
    const [shipment] = await db.insert(shipments).values({
      clientName: body.clientName,
      fleetCode: body.fleetCode,
      fleetData: {
        shipName: fleet.shipName,
        capacity: fleet.capacity,
      },
      cargoWeight: body.cargoWeight,
    }).returning();
    if (!shipment) {
      return new Response(JSON.stringify({ error: 'Failed to create shipment' }), { status: 500 });
    }

    const charterResponse = await fetch(`${FLEET_SERVICE_URL}/api/fleets/charter`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fleetCode: body.fleetCode,
        shipmentId: shipment.id,
        timestamp: shipment.timestamp,
      }),
    });
    if (!charterResponse.ok) {
      db.delete(shipments).where(eq(shipments.id, shipment.id));
      return charterResponse;
    }
    
    return new Response(JSON.stringify(shipment), { status: 201 });
  }, {
    body: t.Object({
      clientName: t.String(),
      fleetCode: t.String(),
      cargoWeight: t.Integer(),
    }),
  })
  .get('/health', () => ({ status: 'ok', service: 'shipment-service' }))
  .listen(3002);

startConsumer().catch(console.error);

console.log(`Shipment Service running on port ${app.server?.port}`);
