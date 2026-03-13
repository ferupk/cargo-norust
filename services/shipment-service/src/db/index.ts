import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from './schema';

const client = createClient({
    url: "file:./data/shipment_database.db",
});

export const db = drizzle(client, { schema });