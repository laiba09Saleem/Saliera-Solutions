-- ============================================================
-- Saliera Solutions — Remove Demo Data, is_demo Flag & Hardcoded Defaults
-- Migration 015
-- ============================================================

-- 1. Drop legacy demo seed function if present
DROP FUNCTION IF EXISTS public.seed_demo_data();

-- 2. Purge any seeded demo records cleanly in FK-safe order
DO $$
DECLARE
  v_demo_user_ids UUID[];
  v_demo_donor_ids UUID[];
  v_demo_ngo_ids UUID[];
  v_demo_vol_ids UUID[];
  v_demo_donation_ids UUID[];
  v_demo_match_ids UUID[];
  v_demo_assign_ids UUID[];
BEGIN
  SELECT COALESCE(array_agg(id), '{}') INTO v_demo_user_ids
  FROM public.profiles
  WHERE email LIKE '%@foodrescue.demo'
     OR id IN (
       '11111111-1111-1111-1111-111111111111',
       '22222222-2222-2222-2222-222222222222',
       '33333333-3333-3333-3333-333333333333',
       '44444444-4444-4444-4444-444444444444',
       '55555555-5555-5555-5555-555555555555',
       '66666666-6666-6666-6666-666666666666',
       '99999999-9999-9999-9999-999999999999'
     );

  SELECT COALESCE(array_agg(id), '{}') INTO v_demo_donor_ids
  FROM public.donor_profiles
  WHERE user_id = ANY(v_demo_user_ids);

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'ngo_profiles' AND column_name = 'is_demo'
  ) THEN
    EXECUTE 'SELECT COALESCE(array_agg(id), ''{}'') FROM public.ngo_profiles WHERE user_id = ANY($1) OR is_demo = TRUE'
      INTO v_demo_ngo_ids USING v_demo_user_ids;
  ELSE
    SELECT COALESCE(array_agg(id), '{}') INTO v_demo_ngo_ids
    FROM public.ngo_profiles
    WHERE user_id = ANY(v_demo_user_ids);
  END IF;

  SELECT COALESCE(array_agg(id), '{}') INTO v_demo_vol_ids
  FROM public.volunteer_profiles
  WHERE user_id = ANY(v_demo_user_ids);

  SELECT COALESCE(array_agg(id), '{}') INTO v_demo_donation_ids
  FROM public.donations
  WHERE donor_id = ANY(v_demo_donor_ids);

  SELECT COALESCE(array_agg(id), '{}') INTO v_demo_match_ids
  FROM public.matches
  WHERE donation_id = ANY(v_demo_donation_ids)
     OR ngo_id = ANY(v_demo_ngo_ids);

  SELECT COALESCE(array_agg(id), '{}') INTO v_demo_assign_ids
  FROM public.assignments
  WHERE donation_id = ANY(v_demo_donation_ids)
     OR match_id = ANY(v_demo_match_ids)
     OR volunteer_id = ANY(v_demo_vol_ids);

  DELETE FROM public.rescue_events
  WHERE donation_id = ANY(v_demo_donation_ids)
     OR match_id = ANY(v_demo_match_ids)
     OR assignment_id = ANY(v_demo_assign_ids)
     OR actor_id = ANY(v_demo_user_ids);

  DELETE FROM public.delivery_confirmations
  WHERE assignment_id = ANY(v_demo_assign_ids);

  DELETE FROM public.safety_checks
  WHERE donation_id = ANY(v_demo_donation_ids)
     OR checked_by = ANY(v_demo_user_ids);

  UPDATE public.assignments
  SET reassigned_from = NULL
  WHERE reassigned_from = ANY(v_demo_assign_ids);

  DELETE FROM public.assignments
  WHERE id = ANY(v_demo_assign_ids);

  DELETE FROM public.matches
  WHERE id = ANY(v_demo_match_ids);

  DELETE FROM public.ngo_demands
  WHERE ngo_id = ANY(v_demo_ngo_ids);

  DELETE FROM public.donations
  WHERE id = ANY(v_demo_donation_ids);

  DELETE FROM public.volunteer_profiles
  WHERE id = ANY(v_demo_vol_ids);

  DELETE FROM public.ngo_profiles
  WHERE id = ANY(v_demo_ngo_ids);

  DELETE FROM public.donor_profiles
  WHERE id = ANY(v_demo_donor_ids);

  DELETE FROM public.profiles
  WHERE id = ANY(v_demo_user_ids);
END $$;

-- 3. Remove is_demo dependency from ngo_profiles RLS policies and drop column
DROP POLICY IF EXISTS "ngo_profiles_insert_own" ON public.ngo_profiles;
CREATE POLICY "ngo_profiles_insert_own"
  ON public.ngo_profiles FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND verification_status = 'pending'
  );

DROP POLICY IF EXISTS "ngo_profiles_update_own" ON public.ngo_profiles;
CREATE POLICY "ngo_profiles_update_own"
  ON public.ngo_profiles FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND verification_status = (SELECT np.verification_status FROM public.ngo_profiles np WHERE np.user_id = auth.uid())
  );

