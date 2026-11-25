import "server-only";

import { cache } from "react";
import { getProfile } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

/**
 * Request-scoped identity. `auth.getUser()` is a network call, so it must run
 * once per request and never be cached across requests.
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
});

/** Request-scoped user plus profile, shared by the layout, i18n, and pages. */
export const getCurrentProfile = cache(async () => {
  const { supabase, user } = await getCurrentUser();
  if (!user) return { supabase, user: null, profile: null };

  const profile = await getProfile(supabase, user.id);
  return { supabase, user, profile };
});
