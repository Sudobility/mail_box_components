import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  Svg,
  SvgCircle,
  SvgDefs,
  SvgG,
  SvgLine,
  SvgMarker,
  SvgPath,
  SvgPolyline,
  SvgRect,
  SvgText,
} from '../ui/svg';

describe('Svg primitives', () => {
  it('render the SVG elements with their geometry', () => {
    render(
      <Svg testID='svg' width={24} height={24} viewBox='0 0 24 24'>
        <SvgG testID='g' transform='translate(1 2)'>
          <SvgPath testID='path' d='M0 0L1 1' />
          <SvgLine testID='line' x1={0} y1={1} x2={2} y2={3} />
          <SvgCircle testID='circle' cx={5} cy={6} r={7} />
          <SvgRect
            testID='rect'
            x={1}
            y={2}
            width={3}
            height={4}
            rx={1}
            ry={2}
          />
          <SvgText
            testID='text'
            x={1}
            y={2}
            fontSize={12}
            fontWeight='bold'
            textAnchor='middle'
          >
            Hi
          </SvgText>
        </SvgG>
      </Svg>
    );
    const svg = screen.getByTestId('svg');
    expect(svg.tagName).toBe('svg');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.getAttribute('width')).toBe('24');
    expect(screen.getByTestId('g').tagName).toBe('g');
    expect(screen.getByTestId('g').getAttribute('transform')).toBe(
      'translate(1 2)'
    );
    expect(screen.getByTestId('path').getAttribute('d')).toBe('M0 0L1 1');
    const line = screen.getByTestId('line');
    expect(line.tagName).toBe('line');
    expect(line.getAttribute('x2')).toBe('2');
    expect(screen.getByTestId('circle').getAttribute('r')).toBe('7');
    expect(screen.getByTestId('rect').getAttribute('rx')).toBe('1');
    const text = screen.getByTestId('text');
    expect(text.tagName).toBe('text');
    expect(text.textContent).toBe('Hi');
    expect(text.getAttribute('text-anchor')).toBe('middle');
    expect(text.getAttribute('font-size')).toBe('12');
  });

  it('passes paint, class and accessibility attributes', () => {
    render(
      <Svg testID='svg' className='text-primary' role='img' aria-label='Chart'>
        <SvgPath
          testID='path'
          d='M0 0'
          fill='none'
          stroke='currentColor'
          strokeWidth={2}
          strokeDasharray='4 2'
          strokeLinecap='round'
          strokeLinejoin='bevel'
          opacity={0.5}
          fillOpacity={0.25}
          strokeOpacity={0.75}
          aria-hidden
        />
      </Svg>
    );
    const svg = screen.getByRole('img', { name: 'Chart' });
    expect(svg.getAttribute('class')).toBe('text-primary');
    const path = screen.getByTestId('path');
    expect(path.getAttribute('stroke')).toBe('currentColor');
    expect(path.getAttribute('fill')).toBe('none');
    expect(path.getAttribute('stroke-width')).toBe('2');
    expect(path.getAttribute('stroke-dasharray')).toBe('4 2');
    expect(path.getAttribute('stroke-linecap')).toBe('round');
    expect(path.getAttribute('stroke-linejoin')).toBe('bevel');
    expect(path.getAttribute('opacity')).toBe('0.5');
    expect(path.getAttribute('fill-opacity')).toBe('0.25');
    expect(path.getAttribute('stroke-opacity')).toBe('0.75');
    expect(path.getAttribute('aria-hidden')).toBe('true');
  });

  it('writes `data` as data-* attributes and leaves undefined out', () => {
    render(
      <Svg>
        <SvgRect
          testID='rect'
          data={{ row: 2, kind: 'cell', on: true, off: undefined }}
        />
      </Svg>
    );
    const rect = screen.getByTestId('rect');
    expect(rect.getAttribute('data-row')).toBe('2');
    expect(rect.getAttribute('data-kind')).toBe('cell');
    expect(rect.getAttribute('data-on')).toBe('true');
    expect(rect.hasAttribute('data-off')).toBe(false);
    expect(rect.hasAttribute('data')).toBe(false);
    expect(rect.hasAttribute('testid')).toBe(false);
  });

  it('calls onClick on a shape and on the root', () => {
    const onShape = vi.fn();
    const onRoot = vi.fn();
    render(
      <Svg testID='svg' onClick={onRoot}>
        <SvgCircle testID='circle' r={3} onClick={onShape} />
      </Svg>
    );
    fireEvent.click(screen.getByTestId('circle'));
    expect(onShape).toHaveBeenCalledTimes(1);
    expect(onShape.mock.calls[0][0].type).toBe('click');
    expect(onRoot).toHaveBeenCalledTimes(1);
  });
});

