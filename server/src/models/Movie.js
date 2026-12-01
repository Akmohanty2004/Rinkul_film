import mongoose from 'mongoose';

const movieSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    titles: {
      or: { type: String, required: true },
      hi: { type: String, required: true },
      en: { type: String, required: true },
    },
    tagline: {
      or: String,
      hi: String,
      en: String,
    },
    genre: { type: String, default: 'Docu-Drama' },
    runtimeMinutes: { type: Number, default: 132 },
    runtimeSeconds: { type: Number, default: 7920 },
    individualPriceInr: { type: Number, default: 10 },
    shgGroupPriceInr: { type: Number, default: 100 },
    trailerYoutubeId: { type: String, required: true },
    posterUrl: { type: String, required: true },
    privateStreamSlug: { type: String, required: true },
    communityGoalTarget: { type: Number, default: 1500000 },
    communityGoalCurrent: { type: Number, default: 1230000 },
    cast: [
      {
        initial: String,
        nameOr: String,
        nameEn: String,
        roleOr: String,
        roleHi: String,
        roleEn: String,
      },
    ],
    crew: [
      {
        labelOr: String,
        labelHi: String,
        labelEn: String,
        value: String,
      },
    ],
    storyChapters: [
      {
        step: String,
        icon: String,
        titleOr: String,
        titleHi: String,
        titleEn: String,
        bodyOr: String,
        bodyHi: String,
        bodyEn: String,
      },
    ],
    whyWatch: [
      {
        icon: String,
        titleOr: String,
        titleHi: String,
        titleEn: String,
        bodyOr: String,
        bodyHi: String,
        bodyEn: String,
      },
    ],
  },
  { timestamps: true }
);

export const Movie = mongoose.models.Movie || mongoose.model('Movie', movieSchema);
