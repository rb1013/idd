import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { adminClient } from '../_shared/admin.ts';
import { removeFiles } from '../_shared/tutorialStorage.ts';
import { avatarFilesSafeToDelete } from '../_shared/avatars.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const supabaseAdmin = adminClient();

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const { data: { user }, error: authErr } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''));
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const { learner_id } = await req.json();
    if (!learner_id) {
      return new Response(JSON.stringify({ error: 'learner_id required' }), { status: 400, headers: corsHeaders });
    }

    // Check if caller is an admin
    const { data: admin } = await supabaseAdmin
      .from('admins')
      .select('id')
      .eq('id', user.id)
      .single();

    const isAdmin = !!admin;

    // Fetch profile
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from('user_profiles')
      .select('id, auth_user_id, guardian_id, photo_url')
      .eq('id', learner_id)
      .single();

    if (profileErr || !profile) {
      return new Response(JSON.stringify({ error: 'Learner not found' }), { status: 404, headers: corsHeaders });
    }

    // Admins can delete any learner; guardians can only delete their own
    if (!isAdmin && profile.guardian_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers: corsHeaders });
    }

    // Delete auth user first (FK is SET NULL so profile row stays, then we delete it explicitly)
    if (profile.auth_user_id) {
      await supabaseAdmin.auth.admin.deleteUser(profile.auth_user_id);
    }

    // Delete profile row — ON DELETE CASCADE handles all child rows
    const { error: deleteErr } = await supabaseAdmin
      .from('user_profiles')
      .delete()
      .eq('id', learner_id);

    if (deleteErr) throw new Error(deleteErr.message);

    // The learner's photo file — only if it really belongs to this learner's guardian
    // (see _shared/avatars.ts). A failed cleanup never fails the deletion.
    try {
      const photoFiles = avatarFilesSafeToDelete([profile.photo_url], profile.guardian_id);
      if (photoFiles.length > 0) await removeFiles(supabaseAdmin, photoFiles, 'delete-learner');
    } catch (photoErr) {
      console.error('[delete-learner] photo cleanup failed:', photoErr instanceof Error ? photoErr.message : String(photoErr));
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
