import { Movie } from '../models/Movie.js';
import { User } from '../models/User.js';
import { seedDatabase } from '../../scripts/seedMovieAndShg.js';

export async function ensureBootstrapData() {
  // Drop legacy mobile phone unique index if upgrading from older schema
  await User.collection.dropIndex('phone_1').catch(() => {});
  await User.deleteMany({ email: { $exists: false } }).catch(() => {});

  const movieExists = await Movie.exists({ slug: 'mission-shakti-ra-maa' });
  if (!movieExists) {
    console.info('[Bootstrap] Seeding initial movie metadata and 8 Odisha SHG showcase centers...');
    await seedDatabase();
  }
}
