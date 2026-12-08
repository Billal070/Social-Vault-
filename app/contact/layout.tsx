import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Support',
  description:
    'Contact Social Vault customer support for questions about digital assets, USD wallet deposits, or existing orders.',
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
