import type {
  AnimationStyle,
  BackgroundStyle,
  Card3DStyle,
  CardFontStyle,
  CardLanguage,
  CardLayoutStyle,
  CardPatternType,
  MusicTrackId,
  OccasionCategorySlug,
  ThemeConfig,
} from '../types';
import { CURATED_PALETTES } from './paletteLibrary';

const ALL_LAYOUTS: CardLayoutStyle[] = [
  'atelier-frame',
  'arch-monogram',
  'editorial-split',
  'postage-keepsake',
  'spotlight-poster',
  'ribbon-letter',
  'royal-crest',
  'botanical-border',
  'collage-polaroid',
  'minimal-monolith',
];

const LATIN_FONTS: CardFontStyle[] = [
  'editorial-serif',
  'calligraphy-script',
  'modern-pop',
  'regal-classic',
  'handwritten-note',
];

const BACKGROUNDS: BackgroundStyle[] = [
  'velvet-gradient',
  'starry-night',
  'frosted-linen',
  'candlelit-bokeh',
];

const PATTERNS: CardPatternType[] = [
  'none',
  'dots',
  'stripes',
  'grid',
  'arch-halo',
  'lattice',
  'diagonal-foil',
];

const CARD_3D_STYLES: Card3DStyle[] = [
  'floating-3d',
  'envelope-open',
  'book-fold',
  'floating-3d',
];

const LAYOUT_SUBTITLE_WORDS: Record<CardLayoutStyle, string> = {
  'atelier-frame': 'Double Frame',
  'arch-monogram': 'Arch Monogram',
  'editorial-split': 'Editorial Split',
  'postage-keepsake': 'Postcard Keepsake',
  'spotlight-poster': 'Spotlight Poster',
  'ribbon-letter': 'Satin Ribbon Letter',
  'royal-crest': 'Royal Seal Crest',
  'botanical-border': 'Botanical Garland',
  'collage-polaroid': 'Polaroid Studio',
  'minimal-monolith': 'Gallery Mat',
};

