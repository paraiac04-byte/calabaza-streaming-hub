DROP POLICY overlay_read ON public.overlays;
CREATE POLICY overlay_read ON public.overlays FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
REVOKE SELECT ON public.overlays FROM anon;
CREATE FUNCTION public.read_overlay_presentation(overlay_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT (SELECT coalesce(jsonb_object_agg(e.key,e.value), '{}'::jsonb) FROM jsonb_each(o.settings) e WHERE e.key = ANY(ARRAY['channel','width','height','opacity','density','animations','chat','donors','question','goal','community','welcome','reminders','questionText','goalText','goalCurrent','goalTarget','goalManual','donorPaused','period','rotation','showAmounts','hideCommands','maxMessages','featured','badge','welcomeText','reminderText','reminderMinutes','alertSeconds','pinned','twitch','color']))
 FROM public.overlays o WHERE o.id = overlay_id LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.read_overlay_presentation(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.read_overlay_presentation(uuid) TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.read_overlay_presentation(uuid) IS 'Read only public rendering fields for one exact unguessable OBS link. No listing, owner identity or arbitrary private fields.';