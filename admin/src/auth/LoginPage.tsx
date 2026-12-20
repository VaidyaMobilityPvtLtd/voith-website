import { Box, Center, Paper, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import { keys } from "../api/hooks";
import { LoginForm } from "./LoginForm";

export function LoginPage() {
  const qc = useQueryClient();
  return (
    <Center mih="100vh" p="md" bg="var(--mantine-color-gray-0)">
      <Box w="100%" maw={400}>
        <Stack align="center" gap={6} mb="lg">
          <ThemeIcon size={52} radius="lg">
            <Text fw={800} fz={26} c="white">
              V
            </Text>
          </ThemeIcon>
          <Title order={2}>VOITH Admin</Title>
          <Text c="dimmed" size="sm">
            Sign in to manage the website
          </Text>
        </Stack>
        <Paper withBorder shadow="sm" p="xl">
          <LoginForm onSuccess={(user) => qc.setQueryData(keys.me, user)} />
        </Paper>
      </Box>
    </Center>
  );
}
