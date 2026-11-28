import React, { useEffect, useMemo, useState } from 'react';
import {
  View, TouchableOpacity, StyleSheet, ScrollView,
  TextInput, Alert, ActivityIndicator, Modal, FlatList,
  KeyboardAvoidingView, Platform, Pressable,
} from 'react-native';
import { CLASS_ICON, CLASS_NAME_MAX } from '../../constants';
import AppText from '../../components/AppText';
import RainbowDivider from '../../components/RainbowDivider';
import GuardianFloatingTabBar from '../../components/GuardianFloatingTabBar';
import useNicoHeader from '../../hooks/useNicoHeader';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { GuardianNavParamList } from '../../navigation';
import { ScheduleTemplate, ScheduleEvent } from '../../types';
import {
  NICO, TEXT_STYLE, SPACING, RADIUS, SHADOW, FONT_SIZE, FONT_WEIGHT,
  BTN_SIZE, BTN_VARIANT, BUTTERFLY_TILES, scale,
} from '../../constants/theme';

type Route = RouteProp<GuardianNavParamList, 'UserSchedule'>;
type Nav   = NativeStackNavigationProp<GuardianNavParamList>;

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Preset times every 30 min from 6 AM to 9 PM
const TIMES: string[] = [];
for (let h = 6; h <= 21; h++) {
  TIMES.push(`${h > 12 ? h - 12 : h === 0 ? 12 : h}:00 ${h < 12 ? 'AM' : 'PM'}`);
  if (h < 21) TIMES.push(`${h > 12 ? h - 12 : h === 0 ? 12 : h}:30 ${h < 12 ? 'AM' : 'PM'}`);
}

function formatTime(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}

