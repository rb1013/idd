import React, { useLayoutEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator,
  Image, Alert,
} from 'react-native';
import AppText from '../../components/AppText';
import ContentContainer from '../../components/ContentContainer';
import GuardianFloatingTabBar from '../../components/GuardianFloatingTabBar';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { GuardianNavParamList } from '../../navigation';
import LegalFooter from '../../components/LegalFooter';
import {
  NICO, TEXT_STYLE, SPACING, RADIUS, SHADOW, BTN_SIZE, BTN_VARIANT, FONT_SIZE, FONT_WEIGHT,
} from '../../constants/theme';

type Nav = NativeStackNavigationProp<GuardianNavParamList>;

export default function GuardianAccountScreen() {
  const { guardian, refreshGuardian } = useAuth();
  const navigation = useNavigation<Nav>();
  const [photoUri, setPhotoUri]   = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerStyle:       { backgroundColor: NICO.background },
      headerTitleStyle:  { color: NICO.text },
      headerTintColor:   NICO.text,
      headerShadowVisible: false,
    });
  }, [navigation]);

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled) return;
    const uri = result.assets[0].uri;
    setPhotoUri(uri);
    await uploadPhoto(uri);
  }

  async function uploadPhoto(uri: string) {
    if (!guardian) return;
    setUploading(true);
    try {
      const ext = (uri.split('.').pop() || 'jpg').toLowerCase();
      const fileName = `guardian-${guardian.id}-${Date.now()}.${ext}`;
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const arrayBuffer = decode(base64);
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, arrayBuffer, { contentType: `image/${ext}`, upsert: true });
      if (uploadError) { Alert.alert('Upload failed', uploadError.message); return; }
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(uploadData.path);
      const { error } = await supabase.from('guardians').update({ photo_url: publicUrl }).eq('id', guardian.id);
      if (error) { Alert.alert('Save failed', error.message); return; }
      await refreshGuardian();
    } finally {
      setUploading(false);
    }
  }

  // Remove: clears the profile's photo_url so no screen shows it any more (the initial letter shows).
  // The file itself stays in storage for now (deleting files needs a storage-rule change, planned later).
  function confirmRemovePhoto() {
    Alert.alert('Remove photo', 'Remove this photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive', onPress: async () => {
          if (!guardian) return;
          setUploading(true);
          try {
            const { error } = await supabase.from('guardians').update({ photo_url: null }).eq('id', guardian.id);
            if (error) { Alert.alert('Remove failed', error.message); return; }
            setPhotoUri(null);
            await refreshGuardian();
          } finally {
            setUploading(false);
          }
        },
      },
    ]);
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Delete account',
      'This will permanently delete your account and all learner profiles. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: () => Alert.alert(
            'Are you sure?',
            'All your data will be lost forever.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Yes, delete', style: 'destructive', onPress: confirmDeleteAccount },
            ],
          ),
        },
      ],
    );
  }

  async function confirmDeleteAccount() {
    const { data, error } = await supabase.functions.invoke('delete-guardian');
    if (error || data?.error) {
      let detail = data?.error ?? error?.message ?? 'Something went wrong';
      try {
        const body = await (error as any)?.context?.json?.();
        if (body?.error) detail = body.error;
      } catch {}
      Alert.alert('Failed to delete account', detail);
      return;
    }
    await supabase.auth.signOut();
  }

  const photoSource = photoUri || guardian?.photo_url;
  const tags = guardian?.situation_tags ?? [];

  return (
    <View style={s.screen}>
    <ScrollView style={s.root} contentContainerStyle={s.inner} showsVerticalScrollIndicator={false}>
      <ContentContainer style={s.content}>

        {/* Avatar */}
        <TouchableOpacity style={s.avatarWrap} onPress={pickPhoto} activeOpacity={0.8} disabled={uploading}>
          {photoSource ? (
            <Image source={{ uri: photoSource }} style={s.avatar} />
          ) : (
            <View style={[s.avatar, s.avatarFallback]}>
              <AppText style={s.avatarInitial}>{guardian?.full_name[0]?.toUpperCase()}</AppText>
            </View>
          )}
          {/* While saving: a spinner over the photo */}
          {uploading && (
            <View style={s.avatarBusy}>
              <ActivityIndicator color={NICO.textOnAccent} />
            </View>
          )}
        </TouchableOpacity>
        {/* Edit Photo · Remove Photo with a photo, Add Photo without one */}
        <View style={s.photoLinks}>
          <TouchableOpacity onPress={pickPhoto} disabled={uploading} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityRole="button">
            <AppText style={[s.photoLink, uploading && s.photoLinkDisabled]}>{photoSource ? 'Edit Photo' : 'Add Photo'}</AppText>
          </TouchableOpacity>
          {photoSource && (
            <>
              <AppText style={s.photoLinkDot}>·</AppText>
              <TouchableOpacity onPress={confirmRemovePhoto} disabled={uploading} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityRole="button">
                <AppText style={[s.photoLink, s.photoLinkRemove, uploading && s.photoLinkDisabled]}>Remove Photo</AppText>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Info card */}
        <View style={s.card}>
          <InfoRow label="Name"    value={guardian?.full_name ?? '—'} />
          <View style={s.divider} />
          <InfoRow label="Email"   value={guardian?.email ?? '—'} />
          <View style={s.divider} />
          {/* Phone row commented out (phone input removed; not used by any feature)
          <InfoRow label="Phone"   value={guardian?.phone || '—'} />
          <View style={s.divider} />
          */}
          <InfoRow label="Country" value="USA" />
          <View style={s.divider} />
          <InfoRow label="State"   value={guardian?.state || '—'} />
          <View style={s.divider} />
          <InfoRow label="County"  value={guardian?.county || '—'} />
        </View>

        {/* Regional Support Category */}
        <View style={[s.card, { marginTop: SPACING.md }]}>
          <View style={s.infoRow}>
            <AppText style={s.infoLabel}>Regional Support Category</AppText>
          </View>
          {tags.length === 0 ? (
            <View style={s.tagsEmpty}>
              <AppText style={s.infoValue}>None selected</AppText>
            </View>
          ) : (
            <View style={s.tagRow}>
              {tags.map(tag => (
                <View key={tag} style={s.tag}>
                  <AppText style={s.tagText}>{tag}</AppText>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Edit Profile */}
        <TouchableOpacity
          style={s.editBtn}
          onPress={() => navigation.navigate('EditAccount')}
          activeOpacity={0.85}
        >
          <AppText style={s.editBtnText}>Edit Profile</AppText>
        </TouchableOpacity>

        {/* Delete Account */}
        <TouchableOpacity style={s.deleteBtn} onPress={handleDeleteAccount} activeOpacity={0.7}>
          <AppText style={s.deleteBtnText}>Delete Account</AppText>
        </TouchableOpacity>

        {/* Privacy · Terms · Credits · Contact Us (Apple 5.1.1 — policy reachable after sign-up) */}
        <LegalFooter />
      </ContentContainer>
    </ScrollView>
    <GuardianFloatingTabBar />
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.infoRow}>
      <AppText style={s.infoLabel}>{label}</AppText>
      <AppText style={s.infoValue} numberOfLines={1}>{value}</AppText>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: NICO.screenBg },
  root:  { flex: 1, backgroundColor: NICO.screenBg },
  // flexGrow + content flexGrow: the footer sits at the bottom of the screen when content is short
  inner: { padding: SPACING.base, paddingBottom: SPACING['3xl'], alignItems: 'stretch', flexGrow: 1 },
  content: { flexGrow: 1 },

  avatarWrap: { alignSelf: 'center', position: 'relative', marginTop: SPACING.md, marginBottom: SPACING.xs },
  avatar:     { width: 96, height: 96, borderRadius: 48 },
  avatarFallback: {
    backgroundColor: NICO.primaryLight,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarInitial: { fontSize: FONT_SIZE['3xl'], fontWeight: FONT_WEIGHT.black, color: NICO.primary },
  avatarBusy: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 48,
    backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center',
  },
  photoLinks:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, marginTop: SPACING.xs, marginBottom: SPACING.xl },
  photoLink:         { ...TEXT_STYLE.link, fontWeight: FONT_WEIGHT.bold },
  photoLinkRemove:   { color: NICO.error },
  photoLinkDisabled: { opacity: 0.4 },
  photoLinkDot:      { color: NICO.textMuted, fontWeight: FONT_WEIGHT.bold },

  card:    { backgroundColor: NICO.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: NICO.border, ...SHADOW.sm },
  divider: { height: 1, backgroundColor: NICO.border },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: SPACING.base },
  infoLabel: { ...TEXT_STYLE.bodyMedium },
  infoValue: { ...TEXT_STYLE.body, color: NICO.text, flexShrink: 1, textAlign: 'right', marginLeft: SPACING.md },

  tagsEmpty: { paddingHorizontal: SPACING.base, paddingBottom: SPACING.base },
  tagRow:    { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, paddingHorizontal: SPACING.base, paddingBottom: SPACING.base },
  tag: {
    backgroundColor: NICO.primaryLight,
    borderWidth: 1, borderColor: NICO.borderStrong,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs,
  },
  tagText: { ...TEXT_STYLE.caption, color: NICO.text, fontWeight: FONT_WEIGHT.bold },

  editBtn:     { ...BTN_SIZE.lg, ...BTN_VARIANT.primary, marginTop: SPACING.md },
  editBtnText: { ...TEXT_STYLE.buttonPrimary },


  deleteBtn:     { marginTop: SPACING.md, padding: SPACING.base, alignItems: 'center' },
  deleteBtnText: { ...TEXT_STYLE.labelSmall, color: NICO.error },
});
