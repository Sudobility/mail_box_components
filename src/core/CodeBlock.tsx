import React, { useEffect, useRef, useState } from 'react';
import { ClipboardDocumentIcon, CheckIcon } from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';
import { useCodeLoader } from '../hooks/useCodeLoader';
import { ui, designTokens } from '@sudobility/design';

export interface CodeBlockProps {
  /** Web only: loads the code from `/code/<filename>`. */
  filename?: string;
  /** The text shown, as written (white space kept). */
  code?: string;
  /** Names the language (a `language-<name>` class on the web). */
  language?: string;
  /** Header text. Default: the file name, else `<language> code`. */
  title?: string;
  className?: string;
  /** Show the copy button in the header. Default true. */
  showCopy?: boolean;
  /** Show the header (title and copy button). Default true. */
  showHeader?: boolean;
  /**
   * The copy button's tooltip and accessible name. Default: the
   * `codeBlock.copyCode` translation (`'Copy code'`).
   */
  copyLabel?: string;
  /** Called after the code was copied. */
  onCopy?: () => void;
  /** The copy button's icon. Default: a clipboard. */
  copyIcon?: React.ReactNode;
  /** The icon shown for two seconds after copying. Default: a check mark. */
  copiedIcon?: React.ReactNode;
  /**
   * What is shown when there is no code. Default: the `codeBlock.noCode`
   * translation (`'No code to display'`) in a muted box. An empty string
   * draws the block as usual, with nothing in it.
   */
  emptyText?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

/**
 * CodeBlock - A versatile code display component with syntax highlighting and copy functionality
 *
 * Can work in two modes:
 * 1. File loading mode: Pass `filename` to load code from `/code/${filename}`
 * 2. Direct code mode: Pass `code` and optionally `language` directly
 *
 * Features:
 * - Syntax highlighting support for multiple languages
 * - Copy to clipboard functionality
 * - Loading and error states (for file mode)
 * - Customizable styling and behavior
 */
export const CodeBlock: React.FC<CodeBlockProps> = ({
  filename,
  code: directCode,
  language: directLanguage,
  title,
  className = '',
  showCopy = true,
  showHeader = true,
  copyLabel,
  onCopy,
  copyIcon,
  copiedIcon,
  emptyText,
  testID,
}) => {
  const { t } = useTranslation('codeBlock');
  const { code: loadedCode, loading, error } = useCodeLoader(filename || '');
  const [copied, setCopied] = useState(false);
  // The check mark's two seconds: one timer, restarted by a second copy and
  // cleared on unmount (a copy that resolves after unmount starts none).
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (copiedTimer.current !== null) clearTimeout(copiedTimer.current);
      copiedTimer.current = null;
    };
  }, []);

  // Use direct code if provided, otherwise use loaded code
  const code = directCode || loadedCode;

  // Determine file extension for syntax highlighting class
  const getLanguageFromFilename = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'sol':
        return 'solidity';
      case 'js':
      case 'mjs':
        return 'javascript';
      case 'ts':
        return 'typescript';
      case 'sh':
        return 'bash';
      case 'graphql':
        return 'graphql';
      case 'json':
        return 'json';
      case 'css':
        return 'css';
      case 'html':
        return 'html';
      case 'jsx':
        return 'jsx';
      case 'tsx':
        return 'tsx';
      case 'py':
        return 'python';
      case 'java':
        return 'java';
      case 'cpp':
      case 'c':
        return 'cpp';
      case 'go':
        return 'go';
      case 'rs':
        return 'rust';
      case 'php':
        return 'php';
      case 'rb':
        return 'ruby';
      default:
        return 'text';
    }
  };

  // Determine language for syntax highlighting
  const language =
    directLanguage || (filename ? getLanguageFromFilename(filename) : 'text');

  const handleCopy = async () => {
    if (code) {
      try {
        await navigator.clipboard.writeText(code);
        if (mounted.current) {
          setCopied(true);
          if (copiedTimer.current !== null) clearTimeout(copiedTimer.current);
          copiedTimer.current = setTimeout(() => {
            copiedTimer.current = null;
            setCopied(false);
          }, 2000);
        }
        onCopy?.();
      } catch {
        // Copy failed
      }
    }
  };

  // Loading state (only for file loading mode)
  if (filename && loading) {
    return (
      <div
        className={`bg-muted text-muted-foreground ${designTokens.radius.lg} p-4 font-mono text-sm ${className}`}
      >
        <div className={`${ui.states.loading} text-muted-foreground`}>
          {t('loadingCode', 'Loading code...')}
        </div>
      </div>
    );
  }

  // Error state (only for file loading mode)
  if (filename && error) {
    return (
      <div
        className={`bg-muted text-destructive ${designTokens.radius.lg} p-4 font-mono text-sm ${className}`}
      >
        {t('error', 'Error')}: {error}
      </div>
    );
  }

  // No code to display
  if (!code && emptyText !== '') {
    return (
      <div
        className={`bg-muted text-muted-foreground ${designTokens.radius.lg} p-4 font-mono text-sm ${className}`}
      >
        {emptyText ?? t('noCode', 'No code to display')}
      </div>
    );
  }

  return (
    <div
      data-testid={testID}
      className={`bg-muted ${designTokens.radius.lg} border border-border ${designTokens.shadow.lg} ${className}`}
    >
      {/* Header with filename/title and copy button */}
      {showHeader && (
        <div className='flex items-center justify-between px-4 py-2 border-b border-border bg-card'>
          <span className='text-sm text-foreground font-mono'>
            {title || filename || `${language} code`}
          </span>
          {showCopy && (
            <button
              onClick={handleCopy}
              className={`p-2 text-muted-foreground hover:text-foreground hover:bg-accent ${designTokens.radius.lg} ${ui.transition.all} group`}
              type='button'
              title={copyLabel ?? t('copyCode', 'Copy code')}
              aria-label={copyLabel ?? t('copyCode', 'Copy code')}
              data-testid={testID ? `${testID}-copy` : undefined}
            >
              {copied
                ? (copiedIcon ?? <CheckIcon className='h-4 w-4 text-success' />)
                : (copyIcon ?? (
                    <ClipboardDocumentIcon className='h-4 w-4 group-hover:scale-110 transition-transform' />
                  ))}
            </button>
          )}
        </div>
      )}

      {/* Code content */}
      <div
        className='p-4 overflow-x-auto text-left'
        // A thin scrollbar in the theme's colours, without a plugin.
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor:
            'hsl(var(--border, 0 0% 80%)) hsl(var(--muted, 0 0% 96%))',
        }}
      >
        <pre className={`text-sm language-${language}`}>
          <code className='text-foreground'>{code}</code>
        </pre>
      </div>
    </div>
  );
};
