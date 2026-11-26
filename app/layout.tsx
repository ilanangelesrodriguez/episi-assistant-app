import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Providers } from './providers';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'EPISI Assistant | Orientación universitaria',
  description: 'Asistente de orientación administrativa y académica de la Escuela Profesional de Ingeniería de Sistemas e Informática, UNS.',
  icons: { icon: '/episi.svg' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: [{media:'(prefers-color-scheme: light)', color:'#f8f9fc'},{media:'(prefers-color-scheme: dark)',color:'#111827'}] };
export default function RootLayout({children}: {children: ReactNode}) {
  return <html lang="es" suppressHydrationWarning><body><Providers>{children}</Providers></body></html>;
}
