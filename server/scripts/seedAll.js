import { env } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { generateEncryptedHls } from './encodeHlsSample.js';
import { seedDatabase } from './seedMovieAndShg.js';

async function main() {
  console.info('[1/2] Generating AES-128 encrypted HLS sample inside server/storage/private/...');
  const hls = await generateEncryptedHls();
  console.info(`[1/2] Encrypted HLS ready at ${hls.targetDir}`);

  console.info('[2/2] Seeding Mission Shakti ra Maa metadata and Odisha SHG showcase groups...');
  await connectDb(env.mongodbUri);
  await seedDatabase();
  await disconnectDb();
  console.info('[2/2] Database seeding completed successfully.');
}

main().catch((err) => {
  console.error('[SeedAll Failed]', err);
  process.exit(1);
});
