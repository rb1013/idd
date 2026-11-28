export const FONTS = {
  regular:   'Raleway_400Regular',
  medium:    'Raleway_500Medium',
  semiBold:  'Raleway_600SemiBold',
  bold:      'Raleway_700Bold',
  extraBold: 'Raleway_800ExtraBold',
  black:     'Raleway_900Black',
};

export const COLORS = {
  primary: '#4A90E2',
  primaryLight: '#D6E8FA',
  primaryDark: '#2F6BBF',
  secondary: '#5CBB7A',
  secondaryLight: '#D4F0DE',
  accent: '#F5A623',
  accentLight: '#FDE8C0',
  background: '#F7F9FC',
  surface: '#FFFFFF',
  text: '#2C3E50',
  textLight: '#7F8C8D',
  border: '#E2E8F0',
  error: '#E53E3E',
  success: '#5CBB7A',
  warning: '#F5A623',

  // ELIS guardian theme (Empathy · Learning · Inclusive · Support)
  bloomNavy: '#2D312E',    // Charcoal — primary buttons, nav headers
  bloomAccent: '#A2B997',  // Sage green — interactive, active states
  bloomDot: '#9BB2C4',     // Dusty sky blue — highlights, dots
  bloomBody: '#FDFBF7',    // Cream white — page background
  bloomCard: '#FFFFFF',    // White — card surfaces
  bloomBorder: '#E4E1DB',  // Warm stone border
  bloomMuted: '#525A53',   // Warm muted green-grey
  bloomText: '#2D312E',    // Charcoal — body text

  // ELIS active/selected state tints
  bloomActiveBg: '#E6EDE2',    // light sage — selected rows, active pills
  bloomTintBg: '#E2ECF3',      // sky-lt — quota pills, badge tints (Embrace sky-lt)
  bloomSageMid: '#C4D1BC',     // medium sage — secondary UI accents
  bloomActiveText: '#4A7C59',  // dark sage — badge text on bloomActiveBg
  bloomOnAccent: '#2D312E',    // charcoal — text/icons on sage (bloomAccent) backgrounds
  bloomOrange: '#C4804A',      // warm terracotta — learner section accent
  bloomOrangeLight: '#F5E6D8', // light tint — learner section backgrounds

  // Status — red / error family
  statusRed: '#FF6B6B',
  statusRedLight: '#FEE2E2',
  statusRedDark: '#DC2626',
  statusError: '#EF4444',

  // Status — green / approved family
  statusTeal: '#20C997',
  statusGreenDark: '#065F46',
  statusGreenLight: '#D1FAE5',

  // Status — amber / warning family
  statusAmber: '#F59E0B',
  statusAmberDark: '#92400E',
  statusAmberLight: '#FEF3C7',

  // Status — purple family
  statusPurple: '#845EF7',
  statusViolet: '#8B5CF6',
  statusDeepPurple: '#7C3AED',

  // Status — other accents
  statusPink: '#EC4899',
  statusBlue: '#3B82F6',

  // Status — neutrals
  statusGrey: '#E5E7EB',
  statusMidGrey: '#9CA3AF',
  statusDark: '#111827',
};

// ── Learner typography — change these to restyle all learner screens at once ──
const TERRA        = '#C4693A';
const TERRA_ACCENT = '#C4693A';
const L_TEXT       = '#2C3E50';
const L_MUTED      = '#7F8C8D';

export const USER_TEXT = {
  // Headings / names
  heading:   { fontSize: 22, fontWeight: '600' as const, color: L_TEXT },
  title:     { fontSize: 18, fontWeight: '600' as const, color: L_TEXT },
  // Body
  body:      { fontSize: 14, fontWeight: '400' as const, color: L_TEXT },
  bodyBold:  { fontSize: 14, fontWeight: '600' as const, color: L_TEXT },
  // Labels / captions
  label:     { fontSize: 12, fontWeight: '600' as const, color: L_MUTED },
  caption:   { fontSize: 11, fontWeight: '500' as const, color: L_MUTED },
  // Accent — terracotta
  accent:    { fontSize: 13, fontWeight: '600' as const, color: TERRA_ACCENT },
  // Greeting in header
  greeting:  { fontSize: 20, fontWeight: '700' as const, color: '#fff' },
  // Tile title & subtitle
  tileTitle: { fontSize: 16, fontWeight: '700' as const, color: L_TEXT },
  tileSub:   { fontSize: 13, fontWeight: '500' as const, color: '#4A5568' },
  // Schedule banner
  bannerTitle: { fontSize: 15, fontWeight: '600' as const, color: L_TEXT },
  bannerTime:  { fontSize: 11, fontWeight: '400' as const, color: '#4A5568' },
  bannerUntil: { fontSize: 13, fontWeight: '600' as const, color: TERRA },
};

// ── Learner header theme — edit here to retheme all learner screen headers ──
export const USER_HEADER = {
  backgroundColor: '#CF8660',           // terracotta — header background
  tintColor:       '#fff',              // text & icon color on the header
  btnBackground:   'rgba(255,255,255,0.82)', // circular action button bg
  borderTopLeftRadius:  28,
  borderTopRightRadius: 28,
  pageBackground:  '#FDFBF7',           // cream white — learner page background
};