ALTER TABLE public.ngo_profiles DROP COLUMN IF EXISTS is_demo;

-- 4. Drop hardcoded city default on donations
ALTER TABLE public.donations ALTER COLUMN city DROP DEFAULT;

-- 5. Remove is_demo from get_donation_detail_bundle
CREATE OR REPLACE FUNCTION get_donation_detail_bundle(p_donation_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_caller_uid UUID := auth.uid();
  v_is_allowed BOOLEAN := FALSE;
  v_donation   JSONB;
  v_matches    JSONB;
  v_events     JSONB;
BEGIN
  IF v_caller_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.donations d
    JOIN public.donor_profiles dp ON d.donor_id = dp.id
    WHERE d.id = p_donation_id AND dp.user_id = v_caller_uid
  ) OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = v_caller_uid AND role = 'admin'
  ) INTO v_is_allowed;

  IF NOT v_is_allowed THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  SELECT to_jsonb(d.*) INTO v_donation
  FROM public.donations d WHERE d.id = p_donation_id;

  SELECT COALESCE(jsonb_agg(m_row ORDER BY m_row.matching_score DESC NULLS LAST, m_row.created_at DESC), '[]'::jsonb)
  INTO v_matches
  FROM (
    SELECT
      m.*,
      jsonb_build_object(
        'organization_name', np.organization_name,
        'city', np.city
      ) AS ngo_profiles,
      COALESCE(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', a.id,
              'volunteer_id', a.volunteer_id,
              'volunteer_name', vp_prof.full_name,
              'pickup_status', a.pickup_status,
              'delivery_status', a.delivery_status,
              'pickup_at', a.pickup_at,
              'delivered_at', a.delivered_at
            )
            ORDER BY a.created_at DESC
          )
          FROM public.assignments a
          LEFT JOIN public.volunteer_profiles vp ON a.volunteer_id = vp.id
          LEFT JOIN public.profiles vp_prof ON vp.user_id = vp_prof.id
          WHERE a.match_id = m.id
        ),
        '[]'::jsonb
      ) AS assignments
    FROM public.matches m
    JOIN public.ngo_profiles np ON m.ngo_id = np.id
    WHERE m.donation_id = p_donation_id
  ) m_row;

  SELECT COALESCE(jsonb_agg(e_row ORDER BY e_row.created_at DESC), '[]'::jsonb)
  INTO v_events
  FROM (
    SELECT
      e.*,
      CASE WHEN p.id IS NOT NULL THEN jsonb_build_object('full_name', p.full_name, 'role', p.role) ELSE NULL END AS profiles
    FROM public.rescue_events e
    LEFT JOIN public.profiles p ON e.actor_id = p.id
    WHERE e.donation_id = p_donation_id
  ) e_row;

  RETURN jsonb_build_object(
    'success', true,
    'donation', v_donation,
    'matches', v_matches,
    'events', v_events
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- 6. Remove silent hardcoded 'Lahore' profile creation in accept_assignment
CREATE OR REPLACE FUNCTION accept_assignment(
  p_assignment_id UUID,
  p_code_hash     TEXT,
  p_plain_code    TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_caller_uid    UUID := auth.uid();
  v_volunteer_id  UUID;
  v_donation_id   UUID;
  v_match_id      UUID;
  v_current_vol   UUID;
  v_pickup_status TEXT;
BEGIN
  IF v_caller_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  SELECT id INTO v_volunteer_id
  FROM public.volunteer_profiles
  WHERE user_id = v_caller_uid;

  IF v_volunteer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Volunteer profile not found. Please complete registration.');
  END IF;

  SELECT donation_id, match_id, volunteer_id, pickup_status
  INTO v_donation_id, v_match_id, v_current_vol, v_pickup_status
  FROM public.assignments
  WHERE id = p_assignment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Assignment not found');
  END IF;

  IF v_pickup_status != 'pending' OR (v_current_vol IS NOT NULL AND v_current_vol != v_volunteer_id) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Task is no longer available');
  END IF;

  UPDATE public.assignments
  SET volunteer_id  = v_volunteer_id,
      pickup_status = 'accepted',
      accepted_at   = NOW()
  WHERE id = p_assignment_id;

  UPDATE public.volunteer_profiles
  SET availability_status = 'assigned'
  WHERE id = v_volunteer_id;

  INSERT INTO public.delivery_confirmations(assignment_id, confirmation_code_hash, handover_code)
  VALUES(p_assignment_id, p_code_hash, p_plain_code)
  ON CONFLICT (assignment_id) DO UPDATE
    SET confirmation_code_hash = EXCLUDED.confirmation_code_hash,
        handover_code = COALESCE(EXCLUDED.handover_code, public.delivery_confirmations.handover_code);

  INSERT INTO public.rescue_events(donation_id, match_id, assignment_id, actor_id, event_type, description)
  VALUES(
    v_donation_id, v_match_id, p_assignment_id, v_caller_uid,
    'assignment_accepted', 'Volunteer accepted pickup assignment'
  );

  RETURN jsonb_build_object('success', true, 'assignment_id', p_assignment_id);

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;
