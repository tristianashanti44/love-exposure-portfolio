export type EditorResult<Fields> = { error?: string; errors?: Partial<Record<keyof Fields, string>>; href?: string };
