import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  CopyButton,
  Group,
  Menu,
  Modal,
  Paper,
  PasswordInput,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconCopy, IconDots, IconKey, IconPlus, IconTrash, IconUserShield } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { errorMessage } from "../api/client";
import { keys, useMe, userApi, useUsers } from "../api/hooks";
import type { Role, User } from "../api/types";
import { generatePassword, timeAgo } from "../lib/format";
import { NotFoundPage } from "./NotFoundPage";
import { Page, PageHeader, PageLoader } from "./common";

const ROLES = [
  { value: "editor", label: "Editor: edits and publishes content" },
  { value: "admin", label: "Admin: also manages users" },
];

function PasswordWithGenerate({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <Stack gap={4}>
      <PasswordInput
        label={label}
        description="At least 10 characters. Share it with them privately."
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
        required
        visible={value.length > 0 ? undefined : false}
        rightSectionWidth={70}
      />
      <Group gap={6}>
        <Button size="compact-xs" variant="subtle" leftSection={<IconKey size={12} />} onClick={() => onChange(generatePassword())}>
          Generate a strong password
        </Button>
        {value && (
          <CopyButton value={value}>
            {({ copied, copy }) => (
              <Button size="compact-xs" variant="subtle" color={copied ? "green" : "gray"} leftSection={copied ? <IconCheck size={12} /> : <IconCopy size={12} />} onClick={copy}>
                {copied ? "Copied" : "Copy"}
              </Button>
            )}
          </CopyButton>
        )}
      </Group>
    </Stack>
  );
}

function AddUserModal({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: "", email: "", role: "editor" as Role, password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await userApi.create(form);
      qc.invalidateQueries({ queryKey: keys.users });
      notifications.show({ color: "green", message: `Added ${form.name}. Send them the address of this admin and their password.` });
      setForm({ name: "", email: "", role: "editor", password: "" });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Add a person">
      <form onSubmit={submit}>
        <Stack>
          <TextInput label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.currentTarget.value })} data-autofocus />
          <TextInput label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.currentTarget.value })} />
          <Select label="Role" data={ROLES} value={form.role} onChange={(v) => setForm({ ...form, role: (v as Role) ?? "editor" })} allowDeselect={false} />
          <PasswordWithGenerate label="Password" value={form.password} onChange={(password) => setForm({ ...form, password })} />
          {error && (
            <Text c="red" size="sm">
              {error}
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Add person
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

function ResetPasswordModal({ user, onClose }: { user: User | null; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      await userApi.update(user.id, { password });
      notifications.show({ color: "green", message: `New password set for ${user.name}` });
      setPassword("");
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal opened={Boolean(user)} onClose={onClose} title={`New password for ${user?.name ?? ""}`}>
      <form onSubmit={submit}>
        <Stack>
          <PasswordWithGenerate label="New password" value={password} onChange={setPassword} />
          {error && (
            <Text c="red" size="sm">
              {error}
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Set password
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

export function UsersPage() {
  const { data: me } = useMe();
  const { data: users, isLoading } = useUsers(me?.role === "admin");
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);

  if (me && me.role !== "admin") return <NotFoundPage />;
  if (isLoading || !users) return <PageLoader />;

  async function changeRole(u: User, role: Role) {
    try {
      await userApi.update(u.id, { role });
      qc.invalidateQueries({ queryKey: keys.users });
      notifications.show({ message: `${u.name} is now ${role === "admin" ? "an admin" : "an editor"}` });
    } catch (err) {
      notifications.show({ color: "red", title: "Couldn't change the role", message: errorMessage(err) });
    }
  }

  function confirmRemove(u: User) {
    modals.openConfirmModal({
      title: `Remove ${u.name}?`,
      children: <Text size="sm">They can no longer sign in. Content they edited stays as it is.</Text>,
      labels: { confirm: "Remove", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await userApi.remove(u.id);
          qc.invalidateQueries({ queryKey: keys.users });
        } catch (err) {
          notifications.show({ color: "red", title: "Couldn't remove", message: errorMessage(err) });
        }
      },
    });
  }

  return (
    <Page size="md">
      <PageHeader
        title="Users"
        description="People who can sign in to this admin. Editors manage content; admins also manage users."
        actions={
          <Button leftSection={<IconPlus size={16} />} onClick={() => setAdding(true)}>
            Add person
          </Button>
        }
      />
      <Paper withBorder>
        <Table verticalSpacing="sm" horizontalSpacing="md" highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Person</Table.Th>
              <Table.Th>Role</Table.Th>
              <Table.Th visibleFrom="sm">Last signed in</Table.Th>
              <Table.Th w={48} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {users.map((u) => (
              <Table.Tr key={u.id}>
                <Table.Td>
                  <Group gap="sm" wrap="nowrap">
                    <Avatar name={u.name} color="initials" radius="xl" />
                    <div>
                      <Text size="sm" fw={500} component="div">
                        {u.name} {u.id === me?.id && <Badge size="xs" variant="light">You</Badge>}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {u.email}
                      </Text>
                    </div>
                  </Group>
                </Table.Td>
                <Table.Td>
                  <Badge variant="light" color={u.role === "admin" ? "voith" : "gray"} leftSection={u.role === "admin" ? <IconUserShield size={12} /> : undefined}>
                    {u.role === "admin" ? "Admin" : "Editor"}
                  </Badge>
                </Table.Td>
                <Table.Td visibleFrom="sm">
                  <Text size="sm" c="dimmed">
                    {timeAgo(u.lastLoginAt)}
                  </Text>
                </Table.Td>
                <Table.Td>
                  {u.id !== me?.id && (
                    <Menu position="bottom-end">
                      <Menu.Target>
                        <Tooltip label="Actions">
                          <ActionIcon variant="subtle" color="gray" aria-label={`Actions for ${u.name}`}>
                            <IconDots size={16} />
                          </ActionIcon>
                        </Tooltip>
                      </Menu.Target>
                      <Menu.Dropdown>
                        {u.role === "editor" ? (
                          <Menu.Item leftSection={<IconUserShield size={14} />} onClick={() => changeRole(u, "admin")}>
                            Make admin
                          </Menu.Item>
                        ) : (
                          <Menu.Item leftSection={<IconUserShield size={14} />} onClick={() => changeRole(u, "editor")}>
                            Make editor
                          </Menu.Item>
                        )}
                        <Menu.Item leftSection={<IconKey size={14} />} onClick={() => setResetting(u)}>
                          Set a new password
                        </Menu.Item>
                        <Menu.Divider />
                        <Menu.Item color="red" leftSection={<IconTrash size={14} />} onClick={() => confirmRemove(u)}>
                          Remove
                        </Menu.Item>
                      </Menu.Dropdown>
                    </Menu>
                  )}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Paper>
      <AddUserModal opened={adding} onClose={() => setAdding(false)} />
      <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} />
    </Page>
  );
}
