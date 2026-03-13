import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const fleets = sqliteTable('fleets', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  fleetCode: text('fleetCode', {length: 12}).unique().notNull(),
  shipName: text('shipName').notNull(),
  capacity: integer('capacity').notNull(),
  status: text('status', { enum: ['IDLE', 'AT_PORT', 'AT_SEA'] }).default('IDLE'),
});

export const charters = sqliteTable('charters', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  fleetCode: text('fleetCode', {length: 12}).unique().notNull(),
  shipmentId: text('shipmentId').notNull(),
  timestamp: text('timestamp').notNull(),
  ongoing: integer('ongoing', { mode: 'boolean' }).default(true),
});