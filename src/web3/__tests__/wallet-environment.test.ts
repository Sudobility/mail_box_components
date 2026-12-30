import { afterEach, describe, expect, it } from 'vitest';
import {
  detectWalletEnvironment,
  setWalletEnvironmentDetector,
} from '../wallet-environment';

const defaultUA = window.navigator.userAgent;
const setUA = (value: string) =>
  Object.defineProperty(window.navigator, 'userAgent', {
    value,
    configurable: true,
  });
const globals = window as unknown as { ethereum?: unknown };
const brave = window.navigator as unknown as { brave?: unknown };

const CHROME =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const OPERA = `${CHROME} OPR/114.0.0.0`;

afterEach(() => {
  setUA(defaultUA);
  delete globals.ethereum;
  delete brave.brave;
  setWalletEnvironmentDetector(null);
});

describe('detectWalletEnvironment', () => {
  it('desktop Chrome takes extensions and has no wallet of its own', () => {
    setUA(CHROME);
    expect(detectWalletEnvironment()).toEqual({
      supportsExtensions: true,
      hasBuiltInWallet: false,
    });
  });

  it('Safari and mobile browsers take no extensions', () => {
    for (const ua of [SAFARI, IPHONE, ANDROID_CHROME]) {
      setUA(ua);
      expect(detectWalletEnvironment().supportsExtensions).toBe(false);
    }
  });

  it('finds the wallet built into Brave and Opera', () => {
    setUA(CHROME);
    globals.ethereum = { isBraveWallet: true };
    expect(detectWalletEnvironment().hasBuiltInWallet).toBe(true);
    delete globals.ethereum;

    brave.brave = { isBrave: true };
    expect(detectWalletEnvironment().hasBuiltInWallet).toBe(true);
    delete brave.brave;

    globals.ethereum = { isOpera: true };
    expect(detectWalletEnvironment().hasBuiltInWallet).toBe(true);
    delete globals.ethereum;

    setUA(OPERA);
    expect(detectWalletEnvironment()).toEqual({
      supportsExtensions: true,
      hasBuiltInWallet: true,
    });
  });

  it('never reports a built-in wallet on a mobile browser', () => {
    setUA(ANDROID_CHROME);
    globals.ethereum = { isBraveWallet: true };
    expect(detectWalletEnvironment()).toEqual({
      supportsExtensions: false,
      hasBuiltInWallet: false,
    });
  });

  it('asks a registered detector first, until it is cleared', () => {
    setUA(SAFARI);
    setWalletEnvironmentDetector(() => ({
      supportsExtensions: true,
      hasBuiltInWallet: true,
    }));
    expect(detectWalletEnvironment()).toEqual({
      supportsExtensions: true,
      hasBuiltInWallet: true,
    });
    setWalletEnvironmentDetector(null);
    expect(detectWalletEnvironment().supportsExtensions).toBe(false);
  });
});
