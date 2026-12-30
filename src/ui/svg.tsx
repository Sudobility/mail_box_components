/* global SVGElement -- a DOM type the lint globals do not list */
import React from 'react';

/**
 * Svg, SvgPath, SvgLine, SvgCircle, SvgRect, SvgG, SvgText: neutral vector
 * primitives, for drawings shared code makes itself (a chart, a board, a
 * diagram). The names are prefixed so they cannot be taken for `Text`, an
 * icon or a layout primitive.
 *
 * One interface on both platforms (the React Native twins in
 * `@sudobility/components-rn` take the same props):
 *
 * - **Web (this file):** the SVG elements themselves (`<svg>`, `<path>`,
 *   `<line>`, `<circle>`, `<rect>`, `<g>`, `<text>`). `testID` is
 *   `data-testid`, `data` becomes `data-*` attributes, `onClick` is the DOM
 *   click.
 * - **React Native:** `react-native-svg`. `data` is ignored, `onClick` is a
 *   press with the emulated web event.
 *
 * Geometry and paint are named and typed as SVG names them. A colour is
 * whatever the caller passes (`fill`, `stroke`), or `'currentColor'` with a
 * text colour class (`className='text-primary'`) on the element or on an
 * ancestor `Svg`, which follows the theme on both platforms. Nothing here
 * has a colour of its own.
 *
 * @example
 * ```tsx
 * <Svg width={24} height={24} viewBox="0 0 24 24" className="text-primary">
 *   <SvgCircle cx={12} cy={12} r={10} fill="none" stroke="currentColor" />
 *   <SvgPath d="M8 12l3 3 5-6" fill="none" stroke="currentColor" />
 * </Svg>
 * ```
 */

/** The roles a vector element can announce, on both platforms. */
export type SvgRole = 'img' | 'presentation' | 'button' | 'none';

/** What every vector element takes. */
export interface SvgCommonProps {
  className?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
  /** Web: `data-<key>` attributes. React Native: ignored. */
  data?: Record<string, string | number | boolean | undefined>;
  'aria-label'?: string;
  'aria-hidden'?: boolean;
  role?: 'img' | 'presentation' | 'button' | 'none';
  /** A click (web) or a press (React Native) on the element. */
  onClick?: React.MouseEventHandler<SVGElement>;
  transform?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number | string;
  strokeDasharray?: number | string;
  strokeLinecap?: 'butt' | 'round' | 'square';
  strokeLinejoin?: 'miter' | 'round' | 'bevel';
  opacity?: number | string;
  fillOpacity?: number | string;
  strokeOpacity?: number | string;
  /**
   * A description of the shape: an SVG `<title>` child (the browser's
   * tooltip, and its accessible name). React Native: the accessible name,
   * unless `aria-label` is given.
   */
  title?: string;
}

/** A marker reference of a line: `'url(#id)'` of an `SvgMarker`. */
export interface SvgMarkerRefs {
  markerStart?: string;
  markerMid?: string;
  markerEnd?: string;
}

export interface SvgProps extends SvgCommonProps {
  children?: React.ReactNode;
  width?: number | string;
  height?: number | string;
  viewBox?: string;
}

export interface SvgPathProps extends SvgCommonProps, SvgMarkerRefs {
  d: string;
  /** How overlapping sub-paths fill (`'evenodd'` leaves a hole). */
  fillRule?: 'nonzero' | 'evenodd';
}

export interface SvgLineProps extends SvgCommonProps, SvgMarkerRefs {
  x1?: number | string;
  y1?: number | string;
  x2?: number | string;
  y2?: number | string;
}

export interface SvgCircleProps extends SvgCommonProps {
  cx?: number | string;
  cy?: number | string;
  r?: number | string;
}

export interface SvgRectProps extends SvgCommonProps {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
  rx?: number | string;
  ry?: number | string;
}

export interface SvgGProps extends SvgCommonProps {
  children?: React.ReactNode;
}

export interface SvgTextProps extends SvgCommonProps {
  children?: React.ReactNode;
  x?: number | string;
  y?: number | string;
  fontSize?: number | string;
  fontWeight?: number | string;
  fontStyle?: 'normal' | 'italic';
  fontFamily?: string;
  textAnchor?: 'start' | 'middle' | 'end';
}

