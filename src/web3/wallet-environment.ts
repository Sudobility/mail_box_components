/**
 * Where the environment can find wallets, for a connect screen's list.
 *
 * One signature on the web and on React Native (`@sudobility/components-rn`
 * exports the same three names), so shared code asks without a platform file:
 * here the answer is read from the browser, there it is "no extensions"
 * unless the app registers a detector.
 */
export interface WalletEnvironment {
  /** Browser extensions can provide a wallet (desktop Chrome, Firefox, Edge). */
  supportsExtensions: boolean;
  /** The browser itself has a wallet (Brave, Opera). */
  hasBuiltInWallet: boolean;
}

export type WalletEnvironmentDetector = () => WalletEnvironment;

let registered: WalletEnvironmentDetector | null = null;

/**
 * Replaces the detection (an app inside a wallet's own browser, a test);
 * `null` restores the browser detection.
 */
export function setWalletEnvironmentDetector(
  detector: WalletEnvironmentDetector | null
): void {
  registered = detector;
}

const isMobileBrowser = (userAgent: string) =>
  /android|iphone|ipad|mobile|tablet/i.test(userAgent);

/**
 * Extensions: not on mobile browsers, and not on Safari, which lacks the
 * Web Extensions API crypto wallets use. Built-in wallet: Brave and Opera on
 * desktop. Without a browser (server rendering) extensions are assumed.
 */
export function detectWalletEnvironment(): WalletEnvironment {
  if (registered) return registered();
  if (typeof navigator === 'undefined') {
    return { supportsExtensions: true, hasBuiltInWallet: false };
  }
  const userAgent = navigator.userAgent.toLowerCase();
  const mobile = isMobileBrowser(userAgent);
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

  let hasBuiltInWallet = false;
  if (!mobile && typeof window !== 'undefined') {
    const ethereum = (
      window as unknown as {
        ethereum?: { isBraveWallet?: boolean; isOpera?: boolean };
      }
    ).ethereum;
    const hasBraveWallet = !!(
      ethereum?.isBraveWallet ||
      (navigator as unknown as { brave?: { isBrave?: boolean } }).brave?.isBrave
    );
    const hasOperaWallet = !!(
      ethereum?.isOpera ||
      userAgent.includes('opr/') ||
      userAgent.includes('opera')
    );
    hasBuiltInWallet = hasBraveWallet || hasOperaWallet;
  }
  return { supportsExtensions: !mobile && !isSafari, hasBuiltInWallet };
}
