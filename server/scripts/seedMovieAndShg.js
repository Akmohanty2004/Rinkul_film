import { env } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { Movie } from '../src/models/Movie.js';
import { ShgBooking } from '../src/models/ShgBooking.js';

export const CANONICAL_MOVIE_DATA = {
  slug: 'mission-shakti-ra-maa',
  titles: {
    or: 'ମିଶନ୍ ଶକ୍ତି ର ମା',
    hi: 'मिशन शक्ति की माँ',
    en: 'Mission Shakti ra Maa',
  },
  tagline: {
    or: 'ଗାଁର ମାଆମାନଙ୍କ ନିଜ କାହାଣୀ — ଗରିବରୁ ସ୍ବାବଲମ୍ବୀ, ବେବଶରୁ ଶକ୍ତି ପର୍ଯ୍ୟନ୍ତ',
    hi: 'गाँव की माताओं की अपनी कहानी — बेबसी से आत्मनिर्भरता तक',
    en: 'The true-spirited story of Odisha’s village mothers — from struggle to self-reliance',
  },
  genre: 'Docu-Drama',
  runtimeMinutes: 132,
  runtimeSeconds: 7920,
  individualPriceInr: 10,
  shgGroupPriceInr: 100,
  trailerYoutubeId: 'uheYhjOlJkw',
  posterUrl: '/assets/mission-shakti-ra-maa-poster.jpg',
  privateStreamSlug: 'mission-shakti-ra-maa',
  communityGoalTarget: 1500000,
  communityGoalCurrent: 1230000,
  cast: [
    {
      initial: 'A',
      nameOr: 'ଆଶ୍ରୁମୋଚନ ମହାନ୍ତି',
      nameEn: 'Ashrumochan Mohanty',
      roleOr: 'ମୁଖ୍ୟ କଳାକାର',
      roleHi: 'मुख्य कलाकार',
      roleEn: 'Lead Cast',
    },
    {
      initial: 'B',
      nameOr: 'ବ୍ରଜ ସିଂହ',
      nameEn: 'Brajo Singh',
      roleOr: 'ମୁଖ୍ୟ କଳାକାର',
      roleHi: 'मुख्य कलाकार',
      roleEn: 'Lead Cast',
    },
    {
      initial: 'I',
      nameOr: 'ଇଶା ବେବର୍ତ୍ତା',
      nameEn: 'Isha Bebarta',
      roleOr: 'ମୁଖ୍ୟ କଳାକାର',
      roleHi: 'मुख्य कलाकार',
      roleEn: 'Lead Cast',
    },
    {
      initial: 'M',
      nameOr: 'ମୁନ୍ନା ମୋଦି',
      nameEn: 'Munna Modi',
      roleOr: 'ମୁଖ୍ୟ କଳାକାର',
      roleHi: 'मुख्य कलाकार',
      roleEn: 'Lead Cast',
    },
    {
      initial: 'C',
      nameOr: 'ଚକ୍ରଧର ହେମ୍ବ୍ରମ୍',
      nameEn: 'Chakradhar Hembram',
      roleOr: 'ମୁଖ୍ୟ କଳାକାର',
      roleHi: 'मुख्य कलाकार',
      roleEn: 'Lead Cast',
    },
    {
      initial: 'R',
      nameOr: 'ରାଣୀ ଦେଓଗମ୍',
      nameEn: 'Rani Deogam',
      roleOr: 'ମୁଖ୍ୟ କଳାକାର',
      roleHi: 'मुख्य कलाकार',
      roleEn: 'Lead Cast',
    },
  ],
  crew: [
    {
      labelOr: 'ପ୍ରଯୋଜକ',
      labelHi: 'निर्माता',
      labelEn: 'Producer',
      value: 'Anju Mohanta & Team (ଅଞ୍ଜୁ ମହାନ୍ତ)',
    },
    {
      labelOr: 'କାହାଣୀ / ସଂଳାପ / ଗୀତ / ନିର୍ଦ୍ଦେଶନା',
      labelHi: 'कहानी / संवाद / गीत / निर्देशन',
      labelEn: 'Story, Dialogue, Lyrics, Screenplay & Direction',
      value: 'Nirmal Mohanta (ନିର୍ମଳ ମହାନ୍ତ)',
    },
    {
      labelOr: 'ସହଯୋଗୀ ନିର୍ଦ୍ଦେଶକ',
      labelHi: 'एसोसिएट डायरेक्टर',
      labelEn: 'Associate Director',
      value: 'Suresh Das',
    },
    {
      labelOr: 'ସହ ନିର୍ଦ୍ଦେଶକ',
      labelHi: 'सहायक निर्देशक',
      labelEn: 'Assistant Director',
      value: 'Prem Kumar Mahanta (ପ୍ରେମ୍ କୁମାର ମହାନ୍ତ)',
    },
    {
      labelOr: 'ଡି.ଓ.ପି (କ୍ୟାମେରା)',
      labelHi: 'डी.ओ.पी (सिनेमैटोग्राफी)',
      labelEn: 'D.O.P',
      value: 'Nityananda Sahoo & Solmon Das',
    },
    {
      labelOr: 'ସଙ୍ଗୀତ',
      labelHi: 'संगीत',
      labelEn: 'Music',
      value: 'Shantunu Mallick (ଶାନ୍ତନୁ ମଲ୍ଲିକ)',
    },
    {
      labelOr: 'ଏଡିଟର୍ / ଡ୍ରୋନ୍',
      labelHi: 'एडिटर / ड्रोन',
      labelEn: 'Editor & Drone',
      value: 'Munna Modi (Editor) • Sarthak (Drone)',
    },
    {
      labelOr: 'କଳା / ମେକଅପ୍ / ପୋଷାକ / ଡିଆଇ',
      labelHi: 'आर्ट / मेकअप / कॉस्ट्यूम / डीआई',
      labelEn: 'Art, Makeup, Costume & Color',
      value:
        'Art: Prem Kumar & Rajani Ranjan • Makeup: Pitabas & China Dash • Costume: Pravat • DI: Rajesh • Colorist: Asutosh Mohanty',
    },
  ],
  storyChapters: [
    {
      step: '01',
      icon: '🌾',
      titleOr: 'ଗାଁର ଝିଅ',
      titleHi: 'गाँव की बेटी',
      titleEn: 'Daughter of the Village',
      bodyOr:
        'ଗୋଟେ ଗରିବ ଆଦିବାସୀ ଗାଁରେ ଜଣେ ଦିବ୍ୟାଙ୍ଗ ମହିଳା ରହନ୍ତି। ଚାଲିବାରେ କଷ୍ଟ, ଲୋକଙ୍କ ଦୟା, ଘରେ ଗରିବୀ — ତଥାପି ତାଙ୍କ ଆଖିରେ ବଡ଼ ସ୍ବପ୍ନ। ସେ ହାର ମାନନ୍ତି ନାହିଁ।',
      bodyHi:
        'एक गरीब आदिवासी गाँव में एक दिव्यांग महिला रहती हैं। चलने में कठिनाई, गरीबी और समाज की दया — फिर भी उनकी आँखों में बड़ा सपना है। वह हार नहीं मानतीं।',
      bodyEn:
        'In a humble tribal village lives a differently-abled woman facing hardship and poverty—yet carrying fierce determination and big dreams in her eyes.',
    },
    {
      step: '02',
      icon: '🤱',
      titleOr: 'ମାଆର ଆଶୀର୍ବାଦ',
      titleHi: 'माँ का आशीर्वाद',
      titleEn: "A Mother's Blessing",
      bodyOr:
        'ମାଆ କହନ୍ତି — “ତୁ ଦିବ୍ୟାଙ୍ଗ ନୁହେଁ, ତୁ ଦିବ୍ୟ ଶକ୍ତି।” ମାଆର ସାହସ ହିଁ ତାଙ୍କର ସବୁଠୁ ବଡ଼ ଶକ୍ତି ହୋଇଯାଏ।',
      bodyHi:
        'माँ कहती हैं — “तू दिव्यांग नहीं, तू दिव्य शक्ति है।” माँ का यही हौसला उनकी सबसे बड़ी ताकत बन जाता है।',
      bodyEn:
        'Her mother whispers—“You are not disabled, you are Divine Shakti.” That maternal courage becomes her unbreakable strength.',
    },
    {
      step: '03',
      icon: '✨',
      titleOr: 'ମିଶନ୍ ଶକ୍ତିର ଆଲୋକ',
      titleHi: 'मिशन शक्ति का उजाला',
      titleEn: 'Light of Mission Shakti',
      bodyOr:
        'ତା’ପରେ ଆସେ ମିଶନ୍ ଶକ୍ତି ଯୋଜନା। SHG ଗ୍ରୁପ୍ରେ ଯୋଡ଼ି ହୁଅନ୍ତି, ଟ୍ରେନିଂ ନିଅନ୍ତି, ସିଲାଇ, ଚାଷ, ଛୋଟ ବ୍ୟବସାୟ ଶିଖନ୍ତି। ପ୍ରଥମ ଥର ନିଜ ହାତରେ ଟଙ୍କା ରୋଜଗାର କରନ୍ତି। ଯେଉଁ ଗାଁ ଲୋକେ ତାଙ୍କୁ ବୋଝ ଭାବୁଥିଲେ, ଏବେ ସମ୍ମାନ ଦେବାକୁ ଲାଗନ୍ତି।',
      bodyHi:
        'फिर जीवन में मिशन शक्ति योजना का उजाला आता है। वह SHG समूह से जुड़ती हैं, सिलाई, खेती और छोटे व्यवसाय की ट्रेनिंग लेती हैं। पहली बार खुद की कमाई से पूरा गाँव उन्हें सम्मान से देखता है।',
      bodyEn:
        'Then arrives Mission Shakti. Joining an SHG group, she learns tailoring, farming, and micro-enterprise—earning her first independent income and earning the village’s deep respect.',
    },
    {
      step: '04',
      icon: '🌺',
      titleOr: 'ସ୍ବପ୍ନ ପୂରଣ',
      titleHi: 'सपने पूरे हुए',
      titleEn: 'Dreams Fulfilled',
      bodyOr:
        'ଆଜି ସେ ନିଜେ ସ୍ବାବଲମ୍ବୀ। ଆଉ ମହିଳାମାନଙ୍କୁ ବି ଶିଖାଉଛନ୍ତି। ତାଙ୍କ ସ୍ବପ୍ନ ପୂରଣ ହୋଇଛି — ଗରିବରୁ ସ୍ବାବଲମ୍ବୀ, ବେବଶରୁ ଶକ୍ତି ପର୍ଯ୍ୟନ୍ତ। ଏ କାହାଣୀ ଓଡ଼ିଶାର 15 ଲକ୍ଷ ମିଶନ୍ ଶକ୍ତି ମାଆଙ୍କର।',
      bodyHi:
        'आज वह खुद आत्मनिर्भर हैं और अन्य महिलाओं को भी राह दिखा रही हैं। यह कहानी किसी एक महिला की नहीं, बल्कि ओडिशा की 15 लाख मिशन शक्ति माताओं की है।',
      bodyEn:
        'Today she stands self-reliant and mentors other village women. From helplessness to strength—this is the story of 15 lakh Mission Shakti mothers of Odisha.',
    },
  ],
  whyWatch: [
    {
      icon: '❤️',
      titleOr: 'ଆପଣଙ୍କ ନିଜ କାହାଣୀ',
      titleHi: 'आपकी अपनी कहानी',
      titleEn: 'Your Own Story',
      bodyOr:
        'ଏହା ଆମ ଗାଁ, ଆମ ମାଆ, ଆମ ଝିଅଙ୍କ କାହାଣୀ। ପ୍ରତି ଦୃଶ୍ୟରେ ଆପଣ ନିଜକୁ ଦେଖିବେ।',
      bodyHi: 'यह हमारे गाँव, हमारी माँ और बेटियों की कहानी है। हर दृश्य में आप अपनों को देखेंगे।',
      bodyEn: 'A heartfelt reflection of our villages, mothers, and daughters in every frame.',
    },
    {
      icon: '🌱',
      titleOr: 'ମିଶନ୍ ଶକ୍ତିରୁ ଶିଖିବା',
      titleHi: 'मिशन शक्ति से सीख',
      titleEn: 'Learn from Mission Shakti',
      bodyOr:
        'SHG, ଟ୍ରେନିଂ ଆଉ ଛୋଟ ବ୍ୟବସାୟ — କେମିତି ଗୋଟେ ଯୋଜନା ଜୀବନ ବଦଳାଇ ଦିଏ, ଏହା ଦେଖିବେ।',
      bodyHi: 'SHG, प्रशिक्षण और छोटा व्यवसाय — कैसे एक पहल जीवन बदल देती है, यह देखें।',
      bodyEn: 'Witness how SHG solidarity, skill training, and micro-business transform families.',
    },
    {
      icon: '👩👧',
      titleOr: 'ଝିଅ / ମାଆଙ୍କୁ ପ୍ରେରଣା',
      titleHi: 'बेटी और माँ को प्रेरणा',
      titleEn: 'Inspiration for Mothers & Daughters',
      bodyOr:
        'ଏହି ଫିଲ୍ମ ଝିଅମାନଙ୍କୁ ସାହସ ଆଉ ମାଆମାନଙ୍କୁ ଗର୍ବ ଦେବ। ଏକାଠି ବସି ଦେଖନ୍ତୁ।',
      bodyHi: 'यह फिल्म बेटियों को साहस और माताओं को गर्व देगी। परिवार के साथ देखें।',
      bodyEn: 'Gives courage to daughters and pride to mothers—made to watch together.',
    },
  ],
};

