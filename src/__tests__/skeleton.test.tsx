import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import {
  Skeleton,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonText,
} from '../ui/skeleton';

describe('Skeleton', () => {
  it('renders one pulsing placeholder', () => {
    const { container } = render(<Skeleton />);
    expect(container.querySelectorAll('[class*="animate-pulse"]')).toHaveLength(
      1
    );
  });

  it('takes numbers as pixels and strings as CSS lengths', () => {
    const { container } = render(
      <Skeleton variant='rectangle' width='100%' height={72} />
    );
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveStyle({ width: '100%', height: '72px' });
    expect(el.className).toContain('rounded-lg');
  });

  it('renders count elements and stops animating when asked', () => {
    const { container } = render(<Skeleton count={3} animate={false} />);
    expect(container.firstElementChild?.children).toHaveLength(3);
    expect(container.querySelector('[class*="animate-pulse"]')).toBeNull();
  });

  it('has the RN presets', () => {
    const text = render(<SkeletonText />);
    expect(text.container.firstElementChild?.children).toHaveLength(3);
    const avatar = render(<SkeletonAvatar />);
    expect(avatar.container.firstElementChild?.className).toContain(
      'rounded-full'
    );
    const button = render(<SkeletonButton />);
    expect(button.container.firstElementChild).toHaveStyle({ width: '100px' });
  });
});
