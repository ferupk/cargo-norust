import { db } from './index';
import { fleets } from './schema';

const seedData = [
  {
    fleetCode: 'NORS-CVR-675',
    shipName: 'Cavalier Gate',
    capacity: 12000,
  },
  {
    fleetCode: 'NORS-RVS-124',
    shipName: 'Revision Third',
    capacity: 5000,
  },
  {
    fleetCode: 'NORS-WDF-053',
    shipName: 'Wave Defiant',
    capacity: 8400,
  },
  {
    fleetCode: 'NORS-SKP-999',
    shipName: 'Skipper Cross',
    capacity: 1500,
  },
]

async function seed() {
  console.log('Seeding company fleet...');
  await db.insert(fleets).values(seedData);
  console.log(`Seeded ${seedData.length} ships.`);
  process.exit(0);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