export const SHOWCASE_SHG_CENTERS = [
  {
    groupName: 'Maa Tarini SHG',
    village: 'Remuna',
    block: 'Remuna',
    district: 'Balasore',
    womenCount: 12,
    seatsAvailable: 18,
    showDate: '28 Feb',
    scheduleText: 'Saturday • 6:00 PM',
    venue: 'Panchayat Ghar',
    statusTag: 'OPEN',
    isShowcase: true,
    paymentStatus: 'SHOWCASE',
  },
  {
    groupName: 'Maa Durga SHG',
    village: 'Baripada Sadar',
    block: 'Baripada',
    district: 'Mayurbhanj',
    womenCount: 15,
    seatsAvailable: 9,
    showDate: '01 Mar',
    scheduleText: 'Sunday • 5:30 PM',
    venue: 'Gaon School',
    statusTag: 'FILLING_FAST',
    isShowcase: true,
    paymentStatus: 'SHOWCASE',
  },
  {
    groupName: 'Jai Maa Laxmi SHG',
    village: 'Anandapur',
    block: 'Anandapur',
    district: 'Keonjhar',
    womenCount: 12,
    seatsAvailable: 24,
    showDate: '02 Mar',
    scheduleText: 'Monday • 6:00 PM',
    venue: 'Panchayat Ghar',
    statusTag: 'OPEN',
    isShowcase: true,
    paymentStatus: 'SHOWCASE',
  },
  {
    groupName: 'Maa Samaleswari SHG',
    village: 'Rourkela Gramin',
    block: 'Bisra',
    district: 'Sundargarh',
    womenCount: 20,
    seatsAvailable: 12,
    showDate: '03 Mar',
    scheduleText: 'Tuesday • 6:30 PM',
    venue: 'Community Hall',
    statusTag: 'FILLING_FAST',
    isShowcase: true,
    paymentStatus: 'SHOWCASE',
  },
  {
    groupName: 'Maa Majhighariani SHG',
    village: 'Jeypore',
    block: 'Jeypore',
    district: 'Koraput',
    womenCount: 14,
    seatsAvailable: 20,
    showDate: '05 Mar',
    scheduleText: 'Thursday • 5:00 PM',
    venue: 'Gaon School',
    statusTag: 'OPEN',
    isShowcase: true,
    paymentStatus: 'SHOWCASE',
  },
  {
    groupName: 'Maa Bhairavi SHG',
    village: 'Berhampur Gramin',
    block: 'Kukudakhandi',
    district: 'Ganjam',
    womenCount: 18,
    seatsAvailable: 7,
    showDate: '06 Mar',
    scheduleText: 'Friday • 6:00 PM',
    venue: 'Mandir Prangan',
    statusTag: 'FILLING_FAST',
    isShowcase: true,
    paymentStatus: 'SHOWCASE',
  },
  {
    groupName: 'Maa Cuttack Chandi SHG',
    village: 'Banki',
    block: 'Banki',
    district: 'Cuttack',
    womenCount: 12,
    seatsAvailable: 22,
    showDate: '07 Mar',
    scheduleText: 'Saturday • 6:00 PM',
    venue: 'Panchayat Ghar',
    statusTag: 'OPEN',
    isShowcase: true,
    paymentStatus: 'SHOWCASE',
  },
  {
    groupName: 'Maa Ghanteswari SHG',
    village: 'Kuchinda',
    block: 'Kuchinda',
    district: 'Sambalpur',
    womenCount: 16,
    seatsAvailable: 15,
    showDate: '08 Mar',
    scheduleText: 'Sunday • 5:30 PM',
    venue: 'Gaon School',
    statusTag: 'OPEN',
    isShowcase: true,
    paymentStatus: 'SHOWCASE',
  },
];

export async function seedDatabase() {
  await Movie.findOneAndUpdate(
    { slug: CANONICAL_MOVIE_DATA.slug },
    { $set: CANONICAL_MOVIE_DATA },
    { upsert: true, new: true }
  );

  for (const center of SHOWCASE_SHG_CENTERS) {
    await ShgBooking.findOneAndUpdate(
      { groupName: center.groupName, district: center.district, isShowcase: true },
      { $set: center },
      { upsert: true, new: true }
    );
  }
}

if (process.argv[1] && process.argv[1].endsWith('seedMovieAndShg.js')) {
  connectDb(env.mongodbUri)
    .then(seedDatabase)
    .then(() => {
      console.info('[Seed Ready] Movie metadata and 8 Odisha SHG showcase centers seeded.');
      return disconnectDb();
    })
    .catch((err) => {
      console.error('[Seed Error]', err);
      process.exit(1);
    });
}
