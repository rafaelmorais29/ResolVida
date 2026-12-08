import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_PUBLIC_URL ?? 'http://localhost:3000'),
  title: {
    default: 'ResolVida — A sua vida organizada por uma inteligência que entende você',
    template: '%s — ResolVida',
  },
  description:
    'Organize problemas, monte planos de ação e conecte metas, compromissos, finanças e hábitos no ResolVida.',
  keywords: [
    'organização pessoal',
    'inteligência artificial',
    'metas',
    'finanças pessoais',
    'produtividade',
    'life graph',
  ],
  openGraph: {
    title: 'ResolVida — o Sistema Operacional da Vida Pessoal',
    description:
      'Uma inteligência central que transforma o caos da sua vida digital em clareza diária.',
    type: 'website',
    locale: 'pt_BR',
    siteName: 'ResolVida',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ResolVida',
    description: 'Sua vida organizada por uma inteligência que realmente entende você.',
  },
  robots: { index: true, follow: true },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/icon.svg', type: 'image/svg+xml' }],
  },
  alternates: { canonical: '/' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#090a0c' },
    { media: '(prefers-color-scheme: light)', color: '#f7f5f0' },
  ],
  width: 'device-width',
  initialScale: 1,
};

const themeScript = `
(function(){
  try {
    var saved = localStorage.getItem('resolvida-theme');
    var root = document.documentElement;
    if (saved === 'light') root.classList.remove('dark');
    else if (saved === 'dark') root.classList.add('dark');
  } catch(e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
