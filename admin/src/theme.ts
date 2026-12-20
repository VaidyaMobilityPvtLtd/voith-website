import { createTheme, type MantineColorsTuple } from "@mantine/core";

/** VOITH red (#C41A1A) at shade 6. */
const voith: MantineColorsTuple = [
  "#fdecec",
  "#f9d4d4",
  "#f2a6a6",
  "#eb7676",
  "#e44d4d",
  "#de3232",
  "#c41a1a",
  "#ad1414",
  "#9a0f0f",
  "#860a0a",
];

export const theme = createTheme({
  primaryColor: "voith",
  primaryShade: { light: 6, dark: 5 },
  colors: { voith },
  fontFamily:
    'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  headings: { fontWeight: "650" },
  defaultRadius: "md",
  cursorType: "pointer",
  components: {
    Button: { defaultProps: { radius: "md" } },
    Paper: { defaultProps: { radius: "lg" } },
    Card: { defaultProps: { radius: "lg" } },
    Tooltip: { defaultProps: { openDelay: 300, withArrow: true } },
    TextInput: { defaultProps: { radius: "md" } },
    Textarea: { defaultProps: { radius: "md", autosize: true, minRows: 2, maxRows: 14 } },
    Modal: { defaultProps: { radius: "lg", centered: true } },
  },
});