// ── Learner tile palette — edit here to retheme all learner tile surfaces ──
export const USER_TILES = {
  friends:    { backgroundColor: '#E8F0E4', borderColor: '#A8C4A0' },
  activities: { backgroundColor: '#F5E4D8', borderColor: '#D4A888' },
  mood:       { backgroundColor: '#FDF0D4', borderColor: '#D4B860' },
  learn:      { backgroundColor: '#EAE4F4', borderColor: '#B4A8D8' },
};

// Ordered array — use for cycling tile colors across lists (index % 4)
export const USER_TILE_CYCLE = [
  USER_TILES.friends,
  USER_TILES.activities,
  USER_TILES.mood,
  USER_TILES.learn,
];

export const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
];

export const COMPREHENSION_LEVELS = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'complex', label: 'Complex' },
  { value: 'fluent', label: 'Fluent' },
];

export const GENDERS = ['Male', 'Female', 'Prefer not to say'];

// Character limits for Create / Edit Event (shared so both forms stay in sync)
export const EVENT_NAME_MAX        = 40;
export const EVENT_VENUE_MAX       = 40;
export const EVENT_DESCRIPTION_MAX = 150;
export const EVENT_DURATION_MAX    = 10;
export const EVENT_NAME_SEARCH_MAX = 30;   // 'Search by name' box on the Events list (all tabs)

// Character limits for discussions (Create / Edit post sheet and the reply box)
export const DISCUSSION_TOPIC_MAX   = 40;
export const DISCUSSION_DETAILS_MAX = 150;
export const DISCUSSION_REPLY_MAX   = 100;
// Schedule classes all show this one icon (guardian schedule, learner home, reminders). No per-class
// emoji: the keyword → emoji list was removed (2026-11-25). The DB emoji column keeps its '📅' default.
export const CLASS_ICON = '🕒';   // was 📅 — Apple's 📅 always shows "JUL 17", misleading (2026-11-28)
export const CLASS_NAME_MAX = 25;   // Schedule: class name (weekly and one-off)
// Guardian password boxes (sign-up, reset, login, Reset PIN): typing limit only — the rules
// (min length, upper / lower / digit) stay in lib/validators.ts. Supabase Auth's own max is 72.
export const PASSWORD_MAX_LENGTH = 64;
export const DISCUSSION_ARCHIVE_MONTHS = 4;      // Discussions list loads only the last N months. Hard-coded: fetching app_settings.discussion_archive_months first added a wait before the list query (admin field kept for later)
export const DISCUSSION_TITLE_SEARCH_MAX = 30;   // 'Search by title' box (All / My tabs)
export const TUTORIAL_NAME_SEARCH_MAX = 30;      // 'Search by name' boxes in Tutorials (Search / My Tutorials / Pending)

export const LANGUAGES = [
  'English', 'Spanish', 'French', 'German', 'Mandarin',
  'Hindi', 'Arabic', 'Portuguese', 'Russian', 'Japanese',
];

export const TUTORIAL_TARGET_SKILLS = [
  'Speech & Communication',
  'Motor Skills',
  'Daily Living',
  'Social Skills',
  'Numeracy & Literacy',
  'Emotional Regulation',
];

export const TUTORIAL_VISUAL_STYLES = ['2D Animation', '3D Cartoon', 'Real Human'];
export const TUTORIAL_IMAGE_STYLES = ['Simple & Bold', 'Detailed', 'Symbol-Based'];
export const TUTORIAL_AUDIO = ['None', 'Calm Music', 'Upbeat Music'];
export const TUTORIAL_DURATIONS = [15, 20, 25, 30];
export const TUTORIAL_COMPREHENSION = ['easy', 'medium', 'complex', 'fluent'];

// The app is California-only for now — state fields are hardcoded/disabled
// to this value rather than offering a dropdown of all US states.
export const FIXED_STATE = 'California';

export { CA_COUNTIES } from './caCounties';

export const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California',
  'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia',
  'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland',
  'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri',
  'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey',
  'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
  'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina',
  'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont',
  'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
];

// ── Learner minimum age (Create / Edit learner) ───────────────────────────────
// Co-Heart is for teens and young adults; learners must be 13 or older.

export const LEARNER_MIN_AGE = 13;

/** Guardian name length (sign-up, Edit Profile, and the guardian-name search filter). */
export const GUARDIAN_NAME_MAX = 20;
export const GUARDIAN_MESSAGE_MAX = 100;   // Guardian chat: one message

/** Latest date of birth allowed for a learner (today minus LEARNER_MIN_AGE years) — the date picker's maximum. */
export function learnerLatestDob(): Date {
  const d = new Date();
  d.setFullYear(d.getFullYear() - LEARNER_MIN_AGE);
  return d;
}

/** True if a learner born on `dob` is at least LEARNER_MIN_AGE today. */
export function isLearnerOldEnough(dob: Date): boolean {
  return dob.getTime() <= learnerLatestDob().getTime();
}

export const LEARNER_AGE_ALERT = {
  title: `Learner must be ${LEARNER_MIN_AGE} or older`,
  message: 'Co-Heart is designed for teens and young adults with intellectual and developmental disabilities.',
};

export function calcAge(dob: string | null | undefined): number | null {
  if (!dob) return null;
  const birth = new Date(dob + 'T12:00:00');
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

/** Monthly tutorial quota key 'YYYY-MM' — the phone's LOCAL month. toISOString() is UTC and rolled over
 *  to next month at 4–5 pm on the last day in California. Servers use the California month
 *  (functions/_shared/quotaMonth.ts) — the same for California users. */
export function localQuotaMonth(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