const CORE_FLAGSHIP_THEMES: ThemeConfig[] = [
  // ========================
  // CHRISTMAS FLAGSHIPS & URDU
  // ========================
  {
    id: 'classic-christmas',
    slug: 'classic-christmas',
    category: 'christmas',
    name: 'Heritage Evergreen',
    subtitle: 'Double Frame · Evergreen & Brass',
    description: 'Timeless evergreen velvet enclosed in an antique brass atelier border with crimson gift accents.',
    previewImageUrl: '/src/assets/images/theme_classic_christmas_1796900979666.jpg',
    language: 'en',
    defaultBackground: 'velvet-gradient',
    defaultAnimation: 'snowfall',
    defaultMusic: 'silent-night',
    defaultLayout: 'atelier-frame',
    defaultFont: 'editorial-serif',
    default3DStyle: 'floating-3d',
    isPremium: false,
    palette: CURATED_PALETTES[0].palette,
  },
  {
    id: 'winter-wonderland',
    slug: 'winter-wonderland',
    category: 'christmas',
    name: 'Nordic Glacier Paper',
    subtitle: 'Ribbon Letter · Alabaster & Ice Blue',
    description: 'Bright snow-white stationery with crisp glacier-blue calligraphy, satin ribbon spine, and frosted shimmer.',
    previewImageUrl: '/src/assets/images/theme_winter_wonderland_1796900978989.jpg',
    language: 'en',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'snowfall',
    defaultMusic: 'winter-waltz',
    defaultLayout: 'ribbon-letter',
    defaultFont: 'calligraphy-script',
    default3DStyle: 'book-fold',
    isPremium: false,
    palette: CURATED_PALETTES[1].palette,
  },
  {
    id: 'luxury-christmas',
    slug: 'luxury-christmas',
    category: 'christmas',
    name: 'Obsidian 24k Arch',
    subtitle: 'Arch Monogram · Obsidian & 24k Gold',
    description: 'Architectural black obsidian card framed by an illuminated 24k gold arch and regal carved serif lettering.',
    previewImageUrl: '/src/assets/images/theme_luxury_christmas_1796900978312.jpg',
    language: 'en',
    defaultBackground: 'candlelit-bokeh',
    defaultAnimation: 'twinkle-lights',
    defaultMusic: 'silent-night',
    defaultLayout: 'arch-monogram',
    defaultFont: 'regal-classic',
    default3DStyle: 'envelope-open',
    isPremium: true,
    palette: CURATED_PALETTES[2].palette,
  },
  {
    id: 'cute-christmas',
    slug: 'cute-christmas',
    category: 'christmas',
    name: 'Gingerbread Postcard',
    subtitle: 'Postcard Keepsake · Parchment & Cinnamon',
    description: 'Cozy cream postcard stationery with cinnamon border, postage stamp, and cheerful handwritten script.',
    previewImageUrl: '/src/assets/images/theme_cute_christmas_1796900979955.jpg',
    language: 'en',
    defaultBackground: 'starry-night',
    defaultAnimation: '3d-ribbons',
    defaultMusic: 'jingle-chimes',
    defaultLayout: 'postage-keepsake',
    defaultFont: 'handwritten-note',
    default3DStyle: 'floating-3d',
    isPremium: true,
    palette: CURATED_PALETTES[3].palette,
  },
  {
    id: 'candy-cane-pop',
    slug: 'candy-cane-pop',
    category: 'christmas',
    name: 'Peppermint Candy Poster',
    subtitle: 'Spotlight Poster · Crisp Berry White',
    description: 'High-energy bright white poster card with peppermint candy stripes, emerald accents, and modern bold type.',
    language: 'en',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'confetti-burst',
    defaultMusic: 'jingle-chimes',
    defaultLayout: 'spotlight-poster',
    defaultFont: 'modern-pop',
    default3DStyle: 'floating-3d',
    isPremium: true,
    palette: CURATED_PALETTES[4].palette,
  },
  {
    id: 'christmas-urdu-lahore',
    slug: 'christmas-urdu-lahore',
    category: 'christmas',
    name: 'Lahore Cathedral Urdu',
    subtitle: 'Urdu Royal Crest · Mughal Emerald & Gold',
    description: 'خوبصورت اردو خطاطی اور سنہری جالی کے ساتھ پاکستان میں کرسمس کی مبارکباد۔',
    language: 'ur',
    defaultBackground: 'candlelit-bokeh',
    defaultAnimation: 'golden-embers',
    defaultMusic: 'silent-night',
    defaultLayout: 'royal-crest',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'envelope-open',
    isPremium: true,
    palette: CURATED_PALETTES[11].palette,
  },

  // ========================
  // BIRTHDAY FLAGSHIPS & URDU
  // ========================
  {
    id: 'confetti-carnival',
    slug: 'confetti-carnival',
    category: 'birthday',
    name: 'Electric Carnival 3D',
    subtitle: 'Spotlight Poster · Cobalt & Confetti',
    description: 'Vibrant cobalt celebration poster with oversized modern display type and tumbling 3D confetti.',
    language: 'en',
    defaultBackground: 'starry-night',
    defaultAnimation: 'confetti-burst',
    defaultMusic: 'happy-birthday',
    defaultLayout: 'spotlight-poster',
    defaultFont: 'modern-pop',
    default3DStyle: 'floating-3d',
    isPremium: false,
    palette: CURATED_PALETTES[6].palette,
  },
  {
    id: 'midnight-sparkler',
    slug: 'midnight-sparkler',
    category: 'birthday',
    name: 'Champagne Milestone Arch',
    subtitle: 'Arch Monogram · Obsidian & Sparkler Gold',
    description: 'Regal black-tie birthday arch card with glowing golden embers and classic carved typography.',
    language: 'en',
    defaultBackground: 'candlelit-bokeh',
    defaultAnimation: 'fireworks-sparkle',
    defaultMusic: 'happy-birthday',
    defaultLayout: 'arch-monogram',
    defaultFont: 'regal-classic',
    default3DStyle: 'book-fold',
    isPremium: true,
    palette: CURATED_PALETTES[2].palette,
  },
  {
    id: 'botanical-bloom',
    slug: 'botanical-bloom',
    category: 'birthday',
    name: 'Sunlit Peach Postcard',
    subtitle: 'Postcard Keepsake · Apricot & Coral',
    description: 'Sunny cream keepsake postcard with coral floral accents and flowing celebratory calligraphy.',
    language: 'en',
    defaultBackground: 'velvet-gradient',
    defaultAnimation: 'floral-petals',
    defaultMusic: 'happy-birthday',
    defaultLayout: 'postage-keepsake',
    defaultFont: 'calligraphy-script',
    default3DStyle: 'floating-3d',
    isPremium: false,
    palette: CURATED_PALETTES[7].palette,
  },
  {
    id: 'birthday-urdu-gulistan',
    slug: 'birthday-urdu-gulistan',
    category: 'birthday',
    name: 'Gulistan Urdu Salgirah',
    subtitle: 'Urdu Botanical Border · Marigold & Jade',
    description: 'خوشبودار پھولوں اور نستعلیق اردو رسم الخط میں سالگرہ کی پُرخلوص دعا۔',
    language: 'ur',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'floral-petals',
    defaultMusic: 'happy-birthday',
    defaultLayout: 'botanical-border',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'envelope-open',
    isPremium: true,
    palette: CURATED_PALETTES[17].palette,
  },

  // ========================
  // WEDDING FLAGSHIPS & URDU (PAKISTANI NIKAH/WALIMA/MEHNDI/BARAT)
  // ========================
  {
    id: 'ivory-gold-foil',
    slug: 'ivory-gold-foil',
    category: 'wedding',
    name: 'Ivory Champagne Foil',
    subtitle: 'Double Frame · Ivory Paper & Brass',
    description: 'Classic fine-art bridal stationery on warm cream paper with antique brass border and flowing calligraphy.',
    language: 'en',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'floral-petals',
    defaultMusic: 'bridal-chimes',
    defaultLayout: 'atelier-frame',
    defaultFont: 'calligraphy-script',
    default3DStyle: 'envelope-open',
    isPremium: true,
    palette: CURATED_PALETTES[10].palette,
  },
  {
    id: 'emerald-nikah',
    slug: 'emerald-nikah',
    category: 'wedding',
    name: 'Royal Emerald Nikah Arch',
    subtitle: 'Arch Monogram · Mughal Jade & 24k Gold',
    description: 'Regal emerald velvet card with luminous architectural arch, Mughal lattice, and ceremonial lettering.',
    language: 'en',
    defaultBackground: 'velvet-gradient',
    defaultAnimation: 'golden-embers',
    defaultMusic: 'bridal-chimes',
    defaultLayout: 'arch-monogram',
    defaultFont: 'regal-classic',
    default3DStyle: 'envelope-open',
    isPremium: true,
    palette: CURATED_PALETTES[11].palette,
  },
  {
    id: 'shadi-urdu-mughal',
    slug: 'shadi-urdu-mughal',
    category: 'wedding',
    name: 'شادی مبارک — شاہی مغلیہ',
    subtitle: 'Urdu Royal Crest · Lahore Sandstone & Gold',
    description: 'روایتی پاکستانی بارات اور دعوتِ ولیمہ کے لیے شاہی مغلیہ محراب اور نستعلیق اردو کارڈ۔',
    language: 'ur',
    defaultBackground: 'candlelit-bokeh',
    defaultAnimation: 'golden-embers',
    defaultMusic: 'bridal-chimes',
    defaultLayout: 'royal-crest',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'envelope-open',
    isPremium: true,
    palette: CURATED_PALETTES[18].palette,
  },
  {
    id: 'mehndi-urdu-marigold',
    slug: 'mehndi-urdu-marigold',
    category: 'wedding',
    name: 'مہندی کی رات — گیندا و سبز',
    subtitle: 'Urdu Botanical · Marigold & Jade Silk',
    description: 'مہندی اور مایوں کی رنگین تقریب کے لیے گیندے کے پھولوں اور اردو خطاطی والا خاص کارڈ۔',
    language: 'ur',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'floral-petals',
    defaultMusic: 'bridal-chimes',
    defaultLayout: 'botanical-border',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'book-fold',
    isPremium: false,
    palette: CURATED_PALETTES[17].palette,
  },
  {
    id: 'walima-urdu-pearl',
    slug: 'walima-urdu-pearl',
    category: 'wedding',
    name: 'دعوتِ ولیمہ — سفید صدف',
    subtitle: 'Urdu Arch · Ivory Champagne Foil',
    description: 'نفیس سفید کاغذ اور سنہری بارڈر کے ساتھ دعوتِ ولیمہ کا پروقار اردو دعوت نامہ۔',
    language: 'ur',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'twinkle-lights',
    defaultMusic: 'bridal-chimes',
    defaultLayout: 'arch-monogram',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'envelope-open',
    isPremium: true,
    palette: CURATED_PALETTES[10].palette,
  },
  {
    id: 'nikah-urdu-emerald',
    slug: 'nikah-urdu-emerald',
    category: 'wedding',
    name: 'نکاحِ مسنون — سبز زمرد',
    subtitle: 'Urdu Ribbon Letter · Pistachio & Forest',
    description: 'پُرسکون سبز اور سنہری رنگوں میں نکاح کی مبارکباد اور شرکت کا دعوت نامہ۔',
    language: 'ur',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'floral-petals',
    defaultMusic: 'eid-oud-chimes',
    defaultLayout: 'ribbon-letter',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'book-fold',
    isPremium: false,
    palette: CURATED_PALETTES[19].palette,
  },

  // ========================
  // ANNIVERSARY FLAGSHIPS & URDU
  // ========================
  {
    id: 'eternal-ruby',
    slug: 'eternal-ruby',
    category: 'anniversary',
    name: 'Eternal Ruby Velvet',
    subtitle: 'Double Frame · Garnet & Candle Gold',
    description: 'Deep garnet atelier frame lit by warm golden embers celebrating lasting devotion.',
    language: 'en',
    defaultBackground: 'candlelit-bokeh',
    defaultAnimation: 'golden-embers',
    defaultMusic: 'romantic-serenade',
    defaultLayout: 'atelier-frame',
    defaultFont: 'editorial-serif',
    default3DStyle: 'floating-3d',
    isPremium: true,
    palette: CURATED_PALETTES[15].palette,
  },
  {
    id: 'silver-jubilee',
    slug: 'silver-jubilee',
    category: 'anniversary',
    name: 'Sterling Pearl Letter',
    subtitle: 'Ribbon Letter · Sterling Silver & Navy',
    description: 'Luminous cool-silver ribbon letter crafted for 25th and milestone anniversary celebrations.',
    language: 'en',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'twinkle-lights',
    defaultMusic: 'winter-waltz',
    defaultLayout: 'ribbon-letter',
    defaultFont: 'regal-classic',
    default3DStyle: 'book-fold',
    isPremium: false,
    palette: CURATED_PALETTES[16].palette,
  },
  {
    id: 'anniversary-urdu-ghazal',
    slug: 'anniversary-urdu-ghazal',
    category: 'anniversary',
    name: 'رفاقتِ حیات — اردو سالگرہ',
    subtitle: 'Urdu Collage · Merlot Velvet & Pearl',
    description: 'شادی کی سالگرہ پر جوڑے کی خوبصورت تصاویر اور اردو دعاؤں پر مبنی خاص کارڈ۔',
    language: 'ur',
    defaultBackground: 'candlelit-bokeh',
    defaultAnimation: 'golden-embers',
    defaultMusic: 'romantic-serenade',
    defaultLayout: 'collage-polaroid',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'floating-3d',
    isPremium: true,
    palette: CURATED_PALETTES[33].palette,
  },

  // ========================
  // VALENTINE FLAGSHIPS & URDU
  // ========================
  {
    id: 'crimson-velvet',
    slug: 'crimson-velvet',
    category: 'valentine',
    name: 'Crimson Velvet Heart',
    subtitle: 'Double Frame · Deep Rose & Script',
    description: 'Lush crimson satin atelier frame with rising 3D hearts and romantic calligraphy.',
    language: 'en',
    defaultBackground: 'velvet-gradient',
    defaultAnimation: 'floating-hearts',
    defaultMusic: 'romantic-serenade',
    defaultLayout: 'atelier-frame',
    defaultFont: 'calligraphy-script',
    default3DStyle: 'envelope-open',
    isPremium: false,
    palette: CURATED_PALETTES[15].palette,
  },
  {
    id: 'blush-letter',
    slug: 'blush-letter',
    category: 'valentine',
    name: 'French Love Letter',
    subtitle: 'Ribbon Letter · Blush Ivory & Scarlet',
    description: 'Delicate French stationery letter on soft blush-cream paper sealed with vibrant crimson ribbon.',
    language: 'en',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'floating-hearts',
    defaultMusic: 'romantic-serenade',
    defaultLayout: 'ribbon-letter',
    defaultFont: 'calligraphy-script',
    default3DStyle: 'envelope-open',
    isPremium: true,
    palette: CURATED_PALETTES[12].palette,
  },
  {
    id: 'valentine-urdu-shairi',
    slug: 'valentine-urdu-shairi',
    category: 'valentine',
    name: 'محبت نامہ — گلاب و صدف',
    subtitle: 'Urdu Love Letter · Rose Quartz',
    description: 'اردو شاعری اور گلاب کی پنکھڑیوں کے ساتھ دل سے لکھا گیا محبت بھرا پیغام۔',
    language: 'ur',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'floating-hearts',
    defaultMusic: 'romantic-serenade',
    defaultLayout: 'royal-crest',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'book-fold',
    isPremium: true,
    palette: CURATED_PALETTES[26].palette,
  },

  // ========================
  // EID MUBARAK FLAGSHIPS & URDU (PAKISTANI & ISLAMIC)
  // ========================
  {
    id: 'crescent-emerald',
    slug: 'crescent-emerald',
    category: 'eid',
    name: 'Royal Emerald Mihrab',
    subtitle: 'Arch Monogram · Mughal Jade & Brass',
    description: 'Architectural emerald arch crowned by swinging brass lanterns, crescent glow, and regal typography.',
    language: 'en',
    defaultBackground: 'velvet-gradient',
    defaultAnimation: 'lantern-glow',
    defaultMusic: 'eid-oud-chimes',
    defaultLayout: 'arch-monogram',
    defaultFont: 'regal-classic',
    default3DStyle: 'envelope-open',
    isPremium: false,
    palette: CURATED_PALETTES[11].palette,
  },
  {
    id: 'midnight-lantern',
    slug: 'midnight-lantern',
    category: 'eid',
    name: 'Sapphire Fanous Poster',
    subtitle: 'Spotlight Poster · Royal Lapis & Gold',
    description: 'Luminous midnight lapis celebration poster illuminated with brass fanous lanterns and starlight.',
    language: 'en',
    defaultBackground: 'starry-night',
    defaultAnimation: 'lantern-glow',
    defaultMusic: 'eid-oud-chimes',
    defaultLayout: 'spotlight-poster',
    defaultFont: 'editorial-serif',
    default3DStyle: 'floating-3d',
    isPremium: true,
    palette: CURATED_PALETTES[25].palette,
  },
  {
    id: 'pearl-arabesque',
    slug: 'pearl-arabesque',
    category: 'eid',
    name: 'Alabaster & Rose Gold',
    subtitle: 'Double Frame · Ivory & Bronze Frame',
    description: 'Radiant alabaster white Eid card framed in warm bronze gold with serene golden dust shimmer.',
    language: 'en',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'golden-embers',
    defaultMusic: 'eid-oud-chimes',
    defaultLayout: 'atelier-frame',
    defaultFont: 'calligraphy-script',
    default3DStyle: 'book-fold',
    isPremium: true,
    palette: CURATED_PALETTES[10].palette,
  },
  {
    id: 'eid-urdu-badshahi',
    slug: 'eid-urdu-badshahi',
    category: 'eid',
    name: 'شاہی عید مبارک — بادشاہی محراب',
    subtitle: 'Urdu Royal Crest · Lahore Sandstone & Gold',
    description: 'لاہور کے بادشاہی فنِ تعمیر اور نستعلیق اردو خطاطی پر مبنی شاہی عید کارڈ۔',
    language: 'ur',
    defaultBackground: 'candlelit-bokeh',
    defaultAnimation: 'lantern-glow',
    defaultMusic: 'eid-oud-chimes',
    defaultLayout: 'royal-crest',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'envelope-open',
    isPremium: true,
    palette: CURATED_PALETTES[18].palette,
  },
  {
    id: 'eid-urdu-karachi-moon',
    slug: 'eid-urdu-karachi-moon',
    category: 'eid',
    name: 'چاند رات — عید الفطر مبارک',
    subtitle: 'Urdu Split Editorial · Peacock Teal & Saffron',
    description: 'چاند رات کی روشنیوں اور فانوس کے ساتھ اردو زبان میں خوبصورت عید کی مبارکباد۔',
    language: 'ur',
    defaultBackground: 'starry-night',
    defaultAnimation: 'lantern-glow',
    defaultMusic: 'eid-oud-chimes',
    defaultLayout: 'editorial-split',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'floating-3d',
    isPremium: false,
    palette: CURATED_PALETTES[20].palette,
  },
  {
    id: 'eid-urdu-kashmiri-shawl',
    slug: 'eid-urdu-kashmiri-shawl',
    category: 'eid',
    name: 'کشمیری زعفران — عیدِ سعید',
    subtitle: 'Urdu Botanical · Saffron Cream & Maroon',
    description: 'کشمیری روایتی رنگوں اور سنہری پھولوں کے بارڈر کے ساتھ عید کا خاص اردو پیغام۔',
    language: 'ur',
    defaultBackground: 'frosted-linen',
    defaultAnimation: 'golden-embers',
    defaultMusic: 'eid-oud-chimes',
    defaultLayout: 'botanical-border',
    defaultFont: 'urdu-nastaliq',
    default3DStyle: 'book-fold',
    isPremium: true,
    palette: CURATED_PALETTES[28].palette,
  },
];

