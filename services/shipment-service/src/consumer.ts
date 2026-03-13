import amqplib from 'amqplib';
import { db } from './db';
import { shipments } from './db/schema';
import { eq } from 'drizzle-orm';

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672';
const EXCHANGE_NAME = 'norust.events';
const QUEUE_NAME = 'shipment-service.fleet-events';

export async function startConsumer() {
  const connection = await amqplib.connect(RABBITMQ_URL);
  const channel = await connection.createChannel();

  await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: true });
  await channel.assertQueue(QUEUE_NAME, { durable: true });
  await channel.bindQueue(QUEUE_NAME, EXCHANGE_NAME, 'fleet.*');

  console.log(`Shipment Service listening on queue: ${QUEUE_NAME}`);

  channel.consume(QUEUE_NAME, async (msg) => {
    if (!msg) return;

    try {
      const event = JSON.parse(msg.content.toString());
      console.log(`Received event: ${event.event}`, event.data);

      if (event.event === 'fleet.departed') {
        const { shipmentId } = event.data;

        await db.update(shipments).set({ status: 'ON_ROUTE' }).where(eq(shipments.id, shipmentId))

        console.log(`Shipment ID ${shipmentId} has departed`);
      }

      if (event.event === 'fleet.arrived') {
        const { shipmentId } = event.data;

        await db.update(shipments).set({ status: 'ARRIVED' }).where(eq(shipments.id, shipmentId))

        console.log(`Shipment ID ${shipmentId} has arrived`);
      }
      
      channel.ack(msg);
    } catch (error) {
      console.error('Error processing message:', error);
      channel.nack(msg, false, true);
    }
  });
}
