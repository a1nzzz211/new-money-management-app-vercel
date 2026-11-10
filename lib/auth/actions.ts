"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isPasswordLoginEnabled } from "@/lib/auth/password-login";
import { passwordLoginSchema } from "@/lib/validation";

export type PasswordLoginResult =
  | { ok: true }
  | { ok: false; error: "disabled" | "invalid" };

/**
 * Local-only email/password sign-in. Returns a generic error for both a wrong
 * password and an unknown account so the form cannot be used to probe emails.
 */
export async function signInWithPasswordAction(input: {
  email: string;
  password: string;
}): Promise<PasswordLoginResult> {
  if (!isPasswordLoginEnabled()) {
    return { ok: false, error: "disabled" };
  }

  const parsed = passwordLoginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: "invalid" };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signInWithGoogle() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${
        process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
      }/auth/callback`,
      queryParams: {
        access_type: "offline",
        prompt: "consent",
      },
    },
  });

  if (error) {
    redirect("/login?error=google");
  }

  if (data.url) {
    redirect(data.url);
  }
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
