#!/bin/bash

# Push database schema
echo "[1] Migrating database schema..."
bunx drizzle-kit push

# Start service
echo "[2] Starting service..."
bun run src/index.ts