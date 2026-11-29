import React, { useEffect, useRef, useState } from 'react';
import {
  Modal, View, FlatList, Image, TouchableOpacity, StyleSheet, useWindowDimensions,
  AccessibilityInfo, ImageSourcePropType, NativeSyntheticEvent, NativeScrollEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AppText from './AppText';
import { BRAND_LOGO, BRAND_TAGLINE, BRAND_TAGLINE_STYLE } from './AppLogo';
import {
  NICO, TEXT_STYLE, SPACING, RADIUS, BTN_SIZE, BTN_VARIANT, FONT_SIZE, FONT_WEIGHT,
  BUTTERFLY_BORDER, BUTTERFLY_TILES,
} from '../constants/theme';

type Who = 'guardian' | 'learner';

// Darker versions of the butterfly colours, readable as text on the light slide backgrounds
const INK = ['#127C73', '#B45F00', '#A8407F', '#2F7D60', '#B8481F', '#6B43A0'] as const;
const WHO: Record<Who, { label: string; dot: string; ink: string; bg: string }> = {
  guardian: { label: 'Guardian', dot: NICO.teal,   ink: '#127C73', bg: NICO.tealLight },
  learner:  { label: 'Learner',  dot: NICO.orange, ink: '#B45F00', bg: NICO.orangeLight },
};

type Slide = {
  key: string;
  title: string;
  body: string;
  /** 1–3 phone screenshots (portrait), shown side by side. Without any, a placeholder with `emoji` is shown. */
  images?: ImageSourcePropType[];
  /** Optional small heading above each screenshot (same order as `images`). */
  labels?: string[];
  /** Whose screen each screenshot is (same order as `images`), shown as a Guardian / Learner tag under it; null = no tag. */
  who?: (Who | null)[];
  /** Three-screenshot slides only: how far down the middle phone sits, as a fraction of the phone height (default 0.2). */
  stagger?: number;
  /** Opening / closing card (like the web walkthrough): logo + this tagline + body, no screenshots. */
  card?: { tagline: string; motto?: string };   // motto: an extra bold line under the body
  /** Small coloured heading above the title (like the web walkthrough's eyebrow). */
  eyebrow: string;
  emoji: string;
};

/**
 * Intro tour (same scenes and captions as the web walkthrough). Screenshots are in assets/intro/
 * (test accounts only). The developer ⚙️ button was painted out / the footer bar cropped off in some.
 */
const SLIDES: Slide[] = [
  {
    key: 'welcome',
    card: { tagline: BRAND_TAGLINE, motto: 'Plan. Learn. Connect. Together.' },
    eyebrow: '',
    title: 'Co-Heart',
    body: 'One app for guardians & their IDD learner',
    emoji: '💛',
  },
  {
    key: 'two-views',
    eyebrow: 'One app, two views',
    who: [null, 'guardian'],
    title: 'Pick who is using Co-Heart',
    body: 'Learners get their own simple, safe space. Guardians open a dashboard behind a PIN, with tutorials, connections, discussions and events in one place.',
    images: [require('../../assets/intro/choose-user.jpg'), require('../../assets/intro/guardian-dashboard.jpg')],
    emoji: '👥',
  },
  {
    key: 'tutorials',
    eyebrow: 'Tutorials',
    who: ['guardian', 'learner', 'guardian'],
    title: 'Describe a skill, get a tutorial',
    body: 'Create illustrated, narrated tutorials with AI, or add ones other families made. Your learner watches them in their own simple view.',
    // Middle (front) phone = what the learner sees when they open a tutorial
    images: [
      require('../../assets/intro/tutorial-library.jpg'),
      require('../../assets/intro/learner-tutorial.jpg'),
      require('../../assets/intro/create-tutorial.jpg'),
    ],
    labels: ['Library', 'Learner View', 'Create'],
    stagger: 0.3,   // learner's screen sits a bit lower than on the Community slide
    emoji: '📚',
  },
  {
    key: 'routine',
    eyebrow: 'Daily routine',
    who: ['guardian', 'guardian'],
    title: 'Plan the day',
    body: 'Classes repeat every week, and you can add one-off events. Set up a simple daily routine: every tick is a small win you can celebrate together.',
    images: [require('../../assets/intro/schedule.jpg'), require('../../assets/intro/activities.jpg')],
    labels: ['Schedule', 'Activities'],
    emoji: '🗓️',
  },
  {
    key: 'community',
    eyebrow: 'Community',
    who: ['guardian', 'guardian', 'guardian'],
    title: 'Connect with families nearby',
    body: 'Message other guardians, share stories in discussions and join local events. Report or block at any time.',
    images: [
      require('../../assets/intro/connections.jpg'),
      require('../../assets/intro/discussions.jpg'),
      require('../../assets/intro/events.jpg'),
    ],
    labels: ['Connections', 'Discussions', 'Events'],
    emoji: '🤝',
  },
  {
    key: 'friends',
    eyebrow: 'Friends',
    who: ['guardian', 'learner'],
    title: 'Friends you approve for your learner',
    body: 'Search learners by name or county, and approve every friendship. Your learner sees their friends’ moods and interests at a glance.',
    images: [require('../../assets/intro/find-friends.jpg'), require('../../assets/intro/learner-friends.jpg')],
    emoji: '🫶',
  },
  {
    key: 'learner',
    eyebrow: 'Learner view',
    who: ['learner', 'learner'],
    title: 'Big buttons, today’s plan',
    body: 'Classes happening now, daily activities and learning, each with read-aloud. Learners share how they feel with one tap.',
    images: [require('../../assets/intro/learner-home.jpg'), require('../../assets/intro/learner-mood.jpg')],
    emoji: '🏠',
  },
  {
    key: 'chat',
    eyebrow: 'Safe chat',
    who: ['learner', 'learner'],
    title: 'Picture symbols, no open typing',
    body: 'Learners chat with symbols and ready-made phrases from their communication board. Guardian controls stay behind a PIN.',
    images: [require('../../assets/intro/learner-chat.jpg'), require('../../assets/intro/aac-board.jpg')],
    emoji: '💬',
  },
  {
    key: 'closing',
    card: { tagline: 'Every small step matters & no one takes it alone.' },
    eyebrow: '',
    title: 'Co-Heart',
    body: 'Ready? Create your account and take the first step together.',
    emoji: '💛',
  },
];

type Props = { visible: boolean; onClose: () => void };

/**
 * Full-screen intro slideshow, opened from the "How Co-Heart works" link on the Login screen
 * (under Create Account). Skip / Get started close it (back to Login).
 */
export default function IntroSlideshow({ visible, onClose }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  // Always start from the first slide when reopened
  useEffect(() => {
    if (visible) { setIndex(0); listRef.current?.scrollToOffset({ offset: 0, animated: false }); }
  }, [visible]);

  const isLast = index === SLIDES.length - 1;
  const noNote = !!SLIDES[index]?.card;
  const btnWidth = Math.max(Math.min(width - SPACING.xl * 2, 520) * 0.33, 165);   // the sample-accounts note only applies to slides with screenshots

  function finish() {
    onClose();
  }

  function next() {
    if (isLast) { finish(); return; }
    const to = index + 1;
    listRef.current?.scrollToIndex({ index: to, animated: !reduceMotion });
    setIndex(to);
  }

  function onScrollEnd(e: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  }

  // Screenshots: up to 3 side by side, each sized to its image's real shape, all fitting the
  // available width and at most maxH tall (leaves room for the text below)
  const maxH = Math.min(height * 0.44, 500);
  const avail = Math.min(width - SPACING.xl * 2, 720);
  const GAP = SPACING.sm;
  function frameSizes(images: ImageSourcePropType[]) {
    const ratios = images.map(img => {
      const a = Image.resolveAssetSource(img);
      return a?.width && a?.height ? a.width / a.height : 0.5;
    });
    // Common height so the row fits: sum(widths) + gaps <= avail, and height <= maxH
    const h = Math.min(maxH, (avail - GAP * (images.length - 1)) / ratios.reduce((s, r) => s + r, 0));
    return ratios.map(r => ({ width: h * r, height: h }));
  }

  // Three screenshots: a staggered, overlapping layout so each phone is much bigger than in one row —
  // left and right at the top, the middle one lower and in front. Returns each phone's size + position.
  const STAGGER = 0.2;      // middle phone sits this fraction of the phone height lower
  const PHONE_W = 0.44;     // each phone is this fraction of the available width (they overlap)
  function staggerLayout(images: ImageSourcePropType[], stagger = STAGGER) {
    const ratios = images.map(img => {
      const a = Image.resolveAssetSource(img);
      return a?.width && a?.height ? a.width / a.height : 0.5;
    });
    const avgRatio = ratios.reduce((s, r) => s + r, 0) / ratios.length;
    const h = Math.min(maxH * 1.15, (avail * PHONE_W) / avgRatio);
    const sizes = ratios.map(r => ({ width: h * r, height: h }));
    const totalW = avail;
    const lefts = [0, (totalW - sizes[1].width) / 2, totalW - sizes[2].width];
    const tops = [0, h * stagger, 0];
    return { sizes, lefts, tops, h, totalW, stagger };
  }

  return (
    <Modal visible={visible} animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={finish} presentationStyle="fullScreen">
      <View style={[s.root, { paddingTop: insets.top, paddingBottom: insets.bottom + SPACING.base }]}>
        <View style={s.topBar}>
          {/* Skip on every slide, including the last (Get started also closes the tour there) */}
          <TouchableOpacity onPress={finish} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityRole="button">
            <AppText style={s.skip}>Skip</AppText>
          </TouchableOpacity>
        </View>

        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={sl => sl.key}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          renderItem={({ item, index: si }) => {
            const tile = BUTTERFLY_TILES[si % BUTTERFLY_TILES.length];
            const ink = INK[si % INK.length];
            return (
            <View style={[s.slide, { width }]} accessible accessibilityLabel={item.card ? `${item.title}. ${item.card.tagline}. ${item.body}${item.card.motto ? `. ${item.card.motto}` : ''}` : `${item.eyebrow}. ${item.title}. ${item.body}`}>
              {/* Each slide gets its own soft colour wash from the butterfly palette */}
              <LinearGradient colors={[tile.bg, NICO.screenBg]} style={StyleSheet.absoluteFill} pointerEvents="none" />
              {item.card ? (
                <View style={s.card}>
                  <Image source={BRAND_LOGO} style={{ width: Math.min(width * 0.55, 240), height: Math.min(width * 0.55, 240) }} resizeMode="contain" accessibilityIgnoresInvertColors />
                  {/* One line: shrinks the font a little if needed rather than wrapping */}
                  <AppText style={[BRAND_TAGLINE_STYLE, s.cardTagline]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{item.card.tagline}</AppText>
                  <AppText style={s.cardBody}>{item.body}</AppText>
                  {item.card.motto && <AppText style={[s.cardMotto, { color: ink }]}>{item.card.motto}</AppText>}
                  {si === SLIDES.length - 1 && (
                    <TouchableOpacity style={[s.btn, s.cardBtn, { width: btnWidth }]} onPress={finish} activeOpacity={0.85} accessibilityRole="button">
                      <AppText style={s.btnText}>Get started</AppText>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (<>
              {/* Eyebrow + title above the screenshots, in the brand's Raleway Bold Italic (as the logo tagline) */}
              <View style={s.header}>
                <AppText style={[s.eyebrow, { color: ink }]}>{item.eyebrow}</AppText>
                <AppText style={s.title}>{item.title}</AppText>
              </View>
              {item.images?.length ? (
                // Height follows the screenshots themselves (a fixed max height left a gap above them
                // whenever the row was limited by the screen width instead)
                item.images.length === 3 ? (() => {
                  const L = staggerLayout(item.images!, item.stagger);
                  const colH = (item.labels ? LABEL_H : 0) + L.h + TAG_H;
                  return (
                    <View style={{ width: L.totalW, height: colH + L.h * L.stagger }}>
                      {L.sizes.map((size, k) => (
                        <View key={k} style={[s.shotCol, { position: 'absolute', left: L.lefts[k], top: L.tops[k], zIndex: k === 1 ? 2 : 1 }]}>
                          {item.labels && (
                            <AppText style={[s.shotLabel, s.shotLabelPill, { color: ink }]} numberOfLines={1}>{item.labels[k]}</AppText>
                          )}
                          <LinearGradient colors={[...BUTTERFLY_BORDER.colors]} start={BUTTERFLY_BORDER.start} end={{ x: 1, y: 1 }} style={[s.frameEdge, k === 1 && s.frameFront]}>
                            <View style={[s.frame, { width: size.width - 6, height: size.height - 6 }]}>
                              <Image source={item.images![k]} style={s.screenshot} resizeMode="cover" />
                            </View>
                          </LinearGradient>
                          {item.who?.[k] && (
                            <View style={[s.whoTag, { backgroundColor: WHO[item.who[k]].bg }]}>
                              <View style={[s.whoDot, { backgroundColor: WHO[item.who[k]].dot }]} />
                              <AppText style={[s.whoText, { color: WHO[item.who[k]].ink }]}>{WHO[item.who[k]].label}</AppText>
                            </View>
                          )}
                        </View>
                      ))}
                    </View>
                  );
                })() :
                <View style={s.shots}>
                  {frameSizes(item.images).map((size, k) => (
                    <View key={k} style={s.shotCol}>
                      {item.labels && <AppText style={[s.shotLabel, { color: ink }]} numberOfLines={1}>{item.labels[k]}</AppText>}
                      {/* Rainbow edge around each phone, like the app's butterfly borders */}
                      <LinearGradient colors={[...BUTTERFLY_BORDER.colors]} start={BUTTERFLY_BORDER.start} end={{ x: 1, y: 1 }} style={s.frameEdge}>
                        <View style={[s.frame, { width: size.width - 6, height: size.height - 6 }]}>
                          <Image source={item.images![k]} style={s.screenshot} resizeMode="cover" />
                        </View>
                      </LinearGradient>
                      {item.who?.[k] ? (
                        <View style={[s.whoTag, { backgroundColor: WHO[item.who[k]].bg }]}>
                          <View style={[s.whoDot, { backgroundColor: WHO[item.who[k]].dot }]} />
                          <AppText style={[s.whoText, { color: WHO[item.who[k]].ink }]}>{WHO[item.who[k]].label}</AppText>
                        </View>
                      ) : item.who ? (
                        // No tag for this screenshot: an invisible copy keeps the exact same space, so the phones stay level
                        <View style={[s.whoTag, s.whoHidden]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                          <View style={s.whoDot} />
                          <AppText style={s.whoText}>{WHO.guardian.label}</AppText>
                        </View>
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : (
                <View style={[s.frame, { width: maxH * 0.48, height: maxH }]}>
                  <AppText style={s.placeholderEmoji}>{item.emoji}</AppText>
                </View>
              )}
              <View style={s.textBlock}>
                <AppText style={s.body}>{item.body}</AppText>
              </View>
              </>)}
            </View>
            );
          }}
        />

        {/* Shown on every slide: the screenshots come from test accounts, so the names aren't real families */}
        {/* (not on the Welcome / closing slides — they have no screenshots) */}
        <AppText style={[s.sampleNote, noNote && s.sampleNoteHidden]} accessibilityElementsHidden={noNote} importantForAccessibility={noNote ? 'no-hide-descendants' : 'auto'}>Screens show sample accounts, not real families.</AppText>

        <View style={s.dots} accessibilityLabel={`Slide ${index + 1} of ${SLIDES.length}`}>
          {SLIDES.map((sl, i) => (
            <View key={sl.key} style={[s.dot, i === index && [s.dotActive, { backgroundColor: INK[i % INK.length] }]]} />
          ))}
        </View>

        {/* Next on every slide except the last — there, Get started sits under the closing text instead.
            An invisible copy keeps the space so the dots don't move. */}
        <TouchableOpacity
          style={[s.btn, { width: btnWidth }, isLast && s.btnHidden]}
          onPress={next} disabled={isLast} activeOpacity={0.85} accessibilityRole="button"
          accessibilityElementsHidden={isLast} importantForAccessibility={isLast ? 'no-hide-descendants' : 'auto'}
        >
          <AppText style={s.btnText}>Next</AppText>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

/** Brand script-style font (already loaded in App.tsx; used for the logo tagline). */
const FANCY_FONT = 'Raleway_700Bold_Italic';

const LABEL_H = 22;   // space for the small heading above a screenshot
const TAG_H = 34;     // space for the Guardian / Learner tag under a screenshot (staggered layout)

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: NICO.screenBg },
  topBar: { height: 44, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: SPACING.lg },
  skip:   { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.extraBold, color: NICO.text },

  slide: { alignItems: 'center', paddingHorizontal: SPACING.xl, paddingTop: SPACING.sm },
  frame: {
    borderRadius: RADIUS.xl, overflow: 'hidden',
    backgroundColor: NICO.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  screenshot:       { width: '100%', height: '100%' },
  shots:     { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: SPACING.sm },
  shotCol:   { alignItems: 'center' },
  shotLabel: { height: LABEL_H, fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.black, letterSpacing: 0.6, textTransform: 'uppercase' },
  frameEdge: { padding: 3, borderRadius: RADIUS.xl + 3 },
  // Staggered layout: the front (middle) phone gets a shadow; labels get a pill so they stay readable over a phone
  frameFront:    { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.22, shadowRadius: 12, elevation: 8 },
  shotLabelPill: { height: undefined, backgroundColor: NICO.surface, borderRadius: RADIUS.full, paddingHorizontal: SPACING.sm, paddingVertical: 2, marginBottom: 2, overflow: 'hidden' },
  whoTag:    { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: SPACING.xs + 2, paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  whoDot:    { width: 7, height: 7, borderRadius: 4 },
  whoHidden: { opacity: 0 },
  whoText:   { fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.extraBold },
  placeholderEmoji: { fontSize: 72 },
  // Opening / closing card
  card:        { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.base, paddingBottom: SPACING['2xl'] },
  cardTagline: { fontSize: FONT_SIZE.xl, textAlign: 'center', lineHeight: FONT_SIZE.xl * 1.4 },
  cardMotto:   { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.black, textAlign: 'center', letterSpacing: 0.3 },
  cardBody:    { ...TEXT_STYLE.body, color: NICO.text, fontWeight: FONT_WEIGHT.semiBold, textAlign: 'center', lineHeight: FONT_SIZE.lg * 1.45, maxWidth: 420 },

  textBlock: { maxWidth: 520, marginTop: SPACING.lg, alignItems: 'center' },
  header:    { maxWidth: 520, alignItems: 'center', marginTop: SPACING.xl, marginBottom: SPACING.md },
  // No fontWeight on these two: the custom family sets the weight (a fontWeight can make iOS/Android swap the font)
  eyebrow:   { fontFamily: FANCY_FONT, fontSize: FONT_SIZE.md, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 2 },
  title:     { fontFamily: FANCY_FONT, fontSize: FONT_SIZE['3xl'] * 1.15, color: NICO.text, textAlign: 'center' },
  body:      { ...TEXT_STYLE.body, color: NICO.text, fontWeight: FONT_WEIGHT.semiBold, textAlign: 'center', lineHeight: FONT_SIZE.lg * 1.45 },

  sampleNoteHidden: { opacity: 0 },   // keeps its space, so the dots and button don't jump
  sampleNote: { fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.semiBold, color: NICO.textMuted, fontStyle: 'normal', textAlign: 'center', marginBottom: SPACING.sm, paddingHorizontal: SPACING.xl },
  dots:      { flexDirection: 'row', justifyContent: 'center', gap: SPACING.sm, marginBottom: SPACING.lg },
  dot:       { width: 8, height: 8, borderRadius: 4, backgroundColor: NICO.border },
  dotActive: { width: 22 },

  // 30% of the old full width (min 150 so “Get started” fits); butterfly purple (white text ≈3.6:1, OK for large bold text)
  btn:     { ...BTN_SIZE.lg, ...BTN_VARIANT.primary, backgroundColor: NICO.purple, shadowColor: NICO.purple, alignSelf: 'center' },
  btnHidden: { opacity: 0 },
  cardBtn:   { marginTop: SPACING.sm },
  btnText: { ...TEXT_STYLE.buttonPrimary },
});
