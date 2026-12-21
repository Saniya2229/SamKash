"use client";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import {
  ALLOWED_AVATAR_TYPES,
  AVATAR_BUCKET,
  MAX_AVATAR_SIZE_BYTES,
} from "@/src/constants";
import { updateProfile } from "@/src/lib/actions/user";
import { createZodResolver } from "@/src/lib/resolvers";
import { createClient } from "@/src/lib/supabase/client";
import {
  type ProfileFormValues,
  profileSchema,
} from "@/src/lib/validation/profile";
import { Camera, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

interface ProfileSettingsFormProps {
  userId: string;
  initialFullName: string;
  initialEmail: string;
  initialAvatarUrl: string;
}

function getInitials(name: string) {
  return name.trim().slice(0, 2).toUpperCase() || "U";
}

export function ProfileSettingsForm({
  userId,
  initialFullName,
  initialEmail,
  initialAvatarUrl,
}: ProfileSettingsFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [avatarPreview, setAvatarPreview] = useState(initialAvatarUrl);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: createZodResolver(profileSchema),
    defaultValues: {
      fullName: initialFullName,
    },
  });

  const fullName = watch("fullName");

  const handleAvatarSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (
      !ALLOWED_AVATAR_TYPES.includes(
        file.type as (typeof ALLOWED_AVATAR_TYPES)[number],
      )
    ) {
      toast.error("Please upload a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      toast.error("Image must be 2MB or smaller");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);

    setAvatarPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (values: ProfileFormValues) => {
    try {
      setIsSaving(true);

      let avatarUrl = initialAvatarUrl;

      if (selectedFile) {
        const extension =
          selectedFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const filePath = `${userId}/avatar.${extension}`;
        const supabase = createClient();

        const { error: uploadError } = await supabase.storage
          .from(AVATAR_BUCKET)
          .upload(filePath, selectedFile, {
            upsert: true,
            contentType: selectedFile.type,
          });

        if (uploadError) {
          toast.error("Failed to upload avatar.", {
            description: uploadError.message,
          });
          return;
        }

        const { data } = supabase.storage
          .from(AVATAR_BUCKET)
          .getPublicUrl(filePath);

        avatarUrl = `${data.publicUrl}?t=${Date.now()}`;
      }

      const hasProfileChanges =
        isDirty || (selectedFile !== null && avatarUrl !== initialAvatarUrl);

      if (!hasProfileChanges) {
        toast.message("No changes to save.");
        return;
      }

      const result = await updateProfile({
        fullName: values.fullName,
        avatarUrl,
      });

      if (!result.success) {
        toast.error(result.error ?? "Failed to update profile.");
        return;
      }

      setSelectedFile(null);
      setAvatarPreview(avatarUrl);
      toast.success("Profile updated successfully.");
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong while saving your profile.");
    } finally {
      setIsSaving(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex items-center gap-5">
        <div className="relative">
          <Avatar className="size-20 ring-2 ring-primary/20 ring-offset-2 ring-offset-background">
            <AvatarImage src={avatarPreview} alt={fullName} />
            <AvatarFallback className="text-lg font-semibold">
              {getInitials(fullName)}
            </AvatarFallback>
          </Avatar>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSaving}
            className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm transition-all hover:scale-105 hover:border-primary/40 hover:text-primary disabled:opacity-60"
            aria-label="Change profile photo"
          >
            <Camera className="size-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept={ALLOWED_AVATAR_TYPES.join(",")}
            className="hidden"
            onChange={handleAvatarSelect}
          />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">Profile photo</p>
          <p className="text-xs text-muted-foreground">
            JPG, PNG, or WebP. Max 2MB.
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 text-sm">
        <div className="space-y-1.5">
          <Label
            htmlFor="fullName"
            className="text-sm text-muted-foreground font-medium"
          >
            Full Name
          </Label>
          <Input
            id="fullName"
            type="text"
            disabled={isSaving}
            className="h-11 rounded-xl border-border text-sm transition-colors focus-visible:border-primary/50"
            {...register("fullName")}
          />
          {errors.fullName && (
            <p className="text-xs text-destructive">
              {errors.fullName.message}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label
            htmlFor="email"
            className="text-sm text-muted-foreground font-medium"
          >
            Email
          </Label>
          <Input
            id="email"
            type="email"
            value={initialEmail}
            readOnly
            className="h-11 rounded-xl border-border bg-muted/30 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
        <Link
          href="/auth/forgot-password"
          className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Change password
        </Link>
        <Button
          type="submit"
          disabled={isSaving}
          className="h-11 rounded-xl text-sm font-medium px-5"
        >
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </div>
    </form>
  );
}
