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
export type RowProps = Omit<StackProps, 'direction'>;
export type ColumnProps = Omit<StackProps, 'direction'>;

export const Row: React.FC<RowProps> = props => (
  <Stack {...props} direction='horizontal' />
);
Row.displayName = 'Row';

export const Column: React.FC<ColumnProps> = props => (
  <Stack {...props} direction='vertical' />
);
Column.displayName = 'Column';
