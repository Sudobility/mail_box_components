import { useRef } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OutsidePressLayer, useOutsidePress } from '../lib/outside-press';

function Popover({
  onOutside,
  enabled,
}: {
  onOutside: () => void;
  enabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useOutsidePress(ref, onOutside, { enabled });
  return (
    <div>
      <OutsidePressLayer onPress={onOutside} />
      <div ref={ref} data-testid='inside'>
        <span data-testid='deep'>deep</span>
      </div>
      <div data-testid='outside'>outside</div>
    </div>
  );
}

describe('useOutsidePress', () => {
  it('calls the handler for a pointerdown outside the element', () => {
    const handler = vi.fn();
    const { getByTestId } = render(<Popover onOutside={handler} />);
    fireEvent.pointerDown(getByTestId('outside'));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith();
  });

  it('does not call it for a pointerdown inside', () => {
    const handler = vi.fn();
    const { getByTestId } = render(<Popover onOutside={handler} />);
    fireEvent.pointerDown(getByTestId('inside'));
    fireEvent.pointerDown(getByTestId('deep'));
    expect(handler).not.toHaveBeenCalled();
  });

  it('does nothing when disabled, an empty ref, or unmounted', () => {
    const handler = vi.fn();
    const { getByTestId, unmount } = render(
      <Popover onOutside={handler} enabled={false} />
    );
    fireEvent.pointerDown(getByTestId('outside'));
    expect(handler).not.toHaveBeenCalled();
    unmount();

    function Empty() {
      useOutsidePress({ current: null }, handler);
      return null;
    }
    const empty = render(<Empty />);
    fireEvent.pointerDown(document.body);
    empty.unmount();
    fireEvent.pointerDown(document.body);
    expect(handler).not.toHaveBeenCalled();
  });
});

describe('OutsidePressLayer', () => {
  it('renders nothing on web', () => {
    const { container } = render(<OutsidePressLayer onPress={() => {}} />);
    expect(container.innerHTML).toBe('');
  });
});
