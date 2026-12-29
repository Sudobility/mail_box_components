import React from 'react';
import { Stack, type StackProps } from './stack';

/**
 * Row and Column: a `Stack` whose direction is in its name.
 *
 * The layout primitives of `@sudobility/ui` (plan `ui.md`, phase 1b). Shared
 * code always states its flex direction, because the platforms default
 * differently (CSS `row`, React Native `column`); `<Row>` and `<Column>` say
 * it in the tag. Same props as `Stack` otherwise, here and in
 * `@sudobility/components-rn`.
 *
 * @example
 * ```tsx
 * <Row spacing="sm" align="center">
 *   <Avatar />
 *   <Text>Name</Text>
 * </Row>
 * ```
 */
export type RowProps = Omit<StackProps, 'direction' | 'children'> & {
  /** Optional, and may be `null`/`false` (a conditional child). */
  children?: React.ReactNode;
};
export type ColumnProps = RowProps;

export const Row: React.FC<RowProps> = ({ children, ...props }) => (
  <Stack {...props} direction='horizontal'>
    {children}
  </Stack>
);
Row.displayName = 'Row';

export const Column: React.FC<ColumnProps> = ({ children, ...props }) => (
  <Stack {...props} direction='vertical'>
    {children}
  </Stack>
);
Column.displayName = 'Column';
