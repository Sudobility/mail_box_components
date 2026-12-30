import React from 'react';

/**
 * SwipeActions: a row that swipes left to show actions at its right edge.
 *
 * A touch gesture of React Native (the twin in `@sudobility/components-rn`
 * is `react-native-gesture-handler`'s swipeable). The web has no such
 * gesture: this renders the row alone, and a web screen offers the same
 * actions another way (buttons in the row, a menu). `renderActions`,
 * `actionsWidth` and `actionsClassName` are accepted so shared code writes
 * one row for both platforms; they are not used here.
 *
 * @example
 * ```tsx
 * <SwipeActions
 *   actionsWidth={80}
 *   renderActions={close => (
 *     <Pressable onClick={() => { close(); remove(); }}>
 *       <Text>Delete</Text>
 *     </Pressable>
 *   )}
 * >
 *   <Row />
 * </SwipeActions>
 * ```
 */
export interface SwipeActionsProps {
  /** The row. */
  children: React.ReactNode;
  /**
   * The actions revealed by the swipe; `close` shuts the row again. React
   * Native only.
   */
  renderActions: (close: () => void) => React.ReactNode;
  /** The width of the actions, in points. React Native only. */
  actionsWidth: number;
  /** Classes of the box around the actions. React Native only. */
  actionsClassName?: string;
}

export const SwipeActions: React.FC<SwipeActionsProps> = ({ children }) => (
  <>{children}</>
);
SwipeActions.displayName = 'SwipeActions';
