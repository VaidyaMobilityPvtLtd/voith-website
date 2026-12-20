import { Modal, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { setUnauthorizedHandler } from "../api/client";
import { keys } from "../api/hooks";
import type { User } from "../api/types";
import { LoginForm } from "./LoginForm";

/**
 * When the session expires mid-edit, ask the person to sign in again in a
 * window over the page, so whatever they were editing stays on screen.
 */
export function SessionExpiredGuard({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  useEffect(() => {
    setUnauthorizedHandler(() => setOpen(true));
    return () => setUnauthorizedHandler(null);
  }, []);

  return (
    <Modal
      opened={open}
      onClose={() => {}}
      withCloseButton={false}
      closeOnClickOutside={false}
      closeOnEscape={false}
      title="Your session has expired"
    >
      <Text size="sm" c="dimmed" mb="md">
        Sign in again to carry on. Your unsaved changes are still here.
      </Text>
      <LoginForm
        defaultEmail={user.email}
        onSuccess={(u) => {
          setOpen(false);
          qc.setQueryData(keys.me, u);
          notifications.show({ color: "green", message: "Signed in again. You can save your changes now." });
        }}
      />
    </Modal>
  );
}
