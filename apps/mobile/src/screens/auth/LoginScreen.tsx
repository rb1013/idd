import React, { useState } from 'react';
import {
  View, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AppText from '../../components/AppText';
import AppLogo, { BRAND_LOGO, BRAND_TAGLINE, BRAND_TAGLINE_STYLE } from '../../components/AppLogo';
import ContentContainer from '../../components/ContentContainer';
import LegalFooter from '../../components/LegalFooter';
import IntroSlideshow from '../../components/IntroSlideshow';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { supabase } from '../../lib/supabase';
import { saveGuardianCredentials } from '../../lib/biometricStore';
import {
  NICO, TEXT_STYLE, SPACING, RADIUS, INPUT, BTN_SIZE, BTN_VARIANT, BUTTERFLY_BORDER,
  FONT_SIZE, FONT_WEIGHT,
} from '../../constants/theme';
import { PASSWORD_MAX_LENGTH } from '../../constants';
import { RootStackParamList } from '../../navigation';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Login'> };

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [showIntro, setShowIntro] = useState(false);

  async function handleLogin() {
    if (!email || !password) { Alert.alert('Please fill in all fields'); return; }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { Alert.alert('Login failed', error.message); return; }
    await saveGuardianCredentials({ email, password });
  }

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={s.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo + tagline — full width */}
        <LinearGradient
          colors={[...BUTTERFLY_BORDER.colors]}
          start={BUTTERFLY_BORDER.start}
          end={BUTTERFLY_BORDER.end}
          style={s.logoBorder}
        >
          <View style={s.logoSection}>
            <AppLogo
              source={BRAND_LOGO}
              logoStyle={{ width: 138, height: 154 }}
              tagline={BRAND_TAGLINE}
              taglineStyle={{ ...BRAND_TAGLINE_STYLE, marginTop: SPACING.sm * 0.81 }}
              taglineSingleLine
            />
          </View>
        </LinearGradient>

        {/* Form — constrained width on tablet */}
        <ContentContainer>
        <View style={s.form}>
          <AppText style={s.title}>Welcome</AppText>
          <AppText style={s.subtitle}>Sign in to your Co-Heart account</AppText>

          <LinearGradient
            colors={[...BUTTERFLY_BORDER.colors]}
            start={BUTTERFLY_BORDER.start}
            end={BUTTERFLY_BORDER.end}
            style={s.emailBorder}
          >
            <TextInput
              style={s.emailInput}
              placeholder="Email address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor={NICO.textMuted}
            />
          </LinearGradient>
          <LinearGradient
            colors={[...BUTTERFLY_BORDER.colors]}
            start={BUTTERFLY_BORDER.start}
            end={BUTTERFLY_BORDER.end}
            style={s.emailBorder}
          >
            <TextInput
              style={s.emailInput}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              maxLength={PASSWORD_MAX_LENGTH}
              placeholderTextColor={NICO.textMuted}
            />
          </LinearGradient>

          <TouchableOpacity
            style={[s.btn, loading && s.btnLoading]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={NICO.textOnAccent} />
              : <AppText style={s.btnText}>Sign In</AppText>
            }
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('ForgotPassword')}
            activeOpacity={0.7}
            style={s.forgotBtn}
          >
            <AppText style={s.forgotText}>Forgot Password?</AppText>
          </TouchableOpacity>

          <View style={s.dividerRow}>
            <View style={s.dividerLine} />
            <AppText style={s.dividerText}>NEW TO CO-HEART ?</AppText>
            <View style={s.dividerLine} />
          </View>

          {/* Create Account: bold link; How Co-Heart works: purple button */}
          <TouchableOpacity
            style={s.createLinkBtn}
            onPress={() => navigation.navigate('PrivacyConsent')}
            activeOpacity={0.7}
            accessibilityRole="link"
          >
            <AppText style={s.createLink}>Create Account</AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.colorBtn, { backgroundColor: NICO.purple, shadowColor: NICO.purple }]}
            onPress={() => setShowIntro(true)}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <AppText style={s.colorBtnText}>✨ How Co-Heart works</AppText>
          </TouchableOpacity>
        </View>{/* form */}
        </ContentContainer>

        {/* Privacy · Terms · Credits · Contact Us — readable before signing in */}
        <LegalFooter />
      </ScrollView>

      <IntroSlideshow visible={showIntro} onClose={() => setShowIntro(false)} />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root:      { flex: 1, backgroundColor: NICO.screenBg },
  container: { flexGrow: 1 },

  logoBorder: {
    paddingBottom:           BUTTERFLY_BORDER.width,
    paddingHorizontal:       BUTTERFLY_BORDER.width,
    borderBottomLeftRadius:  RADIUS['2xl'] + BUTTERFLY_BORDER.width,
    borderBottomRightRadius: RADIUS['2xl'] + BUTTERFLY_BORDER.width,
  },

  logoSection: {
    alignItems:              'center',
    paddingTop:              SPACING['3xl'] + SPACING.base,
    paddingBottom:           SPACING['3xl'],
    backgroundColor:         NICO.background,
    borderBottomLeftRadius:  RADIUS['2xl'],
    borderBottomRightRadius: RADIUS['2xl'],
  },

  form: {
    paddingHorizontal: SPACING.base,
    paddingTop:        SPACING['2xl'],
    paddingBottom:     SPACING['2xl'],
  },

  title:    { ...TEXT_STYLE.screenTitle, marginBottom: SPACING.xs, textAlign: 'center' },
  subtitle: {
    fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.semiBold, color: NICO.text,
    marginBottom: SPACING.xl, textAlign: 'center',
  },

  input:      { ...INPUT.base, marginBottom: SPACING.md },

  emailBorder: {
    borderRadius:      RADIUS.md + BUTTERFLY_BORDER.width,
    padding:           BUTTERFLY_BORDER.width,
    marginBottom:      SPACING.md,
  },
  emailInput: {
    ...INPUT.base,
    borderWidth: 0,
  },

  btn:        { ...BTN_SIZE.lg, ...BTN_VARIANT.primary, marginTop: SPACING.xs },
  btnLoading: { opacity: 0.7 },
  btnText:    { ...TEXT_STYLE.buttonPrimary },

  forgotBtn:  { alignSelf: 'center', marginTop: SPACING.md, marginBottom: SPACING.lg },
  forgotText: { ...TEXT_STYLE.link },

  dividerRow:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.lg },
  dividerLine: { flex: 1, height: 1, backgroundColor: NICO.border },
  dividerText: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.extraBold, color: NICO.text },

  // Create Account (teal) / How Co-Heart works (purple): solid colour buttons, same size as Sign In
  colorBtn: {
    ...BTN_SIZE.lg, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4,
  },
  colorBtnText: { ...TEXT_STYLE.buttonPrimary, color: NICO.textOnAccent },
  // Light teal pill behind the bold link (still reads as a link, not a solid button)
  createLinkBtn: {
    alignSelf: 'center', marginBottom: SPACING.lg,
    backgroundColor: NICO.tealLight, borderRadius: RADIUS.full,
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.xl,
  },
  createLink:    { ...TEXT_STYLE.link, fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.extraBold },
});
