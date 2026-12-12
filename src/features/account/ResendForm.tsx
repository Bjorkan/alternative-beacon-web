import { useForm, useStore } from "@tanstack/react-form";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { auth } from "../../api/auth";
import { FormButton } from "../../components/form/FormButton";
import { FormStatus } from "../../components/form/FormStatus";
import { TextField } from "../../components/form/TextField";
import { authErrorText } from "./errors";

// Asks for a fresh verification link. With a known address it is just the button; on success the caller shows Check your email.
export function ResendForm({ email, label, variant = "outline", onSent }: { email?: string; label: string; variant?: "solid" | "outline"; onSent: (address: string) => void }) {
  const { t } = useTranslation();
  const resend = useMutation({ mutationFn: (address: string) => auth.resendVerification(address), onSuccess: (_data, address) => onSent(address) });
  const form = useForm({ defaultValues: { typed: "" }, onSubmit: ({ value }) => { const address = email ?? value.typed.trim(); if (address) resend.mutate(address); } });
  const typed = useStore(form.store, (state) => state.values.typed);
  const setTyped = (value: string) => form.setFieldValue("typed", value);
  const address = email ?? typed.trim();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {email === undefined && (
        <TextField roomy label={t("account.fields.email")} name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} enterKeyHint="send" value={typed} onChange={setTyped} />
      )}
      {resend.isError && <FormStatus kind="error">{authErrorText(t, resend.error)}</FormStatus>}
      <FormButton size="lg" variant={variant} busy={resend.isPending} disabled={!address}>{label}</FormButton>
    </form>
  );
}