function parseTimeToDb(display: string): string {
  const [time, period] = display.split(' ');
  let [h, m] = time.split(':').map(Number);
  if (period === 'PM' && h !== 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:00`;
}

function formatDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateLong(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// Local date, not UTC: toISOString() would give tomorrow's date in the California evening
function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Tomorrow (local) — earliest date an edited one-off class can move to
function tomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Next date (local) that falls on weekday `dow` (0 = Sunday) — today if today is that day.
// Default "Valid from" for a weekly class, so a Tuesday class doesn't start on a Wednesday.
function nextWeekdayIso(dow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + ((dow - d.getDay() + 7) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Same rule as Postgres `date + interval 'n months'` (the max_3_months check in 013): clamp to the
// month's last day — Nov 29 + 3 → Feb 28, not Mar 1 (JS setMonth rolls over, which failed the check).
function addMonths(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const target  = new Date(y, m - 1 + n, 1);                                       // 1st of target month
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d, lastDay));
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`;
}

// Every date from `min` to `max` (inclusive, local dates). Each picker gets its own range — was one
// fixed list (today → +90 days), so "Until" couldn't reach Valid from + 3 months.
function dateRange(min: string, max: string): string[] {
  const dates: string[] = [];
  const [y, m, d] = min.split('-').map(Number);
  const cur = new Date(y, m - 1, d);
  for (let iso = min; iso <= max; ) {
    dates.push(iso);
    cur.setDate(cur.getDate() + 1);
    iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
  }
  return dates;
}

// ── Sub-components ────────────────────────────────────────────────────────

function TimePicker({
  value, onChange,
}: { value: string; onChange: (v: string) => void }) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <TouchableOpacity style={s.fbox} onPress={() => setVisible(true)}>
        <AppText style={s.fboxText}>{value}</AppText>
      </TouchableOpacity>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <TouchableOpacity style={s.pickerOverlay} activeOpacity={1} onPress={() => setVisible(false)}>
          <View style={s.pickerCard}>
            <AppText style={s.pickerTitle}>Select time</AppText>
            <FlatList
              data={TIMES}
              keyExtractor={t => t}
              style={{ maxHeight: 260 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[s.pickerItem, value === item && s.pickerItemSel]}
                  onPress={() => { onChange(item); setVisible(false); }}
                >
                  <AppText style={[s.pickerItemTxt, value === item && s.pickerItemTxtSel]}>{item}</AppText>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

function DatePicker({
  value, onChange, minDate, maxDate,
}: { value: string; onChange: (v: string) => void; minDate: string; maxDate: string }) {
  const [visible, setVisible] = useState(false);
  const options = useMemo(() => dateRange(minDate, maxDate), [minDate, maxDate]);
  return (
    <>
      <TouchableOpacity style={s.fbox} onPress={() => setVisible(true)}>
        <AppText style={s.fboxText}>{formatDate(value)}</AppText>
      </TouchableOpacity>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <TouchableOpacity style={s.pickerOverlay} activeOpacity={1} onPress={() => setVisible(false)}>
          <View style={s.pickerCard}>
            <AppText style={s.pickerTitle}>Select date</AppText>
            <FlatList
              data={options}
              keyExtractor={d => d}
              style={{ maxHeight: 260 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[s.pickerItem, value === item && s.pickerItemSel]}
                  onPress={() => { onChange(item); setVisible(false); }}
                >
                  <AppText style={[s.pickerItemTxt, value === item && s.pickerItemTxtSel]}>
                    {formatDateLong(item)}
                  </AppText>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

function RequiredLabel({ text }: { text: string }) {
  return <AppText style={s.fieldLabel}>{text}<AppText style={s.required}> *</AppText></AppText>;
}

// ── Main screen ───────────────────────────────────────────────────────────

export default function UserScheduleScreen() {
  const route      = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const { userId } = route.params;
  const { guardian } = useAuth();

  // Header shows just "Schedule" (navigator title) — no learner name; the info note explains the page
  useNicoHeader(navigation);

  const [tab, setTab] = useState<'weekly' | 'oneoff'>('weekly');
  const [templates, setTemplates] = useState<ScheduleTemplate[]>([]);
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [loading, setLoading] = useState(true);

  // Weekly sheet state
  const [weeklySheet, setWeeklySheet] = useState(false);
  const [addDay, setAddDay] = useState(1);
  // Editing an existing weekly class (null = adding). Its day never changes.
  const [editingId, setEditingId] = useState<string | null>(null);
  // Edit of a class whose Valid from is today or earlier: dates locked, only name + times editable
  const [datesLocked, setDatesLocked] = useState(false);
  const [wTitle, setWTitle] = useState('');
  const [wStart, setWStart] = useState('9:00 AM');
  const [wEnd, setWEnd] = useState('10:00 AM');
  const [wFrom, setWFrom] = useState(todayIso);
  const [wUntil, setWUntil] = useState(() => addMonths(todayIso(), 3));
  // Has the guardian picked "Until" themselves in this sheet? Until follows Valid from + 3 months until then.
  const [untilEdited, setUntilEdited] = useState(false);
  const [wSaving, setWSaving] = useState(false);

  // One-off sheet state
  const [oneoffSheet, setOneoffSheet] = useState(false);
  const [ooMode, setOoMode] = useState<'new' | 'cancel'>('new');
  // Editing a future one-off class (null = adding). Cancellations and today's one-offs aren't editable.
  const [ooEditingId, setOoEditingId] = useState<string | null>(null);
  const [ooDate, setOoDate] = useState(todayIso);
  const [ooTitle, setOoTitle] = useState('');
  const [ooStart, setOoStart] = useState('9:00 AM');
  const [ooEnd, setOoEnd] = useState('10:00 AM');
  const [cancelTemplateId, setCancelTemplateId] = useState<string | null>(null);
  const [ooSaving, setOoSaving] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    if (!guardian) return;
    const [{ data: tmpl }, { data: evts }] = await Promise.all([
      // p_today = the phone's local date (migration 101): DB current_date is UTC, a day ahead in the
      // California evening. Weekly: only classes not yet ended; One-off: from today on.
      supabase.rpc('get_guardian_templates', { p_guardian_id: guardian.id, p_user_id: userId, p_today: todayIso() }),
      supabase.rpc('get_schedule_events',    { p_guardian_id: guardian.id, p_user_id: userId, p_today: todayIso() }),
    ]);
    setTemplates((tmpl || []) as ScheduleTemplate[]);
    setEvents((evts || []) as ScheduleEvent[]);
    setLoading(false);
  }

  function openWeeklySheet(dow: number) {
    setEditingId(null); setDatesLocked(false);
    setAddDay(dow);
    setWTitle('');
    setWStart('9:00 AM'); setWEnd('10:00 AM');
    const from = nextWeekdayIso(dow);   // first occurrence of the tapped day, not today
    setWFrom(from); setWUntil(addMonths(from, 3)); setUntilEdited(false);
    setWeeklySheet(true);
  }
  // Tap a class card → same sheet, pre-filled. Started (Valid from ≤ today) → dates locked.
  function openEditWeeklySheet(t: ScheduleTemplate) {
    setEditingId(t.id);
    setDatesLocked(t.valid_from <= todayIso());
    setAddDay(t.day_of_week);
    setWTitle(t.title);
    setWStart(formatTime(t.start_time)); setWEnd(formatTime(t.end_time));
    setWFrom(t.valid_from); setWUntil(t.valid_until);
    setUntilEdited(true);   // an existing Until is a deliberate choice — keep it unless out of range
    setWeeklySheet(true);
  }


  // Valid from changed: Until follows (Valid from + 3 months) unless the guardian picked Until
  // themselves — then it's kept, and only reset if it's now outside Valid from … +3 months.
  function changeWFrom(v: string) {
    setWFrom(v);
    setWUntil(u => (untilEdited && u >= v && u <= addMonths(v, 3)) ? u : addMonths(v, 3));
  }

  function changeWUntil(v: string) {
    setWUntil(v);
    setUntilEdited(true);
  }

  function openOneoffSheet() {
    setOoEditingId(null);
    setOoMode('new'); setOoDate(todayIso());
    setOoTitle('');
    setOoStart('9:00 AM'); setOoEnd('10:00 AM');
    setCancelTemplateId(null);
    setOneoffSheet(true);
  }
  // ✏️ on a future one-off class → same sheet, pre-filled, "new class" mode only
  function openEditOneoff(ev: ScheduleEvent) {
    setOoEditingId(ev.id);
    setOoMode('new');
    setOoDate(ev.event_date);
    setOoTitle(ev.title);
    setOoStart(formatTime(ev.start_time)); setOoEnd(formatTime(ev.end_time));
    setCancelTemplateId(null);
    setOneoffSheet(true);
  }


  async function saveWeeklyClass() {
    if (!guardian) return;
    if (!wTitle.trim()) { Alert.alert('', 'Please enter a class name'); return; }
    if (parseTimeToDb(wEnd) <= parseTimeToDb(wStart)) { Alert.alert('', 'End time must be after start time'); return; }
    setWSaving(true);
    const { error } = await supabase.rpc('upsert_schedule_template', {
      p_guardian_id: guardian.id,
      p_user_id:     userId,
      p_day_of_week: addDay,
      p_start_time:  parseTimeToDb(wStart),
      p_end_time:    parseTimeToDb(wEnd),
      p_title:       wTitle.trim(),
      p_emoji:       CLASS_ICON,   // still required by the RPC; every class uses the same icon
      p_valid_from:  wFrom,
      p_valid_until: wUntil,
      p_template_id: editingId,   // null = add; set = update this class (and its cancellations' name / times)
    });
    setWSaving(false);
    if (error) { Alert.alert('Error', error.message); return; }
    setWeeklySheet(false);
    load();
  }

  async function deleteTemplate(id: string) {
    if (!guardian) return;
    Alert.alert('Remove class', 'This removes the weekly class and its One-off cancellations. Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          await supabase.rpc('delete_schedule_template', { p_guardian_id: guardian.id, p_template_id: id });
          load();
        },
      },
    ]);
  }

  async function saveOneoffEvent() {
    if (!guardian) return;
    const isCancellation = ooMode === 'cancel';
    if (!isCancellation && !ooTitle.trim()) { Alert.alert('', 'Please enter a class name'); return; }
    if (!isCancellation && parseTimeToDb(ooEnd) <= parseTimeToDb(ooStart)) { Alert.alert('', 'End time must be after start time'); return; }
    if (isCancellation && !cancelTemplateId) { Alert.alert('', 'Please select a class to cancel'); return; }

    // For cancellation, populate title/time from the template
    let title = ooTitle.trim();
    let start = parseTimeToDb(ooStart);
    let end = parseTimeToDb(ooEnd);

    if (isCancellation && cancelTemplateId) {
      const tmpl = templates.find(t => t.id === cancelTemplateId);
      if (tmpl) { title = tmpl.title; start = tmpl.start_time; end = tmpl.end_time; }
    }

    setOoSaving(true);
    if (ooEditingId) {
      // Edit a future one-off class (migration 104 refuses today / past, and cancellations)
      const { error: editError } = await supabase.rpc('update_schedule_event', {
        p_guardian_id: guardian.id,
        p_event_id:    ooEditingId,
        p_event_date:  ooDate,
        p_start_time:  start,
        p_end_time:    end,
        p_title:       title,
        p_today:       todayIso(),
      });
      setOoSaving(false);
      if (editError) {
        Alert.alert('Error', editError.message.includes('ONE_OFF_')
          ? 'This class can no longer be edited. Remove it and add a new one instead.'
          : editError.message);
        return;
      }
      setOneoffSheet(false);
      load();
      return;
    }
    const { error } = await supabase.rpc('add_schedule_event', {
      p_guardian_id:     guardian.id,
      p_user_id:         userId,
      p_event_date:      ooDate,
      p_start_time:      start,
      p_end_time:        end,
      p_title:           title,
      p_emoji:           CLASS_ICON,
      p_is_cancellation: isCancellation,
      p_template_id:     cancelTemplateId,
    });
    setOoSaving(false);
    if (error) { Alert.alert('Error', error.message); return; }
    setOneoffSheet(false);
    load();
  }

  async function deleteEvent(id: string) {
    if (!guardian) return;
    Alert.alert('Remove', 'Remove this event?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          await supabase.rpc('delete_schedule_event', { p_guardian_id: guardian.id, p_event_id: id });
          load();
        },
      },
    ]);
  }

  // Templates for a given day that are within the valid cancel date window
  function cancellableTemplatesForDate(date: string): ScheduleTemplate[] {
    const dow = new Date(date + 'T00:00:00').getDay();
    return templates.filter(
      t => t.day_of_week === dow && t.valid_from <= date && t.valid_until >= date,
    );
  }

  // ── Weekly tab ─────────────────────────────────────────────────────────

  function renderWeekly() {
    return (
      <ScrollView contentContainerStyle={s.tabContent}>
        {DAYS.map((day, dow) => {
          const dayTemplates = templates.filter(t => t.day_of_week === dow);
          const tileBg = BUTTERFLY_TILES[dow % BUTTERFLY_TILES.length].bg;
          return (
            <View key={dow} style={s.dayBlock}>
              {dayTemplates.length === 0 ? (
                <AppText style={[s.dayLabel, s.dayLabelEmpty]}>{day.toUpperCase()} - No Classes</AppText>
              ) : (
                <>
                  <AppText style={[s.dayLabel, s.dayLabelEmpty]}>{day.toUpperCase()}</AppText>
                  {dayTemplates.map(t => (
                    <TouchableOpacity
                      key={t.id}
                      style={[s.classCard, { backgroundColor: tileBg, borderColor: 'transparent' }]}
                      onPress={() => openEditWeeklySheet(t)}
                      activeOpacity={0.8}
                      accessibilityHint="Edit this class"
                    >
                      <AppText style={s.classEmoji}>{CLASS_ICON}</AppText>
                      <View style={s.classInfo}>
                        <AppText style={s.classTitle}>{t.title}</AppText>
                        <AppText style={s.classTime}>
                          {formatTime(t.start_time)} – {formatTime(t.end_time)}
                        </AppText>
                        {/* Third row: date range */}
                        <AppText style={s.classTime}>
                          {formatDate(t.valid_from)} – {formatDate(t.valid_until)}
                        </AppText>
                      </View>
                      {/* Edit (✏️, also by tapping the card) and remove (✕) */}
                      <View style={s.cardActions}>
                        <TouchableOpacity style={s.editBtn} onPress={() => openEditWeeklySheet(t)}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }} accessibilityLabel={`Edit ${t.title}`}>
                          <AppText style={s.editBtnTxt}>✏️</AppText>
                        </TouchableOpacity>
                        <TouchableOpacity style={s.delBtn} onPress={() => deleteTemplate(t.id)}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }} accessibilityLabel={`Remove ${t.title}`}>
                          <AppText style={s.delBtnTxt}>✕</AppText>
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  ))}
                </>
              )}
              <TouchableOpacity style={s.addDayBtn} onPress={() => openWeeklySheet(dow)}>
                <AppText style={s.addDayBtnTxt}>+ Add {DAYS_SHORT[dow]} class</AppText>
              </TouchableOpacity>
            </View>
          );
        })}
        <View style={{ height: 32 }} />
      </ScrollView>
    );
  }

  // ── One-off tab ────────────────────────────────────────────────────────

  function renderOneoff() {
    if (events.length === 0) {
      return (
        <View style={[s.center, { flex: 1 }]}>
          <AppText style={s.emptyEmoji}>✨</AppText>
          <AppText style={s.emptyTitle}>No one-off events</AppText>
          <AppText style={s.emptyHint}>Add a special class or cancel a recurring one</AppText>
        </View>
      );
    }
    return (
      <ScrollView contentContainerStyle={s.tabContent}>
        {events.map((ev, index) => {
          const tileBg = BUTTERFLY_TILES[index % BUTTERFLY_TILES.length].bg;
          // Only future one-off classes can be edited (not today's, not cancellations) — no ✏️ otherwise
          const editable = !ev.is_cancellation && ev.event_date > todayIso();
          return (
            <View key={ev.id}>
              <AppText style={s.ooDateLabel}>
                {formatDateLong(ev.event_date)}
                {ev.is_cancellation ? ' — cancellation' : ''}
              </AppText>
              <TouchableOpacity
                style={[s.classCard, ev.is_cancellation ? s.cancelCard : { backgroundColor: tileBg, borderColor: 'transparent' }]}
                onPress={editable ? () => openEditOneoff(ev) : undefined}
                disabled={!editable}
                activeOpacity={0.8}
              >
                <AppText style={s.classEmoji}>{ev.is_cancellation ? '🚫' : CLASS_ICON}</AppText>
                <View style={s.classInfo}>
                  <AppText style={[s.classTitle, ev.is_cancellation && { color: NICO.error }]}>{ev.title}</AppText>
                  <AppText style={[s.classTime, ev.is_cancellation && { color: NICO.error }]}>
                    {formatTime(ev.start_time)} – {formatTime(ev.end_time)}
                    {ev.is_cancellation ? '' : ' · One-off'}
                  </AppText>
                </View>
                {ev.is_cancellation && (
                  <View style={s.cancelBadge}><AppText style={s.cancelBadgeTxt}>CANCELLED</AppText></View>
                )}
                <View style={s.cardActions}>
                  {editable && (
                    <TouchableOpacity style={s.editBtn} onPress={() => openEditOneoff(ev)}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }} accessibilityLabel={`Edit ${ev.title}`}>
                      <AppText style={s.editBtnTxt}>✏️</AppText>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={s.delBtn} onPress={() => deleteEvent(ev.id)}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }} accessibilityLabel={`Remove ${ev.title}`}>
                    <AppText style={s.delBtnTxt}>✕</AppText>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            </View>
          );
        })}
        <View style={{ height: 32 }} />
      </ScrollView>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={NICO.primary} /></View>;

  const cancellable = cancellableTemplatesForDate(ooDate);

  return (
    <View style={s.container}>
      <RainbowDivider />

      <View style={s.topNoteBox}>
        <AppText style={[s.topNote, s.topNoteCenter]}>Set up schedule for learner's classes</AppText>
      </View>

      {/* Tab bar */}
      <View style={s.tabBar}>
        <TouchableOpacity style={[s.tab, tab === 'weekly' && s.tabActive]} onPress={() => setTab('weekly')} activeOpacity={0.75}>
          <AppText style={[s.tabTxt, tab === 'weekly' && s.tabTxtActive]}>{CLASS_ICON}  Repeats Weekly</AppText>
        </TouchableOpacity>
        <TouchableOpacity style={[s.tab, tab === 'oneoff' && s.tabActive]} onPress={() => setTab('oneoff')} activeOpacity={0.75}>
          <AppText style={[s.tabTxt, tab === 'oneoff' && s.tabTxtActive]}>✨  One-off</AppText>
        </TouchableOpacity>
      </View>

      <View style={s.tabPane}>
        {/* Add button for one-off tab */}
        {tab === 'oneoff' && (
          <View style={s.ooTopRow}>
            <TouchableOpacity style={s.addPill} onPress={openOneoffSheet} activeOpacity={0.8}>
              {/* Bigger "+" so it reads clearly next to "Add" */}
              <AppText style={s.addPillPlus}>+</AppText>
              <AppText style={s.addPillTxt}>Add</AppText>
            </TouchableOpacity>
          </View>
        )}

        {tab === 'weekly' ? renderWeekly() : renderOneoff()}
      </View>

      {/* ── Add Weekly Class sheet ── */}
      <Modal visible={weeklySheet} transparent animationType="slide" onRequestClose={() => setWeeklySheet(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={s.sheetOverlay}>
            {/* Tap outside the sheet to close */}
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setWeeklySheet(false)} accessibilityLabel="Close" />
            <View style={s.sheet}>
              <View style={s.sheetHandle} />
              <TouchableOpacity style={s.sheetClose} onPress={() => setWeeklySheet(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Close">
                <AppText style={s.sheetCloseTxt}>✕</AppText>
              </TouchableOpacity>
              {/* Scrollable so the Save button stays reachable when the keyboard takes up space */}
              <ScrollView style={s.sheetScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <AppText style={s.sheetTitle}>{editingId ? 'Edit' : 'Add'} {DAYS[addDay]} Class</AppText>

              <RequiredLabel text="Class name" />
              <TextInput
                style={s.fieldInput}
                value={wTitle}
                maxLength={CLASS_NAME_MAX}
                onChangeText={setWTitle}
                placeholder="e.g. Piano Lesson"
                placeholderTextColor={NICO.textMuted}
              />
              <AppText style={s.charCount}>{wTitle.length}/{CLASS_NAME_MAX}</AppText>

              <View style={s.fieldRow}>
                <View style={{ flex: 1 }}>
                  <RequiredLabel text="Start time" />
                  <TimePicker value={wStart} onChange={setWStart} />
                </View>
                <View style={{ flex: 1 }}>
                  <RequiredLabel text="End time" />
                  <TimePicker value={wEnd} onChange={setWEnd} />
                </View>
              </View>

              <View style={s.fieldRow}>
                <View style={{ flex: 1 }}>
                  <RequiredLabel text="Valid from" />
                  {/* From the first occurrence of the class day up to 3 months ahead */}
                  {datesLocked
                    ? <View style={[s.fbox, s.fboxLocked]}><AppText style={[s.fboxText, s.fboxTextLocked]}>{formatDate(wFrom)}</AppText></View>
                    : <DatePicker value={wFrom} onChange={changeWFrom} minDate={nextWeekdayIso(addDay)} maxDate={addMonths(todayIso(), 3)} />}
                </View>
                <View style={{ flex: 1 }}>
                  <RequiredLabel text="Until" />
                  {/* Up to Valid from + 3 months — the database's max_3_months limit */}
                  {datesLocked
                    ? <View style={[s.fbox, s.fboxLocked]}><AppText style={[s.fboxText, s.fboxTextLocked]}>{formatDate(wUntil)}</AppText></View>
                    : <DatePicker value={wUntil} onChange={changeWUntil} minDate={wFrom} maxDate={addMonths(wFrom, 3)} />}
                </View>
              </View>
              {datesLocked && (
                <View style={s.lockedNoteBox}>
                  <AppText style={s.lockedNote}>
                    Dates can't be changed after a class has started. To end it early, cancel dates in One-off or remove the recurring class.
                  </AppText>
                </View>
              )}
              <AppText style={s.repeatHint}>Repeats every {DAYS[addDay]} · Max 3 months</AppText>

              <TouchableOpacity
                style={[s.saveBtn, wSaving && s.btnDisabled]}
                onPress={saveWeeklyClass}
                disabled={wSaving}
              >
                <AppText style={s.saveBtnTxt}>{wSaving ? 'Saving…' : 'Save Class'}</AppText>
              </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Add One-off Event sheet ── */}
      <Modal visible={oneoffSheet} transparent animationType="slide" onRequestClose={() => setOneoffSheet(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={s.sheetOverlay}>
            {/* Tap outside the sheet to close */}
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOneoffSheet(false)} accessibilityLabel="Close" />
            <View style={s.sheet}>
              <View style={s.sheetHandle} />
              <TouchableOpacity style={s.sheetClose} onPress={() => setOneoffSheet(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Close">
                <AppText style={s.sheetCloseTxt}>✕</AppText>
              </TouchableOpacity>
              {/* Scrollable so the Save button stays reachable when the keyboard takes up space */}
              <ScrollView style={s.sheetScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <AppText style={s.sheetTitle}>{ooEditingId ? 'Edit One-off Class' : 'Add One-off Event'}</AppText>

              {/* Radio — hidden when editing (only a one-off class can be edited) */}
              {!ooEditingId && (<>
              <TouchableOpacity style={[s.radio, ooMode === 'new' && s.radioSel]} onPress={() => setOoMode('new')}>
                <View style={[s.radioDot, ooMode === 'new' && s.radioDotSel]} />
                <View>
                  <AppText style={s.radioTitle}>New class on a specific date</AppText>
                  <AppText style={s.radioSub}>Add a class that doesn't repeat</AppText>
                </View>
              </TouchableOpacity>
              <TouchableOpacity style={[s.radio, ooMode === 'cancel' && s.radioSel]} onPress={() => setOoMode('cancel')}>
                <View style={[s.radioDot, ooMode === 'cancel' && s.radioDotSel]} />
                <View>
                  <AppText style={s.radioTitle}>Cancel a recurring class</AppText>
                  <AppText style={s.radioSub}>Mark one occurrence as cancelled</AppText>
                </View>
              </TouchableOpacity>
              </>)}

              <RequiredLabel text={ooMode === 'cancel' ? 'Date to cancel' : 'Date'} />
              <DatePicker value={ooDate} onChange={v => { setOoDate(v); setCancelTemplateId(null); }} minDate={ooEditingId ? tomorrowIso() : todayIso()} maxDate={addMonths(todayIso(), 3)} />

              {ooMode === 'new' ? (
                <>
                  <RequiredLabel text="Class name" />
                  <TextInput
                    style={s.fieldInput}
                    value={ooTitle}
                    maxLength={CLASS_NAME_MAX}
                    onChangeText={setOoTitle}
                    placeholder="e.g. Theatre Trip"
                    placeholderTextColor={NICO.textMuted}
                  />
                  <AppText style={s.charCount}>{ooTitle.length}/{CLASS_NAME_MAX}</AppText>

                  <View style={s.fieldRow}>
                    <View style={{ flex: 1 }}>
                      <RequiredLabel text="Start time" />
                      <TimePicker value={ooStart} onChange={setOoStart} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <RequiredLabel text="End time" />
                      <TimePicker value={ooEnd} onChange={setOoEnd} />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[s.saveBtn, ooSaving && s.btnDisabled]}
                    onPress={saveOneoffEvent}
                    disabled={ooSaving}
                  >
                    <AppText style={s.saveBtnTxt}>{ooSaving ? 'Saving…' : 'Save Event'}</AppText>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <RequiredLabel text="Which class to cancel?" />
                  {cancellable.length === 0
                    ? <AppText style={s.fieldHint}>No recurring classes on {formatDateLong(ooDate)}</AppText>
                    : cancellable.map((t, index) => {
                      const tileBg = BUTTERFLY_TILES[index % BUTTERFLY_TILES.length].bg;
                      const isSel = cancelTemplateId === t.id;
                      return (
                        <TouchableOpacity
                          key={t.id}
                          style={[s.cancelOption, { backgroundColor: tileBg }, isSel && s.cancelOptionSel]}
                          onPress={() => setCancelTemplateId(t.id)}
                          activeOpacity={0.75}
                        >
                          <AppText style={s.cancelOptionEmoji}>{CLASS_ICON}</AppText>
                          <AppText style={s.cancelOptionTxt}>
                            {t.title}  {formatTime(t.start_time)} – {formatTime(t.end_time)}
                          </AppText>
                          {isSel && <AppText style={s.cancelOptionCheck}>✓</AppText>}
                        </TouchableOpacity>
                      );
                    })
                  }
                  <TouchableOpacity
                    style={[s.cancelSubmitBtn, ooSaving && s.btnDisabled]}
                    onPress={saveOneoffEvent}
                    disabled={ooSaving}
                  >
                    <AppText style={s.cancelSubmitBtnTxt}>{ooSaving ? 'Saving…' : 'Mark as Cancelled'}</AppText>
                  </TouchableOpacity>
                </>
              )}
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <GuardianFloatingTabBar />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: NICO.screenBg },
  topNoteBox: {
    backgroundColor: NICO.background, borderRadius: RADIUS.lg,
    marginHorizontal: SPACING.base, marginTop: SPACING.sm,
    paddingHorizontal: SPACING.base, paddingVertical: SPACING.sm,
  },
  topNote: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semiBold, color: NICO.text },
  topNoteCenter: { textAlign: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: SPACING.sm, padding: SPACING.xl, backgroundColor: NICO.screenBg },
  emptyEmoji: { fontSize: scale(44), marginBottom: SPACING.xs },
  emptyTitle: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.extraBold, color: NICO.text },
  emptyHint: { ...TEXT_STYLE.screenHint, textAlign: 'center' },

  tabBar: {
    flexDirection: 'row', backgroundColor: NICO.surface,
    borderBottomWidth: 1, borderBottomColor: NICO.border,
  },
  tab: {
    flex: 1, alignItems: 'center', paddingVertical: SPACING.md,
    borderBottomWidth: 2.5, borderBottomColor: 'transparent',
  },
  tabActive:    { borderBottomColor: NICO.primary },
  tabTxt:       { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: NICO.textMuted },
  tabTxtActive: { color: NICO.primary, fontWeight: FONT_WEIGHT.extraBold },
  tabPane:      { flex: 1, backgroundColor: NICO.screenBg },

  ooTopRow: { alignItems: 'flex-end', paddingHorizontal: SPACING.base, paddingTop: SPACING.sm, paddingBottom: SPACING.xs },
  addPill: { ...BTN_SIZE.sm, ...BTN_VARIANT.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.xs },
  addPillPlus: { color: NICO.textOnAccent, fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.extraBold, lineHeight: FONT_SIZE.xl + 2 },
  addPillTxt: { color: NICO.textOnAccent, fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold },

  tabContent: { padding: SPACING.base, paddingBottom: 40 },

  dayBlock: { marginBottom: SPACING.base },
  dayLabel: { fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.bold, color: NICO.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.sm },
  dayLabelEmpty: { fontWeight: FONT_WEIGHT.extraBold, color: NICO.text },

  classCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md, flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    borderWidth: 1,
    ...SHADOW.sm,
    marginBottom: SPACING.xs,
  },
  cancelCard: { backgroundColor: NICO.errorLight, borderWidth: 1, borderColor: NICO.error },
  classEmoji: { fontSize: scale(24), flexShrink: 0 },
  classInfo: { flex: 1 },
  classTitle: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: NICO.text },
  classTime: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: NICO.text, marginTop: 2 },
  delBtn: {
    width: scale(28), height: scale(28), borderRadius: scale(14),
    backgroundColor: 'white', borderWidth: 1.5, borderColor: NICO.error,
    justifyContent: 'center', alignItems: 'center',
  },
  delBtnTxt: { fontSize: FONT_SIZE.sm, color: NICO.error, fontWeight: FONT_WEIGHT.bold },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  editBtn: {
    width: scale(28), height: scale(28), borderRadius: scale(14),
    backgroundColor: 'white', borderWidth: 1.5, borderColor: NICO.border,
    justifyContent: 'center', alignItems: 'center',
  },
  editBtnTxt: { fontSize: FONT_SIZE.sm },

  addDayBtn: {
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md, borderWidth: 2, borderStyle: 'dashed', borderColor: NICO.border,
    backgroundColor: 'transparent', alignSelf: 'flex-start',
  },
  addDayBtnTxt: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold, color: NICO.primary },

  ooDateLabel: { fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.bold, color: NICO.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.xs, marginTop: SPACING.xs },
  cancelBadge: { backgroundColor: NICO.errorLight, borderRadius: RADIUS.sm, paddingHorizontal: SPACING.sm, paddingVertical: 3 },
  cancelBadgeTxt: { fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.extraBold, color: NICO.error, letterSpacing: 0.3 },

  // Sheet
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: NICO.surface, borderTopLeftRadius: RADIUS['2xl'], borderTopRightRadius: RADIUS['2xl'],
    padding: SPACING.lg, paddingBottom: 36,
    maxHeight: '90%',
  },
  sheetScroll: { flexShrink: 1 },   // shrinks inside the sheet's maxHeight, then scrolls
  // ✕ in the sheet's top-right corner (level with the title)
  sheetClose:    { position: 'absolute', top: SPACING.lg + SPACING.base, right: SPACING.lg, zIndex: 1 },
  sheetCloseTxt: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.bold, color: NICO.textMuted },
  sheetHandle: { width: 40, height: 4, backgroundColor: NICO.border, borderRadius: 2, alignSelf: 'center', marginBottom: SPACING.base },
  sheetTitle: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.extraBold, color: NICO.text, textAlign: 'center', marginBottom: SPACING.lg },

  fieldLabel: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: NICO.text, marginBottom: SPACING.xs },
  required:   { fontSize: FONT_SIZE['2xl'], fontWeight: FONT_WEIGHT.black, color: NICO.error },
  // Class name character count, right under the input
  charCount: { fontSize: FONT_SIZE.xs, color: NICO.textMuted, textAlign: 'right', marginTop: -SPACING.sm, marginBottom: SPACING.sm },
  fieldInput: {
    borderWidth: 1.5, borderColor: NICO.border, borderRadius: RADIUS.md,
    padding: SPACING.md, fontSize: FONT_SIZE.md, color: NICO.text,
    marginBottom: SPACING.md,
  },
  fieldRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: 0 },
  fieldHint: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semiBold, color: NICO.text, marginTop: 2, marginBottom: SPACING.md },
  repeatHint: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.extraBold, color: NICO.text, marginTop: 2, marginBottom: SPACING.md },

  fbox: {
    borderWidth: 1.5, borderColor: NICO.border, borderRadius: RADIUS.md,
    padding: SPACING.md, backgroundColor: NICO.background, marginBottom: SPACING.md,
  },
  fboxText: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semiBold, color: NICO.text },
  // Locked date (editing a class that has started)
  fboxLocked:     { opacity: 0.55 },
  fboxTextLocked: { color: NICO.textMuted },
  lockedNoteBox:  { backgroundColor: NICO.background, borderRadius: RADIUS.md, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, marginBottom: SPACING.md },
  lockedNote:     { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semiBold, color: NICO.text, lineHeight: 21 },

  saveBtn:    { ...BTN_SIZE.lg, ...BTN_VARIANT.primary, marginTop: SPACING.sm },
  btnDisabled:{ opacity: 0.6 },
  saveBtnTxt: { color: NICO.textOnAccent, fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.extraBold },

  cancelSubmitBtn:    { ...BTN_SIZE.lg, ...BTN_VARIANT.danger, marginTop: SPACING.sm },
  cancelSubmitBtnTxt: { color: '#fff', fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.extraBold },

  radio: {
    flexDirection: 'row', gap: SPACING.md, alignItems: 'flex-start',
    padding: SPACING.md, borderRadius: RADIUS.lg, borderWidth: 2, borderColor: NICO.border,
    marginBottom: SPACING.sm,
  },
  radioSel: { borderColor: NICO.primary, backgroundColor: NICO.primaryLight },
  radioDot: {
    width: scale(18), height: scale(18), borderRadius: scale(9),
    borderWidth: 2.5, borderColor: NICO.border, marginTop: 2, flexShrink: 0,
  },
  radioDotSel: { borderColor: NICO.primary, backgroundColor: NICO.primary },
  radioTitle: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.extraBold, color: NICO.text },
  radioSub: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semiBold, color: NICO.text, marginTop: 2 },

  cancelOption: {
    flexDirection: 'row', gap: SPACING.sm, alignItems: 'center',
    padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 2, borderColor: 'transparent',
    marginBottom: SPACING.sm,
  },
  cancelOptionSel: { borderColor: NICO.primary },
  cancelOptionEmoji: { fontSize: scale(20) },
  cancelOptionTxt: { flex: 1, fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: NICO.text },
  cancelOptionCheck: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.black, color: NICO.primary },

  // Pickers
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  pickerCard: {
    backgroundColor: NICO.surface, borderRadius: RADIUS.xl, padding: SPACING.base,
    width: scale(240),
    ...SHADOW.lg,
  },
  pickerTitle: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.extraBold, color: NICO.text, textAlign: 'center', marginBottom: SPACING.sm },
  pickerItem: { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.base, borderRadius: RADIUS.md },
  pickerItemSel: { backgroundColor: NICO.primaryLight },
  pickerItemTxt: { fontSize: FONT_SIZE.md, color: NICO.text, textAlign: 'center' },
  pickerItemTxtSel: { color: NICO.primary, fontWeight: FONT_WEIGHT.bold },
});
