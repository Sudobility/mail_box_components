import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AuthStatus, ChainType } from '@sudobility/types';
import {
  WalletConnectScreen,
  WalletDropdownMenu,
  WalletIcon,
  WalletVerifyScreen,
  type WalletOption,
} from '../index';

const connectLabels = {
  ethereum: 'Ethereum',
  solana: 'Solana',
  available: 'Available',
  notAvailable: 'Not Available',
  noWalletText: 'No wallet?',
  installMetaMask: 'Install MetaMask',
  installPhantom: 'Install Phantom',
  extensionsNotSupported: 'No extensions here',
  useChromeForSolana: 'Use a desktop browser',
};
const verifyLabels = {
  pageTitle: 'Verify',
  pageDescription: 'Sign to verify',
  connectedWalletLabel: 'Connected Wallet',
  ethereumChainLabel: 'Ethereum',
  solanaChainLabel: 'Solana',
  signInEthereumTitle: 'Sign with Ethereum',
  signInEthereumDescription: 'Proves the wallet is yours',
  signInSolanaTitle: 'Sign with Solana',
  signInSolanaDescription: 'Proves the Solana wallet is yours',
  signMessageButton: 'Sign Message',
  signingButton: 'Signing...',
  useDifferentWallet: 'Use a different wallet',
};
const option = (
  name: string,
  onClick = vi.fn(),
  more: Partial<WalletOption> = {}
): WalletOption => ({
  id: name,
  name,
  available: true,
  chainType: 'evm',
  onClick,
  ...more,
});

describe('WalletIcon', () => {
  it('draws the connector icon, named after the wallet', () => {
    render(<WalletIcon wallet='MetaMask' connector={{ icon: 'data:x' }} />);
    const img = screen.getByAltText('MetaMask wallet');
    expect(img).toHaveAttribute('src', 'data:x');
    expect(img.className).toContain('w-8 h-8');
  });

  it('falls back to the icon file of a known wallet, then the default', () => {
    render(<WalletIcon wallet='WalletConnect' className='w-5 h-5' />);
    const img = screen.getByAltText('WalletConnect wallet');
    expect(img).toHaveAttribute('src', '/wallet-icons/walletconnect.svg');
    fireEvent.error(img);
    expect(img).toHaveAttribute('src', '/wallet-icons/default.svg');
  });
});

describe('WalletConnectScreen', () => {
  it('lists the wallets of the active tab and connects the one pressed', () => {
    const onClick = vi.fn();
    const onTabChange = vi.fn();
    render(
      <WalletConnectScreen
        evmWallets={[option('MetaMask', onClick), option('WalletConnect')]}
        solanaWallets={[option('Phantom', vi.fn(), { chainType: 'solana' })]}
        activeTab='ethereum'
        onTabChange={onTabChange}
        labels={connectLabels}
      />
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Connect MetaMask wallet for Ethereum network',
      })
    );
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Phantom')).toBeNull();
    expect(
      screen.getByRole('link', { name: 'Install MetaMask' })
    ).toHaveAttribute('href', 'https://metamask.io/download/');
    fireEvent.click(screen.getByRole('button', { name: /Solana/ }));
    expect(onTabChange).toHaveBeenCalledWith('solana');
  });

  it('disables every wallet while one is connecting', () => {
    render(
      <WalletConnectScreen
        evmWallets={[option('MetaMask'), option('WalletConnect')]}
        solanaWallets={[]}
        activeTab='ethereum'
        onTabChange={() => {}}
        connectingWallet='MetaMask'
        labels={connectLabels}
      />
    );
    for (const button of screen.getAllByRole('button', { name: /^Connect / }))
      expect(button).toBeDisabled();
  });

  it('shows the error and, without extensions, the Solana notice', () => {
    render(
      <WalletConnectScreen
        evmWallets={[]}
        solanaWallets={[option('Phantom', vi.fn(), { chainType: 'solana' })]}
        activeTab='solana'
        onTabChange={() => {}}
        error='It failed'
        browserSupportsExtensions={false}
        labels={connectLabels}
      />
    );
    expect(screen.getByText('It failed')).toBeInTheDocument();
    expect(screen.getByText('No extensions here')).toBeInTheDocument();
    expect(screen.queryByText('Phantom')).toBeNull();
  });

  it('shows only the progress while auto-connecting', () => {
    render(
      <WalletConnectScreen
        evmWallets={[option('MetaMask')]}
        solanaWallets={[]}
        activeTab='ethereum'
        onTabChange={() => {}}
        isAutoConnecting
        labels={{ ...connectLabels, autoConnectTitle: 'Connecting' }}
      />
    );
    expect(screen.getByText('Connecting')).toBeInTheDocument();
    expect(screen.queryByText('MetaMask')).toBeNull();
  });
});

describe('WalletVerifyScreen', () => {
  it('signs, and offers another wallet', () => {
    const onSign = vi.fn();
    const onUseDifferentWallet = vi.fn();
    render(
      <WalletVerifyScreen
        walletAddress='0xabc'
        chainType={ChainType.EVM}
        walletProvider='MetaMask'
        walletConnector={{ icon: 'data:x' }}
        isSigning={false}
        onSign={onSign}
        onUseDifferentWallet={onUseDifferentWallet}
        labels={verifyLabels}
      />
    );
    expect(screen.getByText('0xabc')).toBeInTheDocument();
    expect(screen.getByText('Sign with Ethereum')).toBeInTheDocument();
    expect(screen.getByAltText('MetaMask wallet')).toHaveAttribute(
      'src',
      'data:x'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Sign Message' }));
    expect(onSign).toHaveBeenCalledTimes(1);
    fireEvent.click(
      screen.getByRole('button', { name: 'Use a different wallet' })
    );
    expect(onUseDifferentWallet).toHaveBeenCalledTimes(1);
  });

  it('is busy while signing and shows an error, with the Solana texts', () => {
    render(
      <WalletVerifyScreen
        walletAddress='So1ana'
        chainType={ChainType.SOLANA}
        isSigning
        error='Cancelled'
        onSign={() => {}}
        onUseDifferentWallet={() => {}}
        labels={verifyLabels}
      />
    );
    expect(screen.getByRole('button', { name: 'Signing...' })).toBeDisabled();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(screen.getByText('Sign with Solana')).toBeInTheDocument();
  });
});

describe('WalletDropdownMenu', () => {
  it('shows the short address and status, and runs a menu item', () => {
    const onClick = vi.fn();
    const Icon = ({ className }: { className?: string }) => (
      <i data-testid='icon' className={className} />
    );
    render(
      <WalletDropdownMenu
        walletAddress='0x1234567890abcdef1234567890abcdef12345678'
        authStatus={AuthStatus.VERIFIED}
        chainType={ChainType.EVM}
        statusLabels={{ verified: 'Checked' }}
        menuItems={[
          { id: 'copy', label: 'Copy', icon: Icon, onClick },
          { id: 'sep', label: '', onClick: () => {}, separator: true },
          { id: 'out', label: 'Disconnect', onClick: () => {} },
        ]}
      />
    );
    expect(screen.getByText('0x1234...5678')).toBeInTheDocument();
    expect(screen.getByText('Checked')).toBeInTheDocument();
    expect(screen.queryByText('Copy')).toBeNull();
    fireEvent.click(screen.getAllByRole('button')[0]);
    expect(screen.getByTestId('icon')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
