import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// Service role client — bypasses RLS. Server-side only, never expose to browser.
export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
