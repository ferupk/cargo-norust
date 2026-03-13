#!/bin/bash

# Push database schema
echo "[1] Migrating database schema..."
bunx drizzle-kit push

# Seed table data
echo "[2] Seeding data..."
bun run src/db/seed.ts

# Start service
echo "[3] Starting service..."
bun run src/index.ts