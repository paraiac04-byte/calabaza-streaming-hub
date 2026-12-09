CREATE OR REPLACE FUNCTION public.read_overlay_presentation(overlay_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (
    SELECT coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
    FROM jsonb_each(o.settings) AS e
    WHERE e.key = ANY(ARRAY[
      'channel','width','height','opacity','density','animations','chat','donors',
      'question','goal','community','welcome','reminders','questionText','goalText',
      'goalCurrent','goalTarget','goalManual','donorPaused','period','rotation',
      'showAmounts','hideCommands','maxMessages','featured','badge','welcomeText',
      'reminderText','reminderMinutes','alertSeconds','pinned','twitch','color',
      'reactions','sounds','soundVolume','emoteCooldown','reactionFx','emoteSlots',
      'announceOn','fontSize','frameMode','frameColor','rotatePanels','ledOn',
      'ledSub','ledVip','ledMod','ledStreamer','announcements'
    ])
  )
  FROM public.overlays AS o
  WHERE o.id = overlay_id
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.read_overlay_presentation(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.read_overlay_presentation(uuid) TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.read_overlay_presentation(uuid) IS
  'Read only public rendering settings for one exact unguessable OBS link. Excludes owner identity and private credentials; includes display, alert and effect settings required by the public OBS browser source.';
