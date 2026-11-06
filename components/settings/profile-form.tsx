"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProfile } from "@/lib/actions/profile";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale } from "@/lib/types";

export function ProfileForm({
  displayName,
  locale,
}: {
  displayName: string;
  locale: AppLocale;
}) {
  const router = useRouter();
  const t = getDictionary(locale);
  const [name, setName] = React.useState(displayName);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const trimmed = name.trim();
    if (!trimmed) {
      toast.error(t.displayNameRequired);
      return;
    }

    startTransition(async () => {
      const result = await updateProfile({ displayName: trimmed });
      if (!result.ok) {
        toastError(result.error);
        return;
      }

      toast.success(t.profileSaved);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="display-name"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.displayName}
        </Label>
        <Input
          id="display-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          required
          disabled={isPending}
          autoComplete="name"
        />
      </div>

      <div>
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? (
            <Loader2Icon className="mr-1.5 size-4 animate-spin" />
          ) : null}
          {isPending ? t.saving : t.save}
        </Button>
      </div>
    </form>
  );
}