interface FestivalBlueprint {
  category: OccasionCategorySlug;
  music: MusicTrackId[];
  animations: AnimationStyle[];
  adjectivesEn: string[];
  nounsEn: string[];
  urduTitles: string[];
  urduDescs: string[];
  paletteOffset: number;
}

const FESTIVAL_BLUEPRINTS: FestivalBlueprint[] = [
  {
    category: 'christmas',
    music: ['silent-night', 'jingle-chimes', 'winter-waltz'],
    animations: ['snowfall', 'twinkle-lights', 'festive-aurora', '3d-ribbons', 'golden-embers'],
    adjectivesEn: [
      'Frosted', 'Velvet', 'Candlelit', 'Alpine', 'Crimson', 'Nordic', 'Gilded',
      'Starlight', 'Wintergreen', 'Fireside', 'Porcelain', 'Solstice', 'Tinsel',
      'Snowdrop', 'Cranberry', 'Cathedral', 'Poinsettia', 'Icicle', 'Holly',
      'Champagne', 'Mistletoe', 'Lantern', 'Silverbell', 'Cashmere', 'Cedar',
      'Birchwood', 'Clove', 'Bells', 'Garland', 'Scandinavian', 'Regency',
      'Bavarian', 'Crystal', 'Midnight', 'Heirloom', 'Yuletide', 'Cocoa',
      'Keepsake', 'Stained Glass', 'Ribbon', 'Snowfall', 'Chalet', 'Manger',
    ],
    nounsEn: [
      'Atelier', 'Letter', 'Postcard', 'Poster', 'Arch', 'Chronicle', 'Keepsake',
      'Folio', 'Edition', 'Carillon', 'Nocturne', 'Medallion', 'Gallery',
    ],
    urduTitles: [
      'پاکستان کرسمس — ستارہ و برف',
      'مقدس شب — اردو کرسمس کارڈ',
      'لاہور گلدستہ — کرسمس مبارک',
      'چاندنی کرسمس — امن کا پیام',
      'نورِ سحر — کرسمس کی خوشیاں',
      'شاہی گلزار — کرسمس دعوت',
    ],
    urduDescs: [
      'اردو نستعلیق خطاطی اور سنہری روشنیوں کے ساتھ کرسمس کی پُرخلوص مبارکباد۔',
      'امن، محبت اور خوشیوں کے پیغام کے ساتھ خوبصورت اردو کرسمس گریٹنگ کارڈ۔',
    ],
    paletteOffset: 0,
  },
  {
    category: 'birthday',
    music: ['happy-birthday', 'jingle-chimes', 'winter-waltz'],
    animations: ['confetti-burst', 'fireworks-sparkle', '3d-ribbons', 'floral-petals', 'golden-embers'],
    adjectivesEn: [
      'Confetti', 'Sparkler', 'Macaron', 'Prism', 'Balloon', 'Velvet', 'Marigold',
      'Neon Disco', 'Pastel', 'Solar', 'Jubilee', 'Starburst', 'Cupcake',
      'Tangerine', 'Emerald', 'Champagne', 'Polaroid', 'Botanical', 'Skyline',
      'Retro', 'Fiesta', 'Carousel', 'Sapphire', 'Apricot', 'Blossom', 'Golden',
      'Bubblegum', 'Origami', 'Art Deco', 'Sunburst', 'Terracotta', 'Lavender',
      'Electric', 'Bespoke', 'Milestone', 'Crown', 'Sugarplum', 'Cobalt',
      'Garden', 'Midnight', 'Candlelight', 'Festive', 'Monogram', 'Confection',
    ],
    nounsEn: [
      'Celebration', 'Edition', 'Postcard', 'Poster', 'Folio', 'Keepsake', 'Suite',
      'Wish', 'Studio', 'Toast', 'Carousel', 'Banner', 'Album',
    ],
    urduTitles: [
      'جشنِ سالگرہ — شاہی اردو کارڈ',
      'گل و گلزار — جنم دن مبارک',
      'دعائے عمرِ دراز — اردو مبارکباد',
      'پھولوں کا تحفہ — سالگرہ کارڈ',
      'چمکتے ستارے — اردو سالگرہ',
      'بزمِ مسرت — خوشیوں بھرا دن',
    ],
    urduDescs: [
      'اردو زبان میں محبت بھری دعاؤں اور رنگین کنفیٹی کے ساتھ سالگرہ کی مبارکباد۔',
      'خاندان اور دوستوں کے لیے نستعلیق اردو رسم الخط میں سالگرہ کا یادگار تحفہ۔',
    ],
    paletteOffset: 5,
  },
  {
    category: 'wedding',
    music: ['bridal-chimes', 'romantic-serenade', 'winter-waltz'],
    animations: ['floral-petals', 'golden-embers', 'twinkle-lights', '3d-ribbons', 'fireworks-sparkle'],
    adjectivesEn: [
      'Tuscan Olive', 'Amalfi Azure', 'Blush Silk', 'Champagne', 'Heirloom',
      'Gardenia', 'Palazzo', 'Chantilly Lace', 'Orchid', 'Monogram', 'Starlit',
      'Rosewater', 'Baroque', 'Cotton Paper', 'Saffron', 'Linen Press', 'Pearl',
      'Venetian', 'Sandstone', 'Eucalyptus', 'Royal Crest', 'Velvet Vows',
      'Nikkah Noor', 'Mayun Glow', 'Dholki', 'Palki Gold', 'Rukhsati', 'Shalimar',
      'Jasmine', 'Dahlia', 'Keepsake', 'Bespoke', 'Wax Seal', 'Bridal', 'Foil',
      'Gilded', 'Heritage', 'Alabaster', 'Cathedral',
    ],
    nounsEn: [
      'Invitation', 'Suite', 'Vows', 'Scroll', 'Arch', 'Postcard', 'Keepsake',
      'Monogram', 'Stationery', 'Folio', 'Letter', 'Crest',
    ],
    urduTitles: [
      'بارات مبارک — لاہوری شاہی کارڈ',
      'دعوتِ ولیمہ — شاہی سنہری محراب',
      'محفلِ مہندی — رنگ و نور',
      'نکاحِ بابرکت — صدف و زمرّد',
      'شادی کا سندیسہ — شالیمار باغ',
      'دلہن دلہا خاص — اردو دعوت نامہ',
      'پاکستانی روایتی — گلاب و کُندن',
      'خوش آمدید بزمِ شادی — اردو',
      'رخصتی و دعا — سنہری جھروکہ',
      'ڈھولکی کی شام — زعفران و سبز',
    ],
    urduDescs: [
      'پاکستانی شادی، مہندی، بارات اور ولیمہ کے مہمانوں کے لیے پروقار اردو دعوت نامہ۔',
      'بلک مہمانوں کو بھیجنے کے لیے خوبصورت اردو نستعلیق شادی کارڈ۔',
    ],
    paletteOffset: 10,
  },
  {
    category: 'anniversary',
    music: ['romantic-serenade', 'bridal-chimes', 'winter-waltz'],
    animations: ['golden-embers', 'floral-petals', 'floating-hearts', 'twinkle-lights', 'fireworks-sparkle'],
    adjectivesEn: [
      'Garnet', 'Golden Hour', 'Twilight', 'Vintage', 'Platinum', 'Diamond',
      'Ruby Jubilee', 'Pearl', 'Vineyard', 'Espresso', 'Copper', 'Sapphire',
      'Amber', 'Velvet', 'Heritage', 'Candlelit', 'Polaroid', 'Rose Gold',
      'Emerald', 'Silk', 'Moonlit', 'Evermore', 'Autumn', 'Parchment', 'Ivory',
      'Charcoal', 'Linen', 'Heirloom', 'Bordeaux', 'Marigold', 'Solstice',
      'Satin', 'Monogram', 'Archival', 'Bespoke', 'Obsidian', 'Sunset',
      'Terracotta', 'Blossom', 'Cinnamon', 'Champagne', 'Nocturne', 'Sterling',
    ],
    nounsEn: [
      'Jubilee', 'Chronicle', 'Keepsake', 'Folio', 'Portrait', 'Letter', 'Frame',
      'Arch', 'Edition', 'Album', 'Milestone', 'Tribute',
    ],
    urduTitles: [
      'شادی کی سالگرہ — محبت کا سفر',
      'جشنِ رفاقت — سنہری یادیں',
      'سدا خوش رہیں — اردو سالگرہ',
      'گلابِ وفا — جوڑے کا خاص کارڈ',
      'چاند و ستارے — رفاقت مبارک',
      'پُرخلوص دعا — سالگرہِ ازدواج',
    ],
    urduDescs: [
      'شادی کی سالگرہ پر محبت، دعا اور خوبصورت تصاویر کے ساتھ اردو مبارکباد۔',
      'جیون ساتھی یا پیاروں کو سالگرہ پر بھیجنے کے لیے دلکش اردو کارڈ۔',
    ],
    paletteOffset: 15,
  },
  {
    category: 'valentine',
    music: ['romantic-serenade', 'bridal-chimes', 'winter-waltz'],
    animations: ['floating-hearts', 'floral-petals', 'golden-embers', '3d-ribbons', 'twinkle-lights'],
    adjectivesEn: [
      'Crimson', 'Parisian', 'Sweetheart', 'Midnight Rose', 'French', 'Blush',
      'Cherry Pop', 'Velvet Heart', 'Scarlet', 'Rosewater', 'Peony', 'Honey',
      'Plum Dusk', 'Silk Ribbon', 'Locket', 'Wildflower', 'Candlelit', 'Coral',
      'Amour', 'Cupid', 'Gilded', 'Lavender', 'Bordeaux', 'Cotton', 'Cameo',
      'Ruby', 'Sunset', 'Letterpress', 'Marigold', 'Whisper', 'Serenade',
      'Moonbeam', 'Diamond', 'Botanical', 'Nectar', 'Flamingo', 'Satin',
      'Parchment', 'Starry', 'Poetry', 'Vintage', 'Atelier', 'Sonnet',
    ],
    nounsEn: [
      'Love Letter', 'Postcard', 'Sonnet', 'Locket', 'Keepsake', 'Card',
      'Poster', 'Edition', 'Arch', 'Dispatch', 'Note', 'Folio',
    ],
    urduTitles: [
      'پیغامِ محبت — اردو شاعری کارڈ',
      'گلاب و دل — خاص محبت نامہ',
      'تمہارے نام — چاندنی اردو پیغام',
      'وفا کا سندیسہ — سرخ مخمل',
      'دل کی بات — اردو خطاطی کارڈ',
      'محبتِ خاص — سنہری یادگار',
    ],
    urduDescs: [
      'خوبصورت اردو الفاظ اور اُڑتے دلوں کے ساتھ پیار بھرا رومانوی پیغام۔',
      'محبوب یا شریکِ حیات کے نام اردو نستعلیق میں خاص محبت نامہ۔',
    ],
    paletteOffset: 20,
  },
  {
    category: 'eid',
    music: ['eid-oud-chimes', 'bridal-chimes', 'winter-waltz'],
    animations: ['lantern-glow', 'golden-embers', 'twinkle-lights', 'fireworks-sparkle', '3d-ribbons'],
    adjectivesEn: [
      'Mughal Jade', 'Alabaster', 'Moroccan', 'Andalusian', 'Noor', 'Crescent',
      'Fanoos Brass', 'Pistachio', 'Saffron', 'Kufic Gold', 'Lapis Lazuli',
      'Damascus', 'Cordoba', 'Pearl Mosque', 'Amber Oud', 'Desert Dawn',
      'Olive Grove', 'Samarkand', 'Turquoise', 'Pomegranate', 'Henna Floral',
      'Zardozi', 'Baghdad Night', 'Qamar Silver', 'Oasis', 'Cedar', 'Minaret',
      'Iznik Tile', 'Kashmir', 'Shalimar', 'Badshahi', 'Chaman', 'Mehrab',
    ],
    nounsEn: [
      'Greeting', 'Arch', 'Lantern', 'Folio', 'Edition', 'Keepsake',
      'Postcard', 'Letter', 'Crest', 'Poster', 'Diwan', 'Suite',
    ],
    urduTitles: [
      'عید الفطر مبارک — چاند اور فانوس',
      'عید الاضحیٰ مبارک — سنتِ ابراہیمی',
      'عیدِ سعید — لاہور و اسلام آباد',
      'مسرتِ عید — سبز و سنہری محراب',
      'سلامِ عید — کراچی ساحلِ چاند',
      'شاہی عیدی — کشمیری زعفران',
      'نورِ ہلال — پُرخلوص دعا',
      'عید ملن دعوت نامہ — اردو',
      'مغل فنِ تعمیر — عید مبارک',
      'برکتوں بھری عید — اردو کارڈ',
      'گلزارِ عید — پُرسکون صدف',
      'ستاروں بھرا آسمان — عید کا چاند',
    ],
    urduDescs: [
      'پاکستان اور دنیا بھر کے پیاروں کے لیے چاند، فانوس اور نستعلیق اردو عید کارڈ۔',
      'مغلیہ جالی اور سنہری روشنیوں کے ساتھ عید الفطر و عید الاضحیٰ کی دلی مبارکباد۔',
    ],
    paletteOffset: 24,
  },
];

