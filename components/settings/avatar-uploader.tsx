"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CameraIcon, Loader2Icon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { removeAvatar, uploadAvatar } from "@/lib/actions/profile";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale } from "@/lib/types";
import { AVATAR_MAX_BYTES, AVATAR_MIME_TYPES } from "@/lib/validation";

function initialsFor(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AvatarUploader({
  name,
  avatarUrl,
  locale,
}: {
  name: string;
  avatarUrl: string | null;
  locale: AppLocale;
}) {
  const router = useRouter();
  const t = getDictionary(locale);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const shown = preview ?? avatarUrl;
  const initials = initialsFor(name) || "A";

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!AVATAR_MIME_TYPES.includes(file.type as (typeof AVATAR_MIME_TYPES)[number])) {
      toast.error(t.invalidType);
      return;
    }

    if (file.size > AVATAR_MAX_BYTES) {
      toast.error(t.tooLarge);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    startTransition(async () => {
      const formData = new FormData();
      formData.set("avatar", file);

      const result = await uploadAvatar(formData);
      if (!result.ok) {
        setPreview(null);
        toastError(result.error, t.uploadFailed);
        return;
      }

      toast.success(t.photoUpdated);
      router.refresh();
    });
  };

  const handleRemove = () => {
    startTransition(async () => {
      const result = await removeAvatar();
      if (!result.ok) {
        toastError(result.error);
        return;
      }

      setPreview(null);
      toast.success(t.photoRemoved);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
      <Avatar size="lg" className="size-20">
        {shown ? <AvatarImage src={shown} alt={name} /> : null}
        <AvatarFallback className="text-lg">{initials}</AvatarFallback>
      </Avatar>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => inputRef.current?.click()}
          >
            {isPending ? (
              <Loader2Icon className="mr-1.5 size-4 animate-spin" />
            ) : (
              <CameraIcon className="mr-1.5 size-4" />
            )}
            {t.changePhoto}
          </Button>

          {avatarUrl ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isPending}
              onClick={handleRemove}
            >
              <Trash2Icon className="mr-1.5 size-4" />
              {t.removePhoto}
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">{t.photoHint}</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={AVATAR_MIME_TYPES.join(",")}
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}
