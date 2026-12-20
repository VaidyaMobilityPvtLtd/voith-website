import { Button, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import { Page } from "./common";

export function NotFoundPage() {
  return (
    <Page size="sm">
      <Stack align="center" py={80} gap="sm">
        <Title order={2}>Page not found</Title>
        <Text c="dimmed">This admin page doesn’t exist.</Text>
        <Button component={Link} to="/" variant="light">
          Back to the dashboard
        </Button>
      </Stack>
    </Page>
  );
}
