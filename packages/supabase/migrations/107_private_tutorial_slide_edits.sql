-- 107_private_tutorial_slide_edits.sql
-- Private (not shared) AI tutorials skip admin review and go straight to 'approved'. Their creator
-- can now edit the slides (caption, narration, image) — the tutorial stays approved, no review.
-- Shared tutorials stay locked once approved (editing would change reviewed library content).
-- No "Re-generate tutorial" for private ones: the guardian creates a new tutorial instead.
--
-- The app writes slide captions directly to tutorial_frames, so the update rule from 011 (creator,
-- status preview / rejected) is widened to also allow approved + private. Narration and image edits
-- go through the regenerate-frame edge function, which applies the same rule.
--
-- Safe to re-run; no data changes. Run on West and East (database only — no keys involved).

DROP POLICY IF EXISTS "Guardian can update own tutorial frames" ON tutorial_frames;
CREATE POLICY "Guardian can update own tutorial frames" ON tutorial_frames
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM tutorials t
      WHERE t.id = tutorial_frames.tutorial_id
        AND t.created_by_guardian_id = auth.uid()
        AND (
          t.status IN ('preview', 'rejected')
          OR (t.status = 'approved' AND t.is_public = false)   -- private: editable without review
        )
    )
  );
