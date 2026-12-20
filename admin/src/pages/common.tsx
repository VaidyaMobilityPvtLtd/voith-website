import { Alert, Button, Center, Container, Group, Loader, Stack, Text, Title } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { errorMessage } from "../api/client";

export function PageLoader() {
  return (
    <Center h="60vh">
      <Loader />
    </Center>
  );
}

export function PageError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <Container size="sm" py="xl">
      <Alert color="red" variant="light" icon={<IconAlertTriangle />} title="Couldn’t load this page">
        <Text size="sm">{errorMessage(error)}</Text>
        {onRetry && (
          <Button size="xs" mt="sm" variant="light" color="red" onClick={onRetry}>
            Try again
          </Button>
        )}
      </Alert>
    </Container>
  );
}

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <Group justify="space-between" align="flex-end" mb="lg" wrap="wrap" gap="sm">
      <Stack gap={4}>
        <Title order={2}>{title}</Title>
        {description && (
          <Text c="dimmed" size="sm" maw={680}>
            {description}
          </Text>
        )}
      </Stack>
      {actions && <Group gap="xs">{actions}</Group>}
    </Group>
  );
}

export function Page({ children, size = "lg" }: { children: ReactNode; size?: string }) {
  return (
    <Container size={size} py="xl" px={{ base: "md", sm: "xl" }}>
      {children}
    </Container>
  );
}