describe('Svg markers, titles and polylines', () => {
  it('defines an arrowhead and puts it on the end of lines', () => {
    render(
      <Svg testID='svg'>
        <SvgDefs>
          <SvgMarker
            id='arrow'
            markerWidth={8}
            markerHeight={8}
            refX={7}
            refY={4}
            orient='auto'
            markerUnits='userSpaceOnUse'
            viewBox='0 0 8 8'
          >
            <SvgPath testID='head' d='M0,0 L8,4 L0,8 Z' />
          </SvgMarker>
        </SvgDefs>
        <SvgPath
          testID='path'
          d='M0 0L9 9'
          markerEnd='url(#arrow)'
          markerStart='url(#arrow)'
          markerMid='url(#arrow)'
        />
        <SvgLine
          testID='line'
          x1={0}
          y1={0}
          x2={5}
          y2={5}
          markerEnd='url(#arrow)'
        />
        <SvgPolyline
          testID='poly'
          points='0,0 10,5 20,0'
          fill='none'
          markerEnd='url(#arrow)'
        />
      </Svg>
    );
    const svg = screen.getByTestId('svg');
    const defs = svg.querySelector('defs') as Element;
    const marker = defs.querySelector('marker') as Element;
    expect(marker.getAttribute('id')).toBe('arrow');
    expect(marker.getAttribute('markerWidth')).toBe('8');
    expect(marker.getAttribute('markerHeight')).toBe('8');
    expect(marker.getAttribute('refX')).toBe('7');
    expect(marker.getAttribute('refY')).toBe('4');
    expect(marker.getAttribute('orient')).toBe('auto');
    expect(marker.getAttribute('markerUnits')).toBe('userSpaceOnUse');
    expect(marker.getAttribute('viewBox')).toBe('0 0 8 8');
    expect(marker.contains(screen.getByTestId('head'))).toBe(true);
    const path = screen.getByTestId('path');
    expect(path.getAttribute('marker-end')).toBe('url(#arrow)');
    expect(path.getAttribute('marker-start')).toBe('url(#arrow)');
    expect(path.getAttribute('marker-mid')).toBe('url(#arrow)');
    expect(screen.getByTestId('line').getAttribute('marker-end')).toBe(
      'url(#arrow)'
    );
    const poly = screen.getByTestId('poly');
    expect(poly.tagName.toLowerCase()).toBe('polyline');
    expect(poly.getAttribute('points')).toBe('0,0 10,5 20,0');
    expect(poly.getAttribute('marker-end')).toBe('url(#arrow)');
  });

  it('gives a shape with a title a title child, and no title attribute', () => {
    render(
      <Svg testID='svg' title='Chart'>
        <SvgG testID='g' title='Group'>
          <SvgPath testID='path' d='M0 0' title='Select link' />
          <SvgCircle testID='circle' r={1} title='Dot' />
          <SvgRect testID='rect' title='Box' />
          <SvgLine testID='line' title='Line' />
          <SvgPolyline testID='poly' points='0,0 1,1' title='Poly' />
          <SvgPath testID='plain' d='M0 0' />
        </SvgG>
      </Svg>
    );
    const titleOf = (id: string) => {
      const element = screen.getByTestId(id);
      expect(element.hasAttribute('title')).toBe(false);
      return element.querySelector(':scope > title')?.textContent;
    };
    expect(titleOf('svg')).toBe('Chart');
    expect(titleOf('g')).toBe('Group');
    expect(titleOf('path')).toBe('Select link');
    expect(titleOf('circle')).toBe('Dot');
    expect(titleOf('rect')).toBe('Box');
    expect(titleOf('line')).toBe('Line');
    expect(titleOf('poly')).toBe('Poly');
    expect(screen.getByTestId('plain').childElementCount).toBe(0);
    // The group keeps its children beside its title.
    expect(screen.getByTestId('g').contains(screen.getByTestId('plain'))).toBe(
      true
    );
  });
});
