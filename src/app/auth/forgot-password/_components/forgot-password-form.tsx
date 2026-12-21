"use client";

import { AuthCard } from "@/src/components/shared/auth/auth-card";
import { Button, buttonVariants } from "@/src/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { createClient } from "@/src/lib/supabase/client";
import { cn } from "@/src/lib/utils";
import {
  ForgotPasswordFormValues,
  forgotPasswordSchema,
} from "@/src/lib/validation/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

export default function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(
        values.email,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
        },
      );

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Password reset link sent to your email");
      setSent(true);
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong. Please try again later.");
    }
  };

  if (sent) {
    return (
      <AuthCard>
        <div className="space-y-4 text-center">
          <p className="text-sm text-muted-foreground">
            If an account exists for{" "}
            <span className="font-medium text-foreground">
              {getValues("email")}
            </span>{" "}
            we sent a reset password link. Check your inbox.
          </p>

          <Link
            href={"/auth/reset-password"}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-11 w-full",
            )}
          >
            Continue to reset password
          </Link>

          <Link
            href={"/auth/login"}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "h-11 w-full gap-2",
            )}
          >
            <ArrowLeft className="size-4" />
            Back to Sign in
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
            <Input
              id="forgot-email"
              className="h-11 text-base"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              aria-invalid={!!errors.email}
              {...register("email")}
            />
            <FieldError errors={[errors.email]} />
          </Field>

          <Button
            type="submit"
            className={"h-11 w-full text-[15px]"}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Sending link...
              </>
            ) : (
              <>Send Reset Link</>
            )}
          </Button>

          <Link
            href={"/auth/login"}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "h-11 w-full gap-2",
            )}
          >
            <ArrowLeft className="size-4" />
            Back to Sign in
          </Link>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
