/**
 * The props the form and dialog components share with @sudobility/components-rn
 * under the web names (@sudobility/ui contract): each reaches the DOM, and
 * FormModal moves focus into itself on open and back on close.
 */
import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Label } from '../forms/inputs/label';
import { TextArea } from '../ui/text-area';
import { Modal } from '../ui/modal';
import { FormModal } from '../ui/form-modal';

const noop = () => {};

describe('Input web attributes', () => {
  it('passes type, inputMode, autoCapitalize, autoCorrect, autoComplete and enterKeyHint', () => {
    render(
      <Input
        aria-label='Email'
        type='email'
        inputMode='email'
        autoCapitalize='none'
        autoCorrect='off'
        autoComplete='email'
        enterKeyHint='next'
      />
    );
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('inputmode', 'email');
    expect(input).toHaveAttribute('autocapitalize', 'none');
    expect(input).toHaveAttribute('autocorrect', 'off');
    expect(input).toHaveAttribute('autocomplete', 'email');
    expect(input).toHaveAttribute('enterkeyhint', 'next');
  });
});

describe('Button aria and type', () => {
  it('passes aria-expanded, aria-controls, aria-pressed and type', () => {
    render(
      <Button
        type='submit'
        aria-expanded='true'
        aria-controls='menu'
        aria-pressed={false}
      >
        Menu
      </Button>
    );
    const button = screen.getByRole('button', { name: 'Menu' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute('aria-controls', 'menu');
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('Label htmlFor and TextArea id', () => {
  it('names the TextArea it points at', () => {
    render(
      <>
        <Label htmlFor='bio'>Bio</Label>
        <TextArea id='bio' value='' onChange={noop} />
      </>
    );
    expect(screen.getByLabelText('Bio')).toHaveAttribute('id', 'bio');
  });

  it('TextArea passes aria-label, autoCapitalize and autoCorrect', () => {
    render(
      <TextArea
        aria-label='Notes'
        autoCapitalize='sentences'
        autoCorrect='on'
        value=''
        onChange={noop}
      />
    );
    const area = screen.getByRole('textbox', { name: 'Notes' });
    expect(area).toHaveAttribute('autocapitalize', 'sentences');
    expect(area).toHaveAttribute('autocorrect', 'on');
  });
});

describe('Modal names', () => {
  it('takes aria-labelledby and closeAriaLabel', () => {
    render(
      <Modal
        isOpen
        onClose={noop}
        title='Heading'
        aria-labelledby='heading'
        closeAriaLabel='Dismiss'
      >
        body
      </Modal>
    );
    expect(screen.getByRole('dialog', { name: 'Heading' })).toHaveAttribute(
      'aria-labelledby',
      'heading'
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument();
  });
});

describe('FormModal', () => {
  it('puts className on the dialog and shows savingLabel while saving', () => {
    render(
      <FormModal
        open
        title='T'
        onClose={noop}
        onSave={noop}
        saving
        savingLabel='Storing…'
        className='custom-panel'
      >
        body
      </FormModal>
    );
    expect(screen.getByRole('dialog')).toHaveClass('custom-panel');
    expect(screen.getByRole('button', { name: 'Storing…' })).toBeDisabled();
  });

  it('renders actions with ariaLabel and loadingLabel', async () => {
    const onClick = vi.fn();
    render(
      <FormModal
        open
        title='T'
        onClose={noop}
        actions={[
          { label: 'Back', onClick, ariaLabel: 'Go back' },
          { label: 'Next', onClick: noop, loading: true, loadingLabel: 'Wait' },
        ]}
      >
        body
      </FormModal>
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Wait' })).toBeDisabled();
  });

  function Harness({ autoFocusAction = false }: { autoFocusAction?: boolean }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type='button' onClick={() => setOpen(true)}>
          Open
        </button>
        <FormModal
          open={open}
          title='Edit'
          onClose={() => setOpen(false)}
          actions={[
            {
              label: 'Done',
              onClick: () => setOpen(false),
              autoFocus: autoFocusAction,
            },
          ]}
        >
          <input aria-label='Name' />
        </FormModal>
      </>
    );
  }

  it('moves focus to the first field on open and restores it on close', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await user.click(opener);
    expect(screen.getByLabelText('Name')).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('keeps an autoFocus action focused, and still restores focus on close', async () => {
    const user = userEvent.setup();
    render(<Harness autoFocusAction />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await user.click(opener);
    const done = screen.getByRole('button', { name: 'Done' });
    expect(done).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('focuses the dialog itself when it holds nothing focusable', () => {
    render(
      <FormModal open title='Info' onClose={noop} actions={[]}>
        text only
      </FormModal>
    );
    expect(screen.getByRole('dialog')).toHaveFocus();
  });
});