export interface SvgEllipseProps extends SvgCommonProps {
  cx?: number | string;
  cy?: number | string;
  rx?: number | string;
  ry?: number | string;
}

export interface SvgPolylineProps extends SvgCommonProps, SvgMarkerRefs {
  /** The corners: `'0,0 10,5 20,0'`. */
  points: string;
}

export interface SvgDefsProps {
  children?: React.ReactNode;
}

/**
 * An arrowhead (or another end shape) lines refer to with
 * `markerEnd='url(#id)'`. Its children are drawn in a box of
 * `markerWidth` x `markerHeight`, with (`refX`, `refY`) on the line's end.
 * Inside an `SvgDefs`.
 */
export interface SvgMarkerProps {
  id: string;
  children?: React.ReactNode;
  markerWidth?: number | string;
  markerHeight?: number | string;
  refX?: number | string;
  refY?: number | string;
  /** `'auto'`: turned along the line. */
  orient?: 'auto' | 'auto-start-reverse' | number;
  markerUnits?: 'strokeWidth' | 'userSpaceOnUse';
  viewBox?: string;
}

/** `data` as `data-*` attributes; an `undefined` value is left out. */
function dataAttributes(
  data: SvgCommonProps['data']
): Record<string, string | number | boolean> {
  const attributes: Record<string, string | number | boolean> = {};
  if (!data) return attributes;
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) attributes[`data-${key}`] = value;
  }
  return attributes;
}

/** The props of this file that are not SVG attributes, as attributes. */
function attributes<P extends SvgCommonProps>({
  testID,
  data,
  title: _title,
  ...rest
}: P) {
  return { ...rest, ...dataAttributes(data), 'data-testid': testID };
}

/** A shape's children: its `<title>`, when it has one. */
const titleOf = (title: string | undefined) =>
  title === undefined ? undefined : <title>{title}</title>;

export const Svg: React.FC<SvgProps> = ({ children, ...props }) => (
  <svg {...attributes(props)}>
    {titleOf(props.title)}
    {children}
  </svg>
);
Svg.displayName = 'Svg';

export const SvgPath: React.FC<SvgPathProps> = props => (
  <path {...attributes(props)}>{titleOf(props.title)}</path>
);
SvgPath.displayName = 'SvgPath';

export const SvgLine: React.FC<SvgLineProps> = props => (
  <line {...attributes(props)}>{titleOf(props.title)}</line>
);
SvgLine.displayName = 'SvgLine';

export const SvgCircle: React.FC<SvgCircleProps> = props => (
  <circle {...attributes(props)}>{titleOf(props.title)}</circle>
);
SvgCircle.displayName = 'SvgCircle';

export const SvgRect: React.FC<SvgRectProps> = props => (
  <rect {...attributes(props)}>{titleOf(props.title)}</rect>
);
SvgRect.displayName = 'SvgRect';

export const SvgG: React.FC<SvgGProps> = ({ children, ...props }) => (
  <g {...attributes(props)}>
    {titleOf(props.title)}
    {children}
  </g>
);
SvgG.displayName = 'SvgG';

export const SvgText: React.FC<SvgTextProps> = props => (
  <text {...attributes(props)} />
);
SvgText.displayName = 'SvgText';

export const SvgPolyline: React.FC<SvgPolylineProps> = props => (
  <polyline {...attributes(props)}>{titleOf(props.title)}</polyline>
);
SvgPolyline.displayName = 'SvgPolyline';

export const SvgDefs: React.FC<SvgDefsProps> = ({ children }) => (
  <defs>{children}</defs>
);
SvgDefs.displayName = 'SvgDefs';

export const SvgMarker: React.FC<SvgMarkerProps> = props => (
  <marker {...props} />
);
SvgMarker.displayName = 'SvgMarker';

export const SvgEllipse: React.FC<SvgEllipseProps> = props => (
  <ellipse {...attributes(props)}>{titleOf(props.title)}</ellipse>
);
SvgEllipse.displayName = 'SvgEllipse';
