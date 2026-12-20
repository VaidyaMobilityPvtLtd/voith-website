import { Button, Paper, PasswordInput, Stack, Text, TextInput, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useEffect, useState, type FormEvent } from "react";
import { errorMessage } from "../api/client";
import { useMe, useUpdateMe } from "../api/hooks";
import { Page, PageHeader } from "./common";

export function AccountPage() {
  const { data: me } = useMe();
  const update = useUpdateMe();
  const [name, setName] = useState(me?.name ?? "");
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState<string | null>(null);

  useEffect(() => {
    if (me) setName(me.name);
  }, [me]);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    try {
      await update.mutateAsync({ name: name.trim() });
      notifications.show({ color: "green", message: "Name updated" });
    } catch (err) {
      notifications.show({ color: "red", title: "Couldn't save", message: errorMessage(err) });
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setPwError(null);
    if (pw.next.length < 10) return setPwError("Use at least 10 characters.");
    if (pw.next !== pw.confirm) return setPwError("The new passwords don’t match.");
    try {
      await update.mutateAsync({ currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: "", next: "", confirm: "" });
      notifications.show({ color: "green", message: "Password changed" });
    } catch (err) {
      setPwError(errorMessage(err));
    }
  }

  return (
    <Page size="sm">
      <PageHeader title="Your account" description={`${me?.email} · ${me?.role === "admin" ? "Admin" : "Editor"}`} />
      <Stack gap="lg">
        <Paper withBorder p="lg">
          <form onSubmit={saveName}>
            <Stack>
              <Title order={4}>Name</Title>
              <TextInput label="Your name" value={name} onChange={(e) => setName(e.currentTarget.value)} required />
              <Button type="submit" w="fit-content" disabled={!name.trim() || name === me?.name}>
                Save
              </Button>
            </Stack>
          </form>
        </Paper>
        <Paper withBorder p="lg">
          <form onSubmit={savePassword}>
            <Stack>
              <Title order={4}>Password</Title>
              <PasswordInput label="Current password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.currentTarget.value })} required />
              <PasswordInput label="New password" description="At least 10 characters." autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.currentTarget.value })} required />
              <PasswordInput label="Repeat the new password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.currentTarget.value })} required />
              {pwError && (
                <Text c="red" size="sm">
                  {pwError}
                </Text>
              )}
              <Button type="submit" w="fit-content" loading={update.isPending}>
                Change password
              </Button>
            </Stack>
          </form>
        </Paper>
      </Stack>
    </Page>
  );
}
