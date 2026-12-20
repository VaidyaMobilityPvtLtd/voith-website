import { Input, SegmentedControl, Group, Textarea, Text } from "@mantine/core";
import { Link, RichTextEditor } from "@mantine/tiptap";
import { IconMarkdown, IconTypography } from "@tabler/icons-react";
import Image from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";
import type { ScalarField } from "../../api/types";
import { unwrapSoftBreaks } from "../../lib/markdown";
import { useFormActions } from "../context";
import type { FieldProps } from "../FieldInput";

/** Article editor: formatted (stored as Markdown), with a raw Markdown view. */
export default function RichTextInput({ field, value, path }: FieldProps<ScalarField>) {
  const { setAt, errors } = useFormActions();
  const markdown = typeof value === "string" ? value : "";
  const [mode, setMode] = useState<"visual" | "markdown">("visual");
  const lastEmitted = useRef(markdown);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: false }),
      Link.configure({ openOnClick: false }),
      Image,
      Markdown,
    ],
    content: unwrapSoftBreaks(markdown),
    contentType: "markdown",
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => {
      const md = editor.getMarkdown();
      lastEmitted.current = md;
      setAt(path, md);
    },
  });

  // Content replaced from outside (restored version, Markdown view, discard): load it.
  useEffect(() => {
    if (!editor || markdown === lastEmitted.current) return;
    lastEmitted.current = markdown;
    editor.commands.setContent(unwrapSoftBreaks(markdown), { contentType: "markdown", emitUpdate: false });
  }, [editor, markdown]);

  return (
    <Input.Wrapper label={field.label} description={field.help} error={errors[path]} withAsterisk={field.required}>
      <Group justify="flex-end" mb={6} mt={-22}>
        <SegmentedControl
          size="xs"
          value={mode}
          onChange={(v) => setMode(v as "visual" | "markdown")}
          data={[
            {
              value: "visual",
              label: (
                <Group gap={4} wrap="nowrap">
                  <IconTypography size={14} />
                  <span>Visual</span>
                </Group>
              ),
            },
            {
              value: "markdown",
              label: (
                <Group gap={4} wrap="nowrap">
                  <IconMarkdown size={14} />
                  <span>Markdown</span>
                </Group>
              ),
            },
          ]}
        />
      </Group>
      {mode === "markdown" ? (
        <>
          <Textarea
            value={markdown}
            onChange={(e) => setAt(path, e.currentTarget.value)}
            autosize
            minRows={14}
            maxRows={40}
            styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)", fontSize: 13 } }}
          />
          <Text size="xs" c="dimmed" mt={4}>
            ## Heading · **bold** · *italic* · - list · [link](https://…) · ![image](/path.jpg)
          </Text>
        </>
      ) : (
        <RichTextEditor editor={editor} variant="subtle">
          <RichTextEditor.Toolbar sticky stickyOffset="calc(var(--app-header-height) + 72px)">
            <RichTextEditor.ControlsGroup>
              <RichTextEditor.Bold />
              <RichTextEditor.Italic />
              <RichTextEditor.Strikethrough />
              <RichTextEditor.Code />
              <RichTextEditor.ClearFormatting />
            </RichTextEditor.ControlsGroup>
            <RichTextEditor.ControlsGroup>
              <RichTextEditor.H2 />
              <RichTextEditor.H3 />
              <RichTextEditor.H4 />
            </RichTextEditor.ControlsGroup>
            <RichTextEditor.ControlsGroup>
              <RichTextEditor.Blockquote />
              <RichTextEditor.Hr />
              <RichTextEditor.BulletList />
              <RichTextEditor.OrderedList />
            </RichTextEditor.ControlsGroup>
            <RichTextEditor.ControlsGroup>
              <RichTextEditor.Link />
              <RichTextEditor.Unlink />
            </RichTextEditor.ControlsGroup>
            <RichTextEditor.ControlsGroup>
              <RichTextEditor.Undo />
              <RichTextEditor.Redo />
            </RichTextEditor.ControlsGroup>
          </RichTextEditor.Toolbar>
          <RichTextEditor.Content className="rte-content" />
        </RichTextEditor>
      )}
    </Input.Wrapper>
  );
}