function buildExpandedCatalog(): ThemeConfig[] {
  const result: ThemeConfig[] = [...CORE_FLAGSHIP_THEMES];
  const existingIds = new Set(result.map((t) => t.id));

  for (const bp of FESTIVAL_BLUEPRINTS) {
    const currentCount = result.filter((t) => t.category === bp.category).length;
    const needed = Math.max(0, 52 - currentCount);

    let latinIdx = 0;
    let urduIdx = 0;

    for (let i = 0; i < needed; i++) {
      // Every ~5th procedural theme (plus extra for Wedding & Eid) is an Urdu Pakistani edition
      const isUrdu = i % 5 === 4 && urduIdx < bp.urduTitles.length;
      const language: CardLanguage = isUrdu ? 'ur' : 'en';

      const paletteEntry =
        CURATED_PALETTES[(bp.paletteOffset + i * 3 + (isUrdu ? 1 : 0)) % CURATED_PALETTES.length];
      const pattern = PATTERNS[(i + bp.paletteOffset) % PATTERNS.length];
      const layout = ALL_LAYOUTS[(i + bp.paletteOffset) % ALL_LAYOUTS.length];
      const font: CardFontStyle = isUrdu
        ? 'urdu-nastaliq'
        : LATIN_FONTS[(i + Math.floor(i / 3)) % LATIN_FONTS.length];
      const animation = bp.animations[(i + 1) % bp.animations.length];
      const background = BACKGROUNDS[(i + 2) % BACKGROUNDS.length];
      const music = bp.music[i % bp.music.length];
      const card3D = CARD_3D_STYLES[(i + 1) % CARD_3D_STYLES.length];

      let name = '';
      let description = '';
      if (isUrdu) {
        name = bp.urduTitles[urduIdx];
        description = bp.urduDescs[urduIdx % bp.urduDescs.length];
        urduIdx++;
      } else {
        const adj = bp.adjectivesEn[latinIdx % bp.adjectivesEn.length];
        const noun = bp.nounsEn[(latinIdx + Math.floor(latinIdx / 5)) % bp.nounsEn.length];
        name = `${adj} ${noun}`;
        description = `${paletteEntry.label} ${LAYOUT_SUBTITLE_WORDS[layout].toLowerCase()} edition with animated ${animation.replace('-', ' ')} and 3D depth.`;
        latinIdx++;
      }

      const id = `${bp.category}-edition-${String(i + 1).padStart(2, '0')}`;
      if (existingIds.has(id)) continue;
      existingIds.add(id);

      const subtitle = `${isUrdu ? 'Urdu RTL' : paletteEntry.palette.isLight ? 'Light Paper' : 'Rich Dark'} · ${LAYOUT_SUBTITLE_WORDS[layout]}`;

      result.push({
        id,
        slug: id,
        category: bp.category,
        name,
        subtitle,
        description,
        language,
        defaultBackground: background,
        defaultAnimation: animation,
        defaultMusic: music,
        defaultLayout: layout,
        defaultFont: font,
        default3DStyle: card3D,
        isPremium: i % 3 === 1,
        palette: {
          ...paletteEntry.palette,
          patternType: pattern,
        },
      });
    }
  }

  return result;
}

export const ALL_THEMES: ThemeConfig[] = buildExpandedCatalog();

export function getThemesByCategory(category: OccasionCategorySlug): ThemeConfig[] {
  const list = ALL_THEMES.filter((t) => t.category === category);
  return list.length > 0 ? list : ALL_THEMES.filter((t) => t.category === 'christmas');
}

export function getThemeById(themeId: string): ThemeConfig {
  return ALL_THEMES.find((t) => t.id === themeId) ?? ALL_THEMES[0];
}
