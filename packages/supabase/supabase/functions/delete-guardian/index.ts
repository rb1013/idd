import { adminClient } from '../_shared/admin.ts';
import { IMAGE_BUCKET, AUDIO_BUCKET, StoredFile, storagePathFromUrl, removeFiles } from '../_shared/tutorialStorage.ts';
import { avatarFilesSafeToDelete } from '../_shared/avatars.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseAdmin = adminClient();

    // Verify caller
    const { data: { user }, error: authErr } = await supabaseAdmin.auth.getUser(
      authHeader.replace('Bearer ', ''),
    );
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify caller is a guardian and is deleting their own account
    const { data: guardian } = await supabaseAdmin
      .from('guardians')
      .select('id')
      .eq('id', user.id)
      .single();

    if (!guardian) {
      return new Response(JSON.stringify({ error: 'Not a guardian' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // A learner can have their own direct-login auth account (user_profiles.auth_user_id,
    // separate from the guardian's). That FK is ON DELETE SET NULL, not cascade — deleting
    // the guardian (and therefore the learner's user_profiles row) would NOT delete this
    // auth.users row on its own, leaving an orphaned but still-functional login. Look it up
    // before we cascade the profile away, same pattern as delete-learner.
    const { data: learners } = await supabaseAdmin
      .from('user_profiles')
      .select('auth_user_id, photo_url')
      .eq('guardian_id', user.id);

    // Profile photos (guardian's own + learner's): read the URLs now; the files are deleted once the
    // account is gone, and only if they really belong to this guardian (see _shared/avatars.ts)
    const { data: guardianRow } = await supabaseAdmin.from('guardians').select('photo_url').eq('id', user.id).maybeSingle();
    const photoUrls = [guardianRow?.photo_url, ...(learners ?? []).map(l => l.photo_url)];

    for (const learner of learners ?? []) {
      if (learner.auth_user_id) {
        await supabaseAdmin.auth.admin.deleteUser(learner.auth_user_id);
      }
    }

    // Tutorials: only APPROVED SHARED ones stay (in the library, creator cleared by the FK's
    // ON DELETE SET NULL — other families may use them). Everything else this guardian made is
    // deleted: private tutorials and YouTube links, and shared ones not yet approved (generating,
    // preview, pending review, rejected) — otherwise they'd linger with no owner (pending ones in
    // the admin queue). Slides, jobs and learner links go with them (ON DELETE CASCADE); their
    // image / audio files are removed from storage afterwards (best effort).
    const { data: ownTutorials, error: tutListErr } = await supabaseAdmin
      .from('tutorials')
      .select('id, status, is_public')
      .eq('created_by_guardian_id', user.id);
    if (tutListErr) throw new Error(tutListErr.message);
    const tutorialIds = (ownTutorials ?? [])
      .filter(t => !(t.status === 'approved' && t.is_public))
      .map(t => t.id);
    const tutorialFiles: StoredFile[] = [];
    if (tutorialIds.length > 0) {
      const { data: frames } = await supabaseAdmin
        .from('tutorial_frames')
        .select('image_url, audio_url')
        .in('tutorial_id', tutorialIds);
      for (const f of frames ?? []) {
        const img = storagePathFromUrl(f.image_url, IMAGE_BUCKET);
        const aud = storagePathFromUrl(f.audio_url, AUDIO_BUCKET);
        if (img) tutorialFiles.push({ bucket: IMAGE_BUCKET, path: img });
        if (aud) tutorialFiles.push({ bucket: AUDIO_BUCKET, path: aud });
      }
      const { error: tutDeleteErr } = await supabaseAdmin.from('tutorials').delete().in('id', tutorialIds);
      if (tutDeleteErr) throw new Error(tutDeleteErr.message);
    }

    // Delete the guardians row directly first. This cascades to all of the
    // guardian's own data (and, via user_profiles' guardian_id cascade, to
    // their learner's data too), and — unlike auth.admin.deleteUser(), which
    // wraps any failure in a generic "Database error deleting user" message —
    // a plain Postgrest delete surfaces the real constraint-violation detail
    // if something unexpected is still blocking it.
    const { error: guardianDeleteErr } = await supabaseAdmin
      .from('guardians')
      .delete()
      .eq('id', user.id);
    if (guardianDeleteErr) throw new Error(guardianDeleteErr.message);

    // Now remove the guardian's own auth user.
    const { error: deleteErr } = await supabaseAdmin.auth.admin.deleteUser(user.id);
    if (deleteErr) throw new Error(deleteErr.message);

    // Files of the deleted tutorials and the profile photos — a failed cleanup never fails the account deletion
    if (tutorialFiles.length > 0) await removeFiles(supabaseAdmin, tutorialFiles, 'delete-guardian');
    try {
      const photoFiles = avatarFilesSafeToDelete(photoUrls, user.id);
      if (photoFiles.length > 0) await removeFiles(supabaseAdmin, photoFiles, 'delete-guardian');
    } catch (photoErr) {
      console.error('[delete-guardian] photo cleanup failed:', photoErr instanceof Error ? photoErr.message : String(photoErr));
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
