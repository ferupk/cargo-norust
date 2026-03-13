import { sql } from "drizzle-orm";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const shipments = sqliteTable('shipments', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  clientName: text('clientName').notNull(),
  fleetCode: text('fleetCode', {length: 12}).notNull(),
  fleetData: text('fleetData', { mode: 'json' }).notNull(),
  cargoWeight: integer('cargoWeight').notNull(),
  timestamp: text('timestamp').default(sql`(CURRENT_TIMESTAMP)`),
  status: text('status', { enum: ['ON_HOLD', 'ON_ROUTE', 'ARRIVED'] }).default('ON_HOLD'),
});