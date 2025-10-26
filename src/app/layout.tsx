import { Cairo } from 'next/font/google';
import { Providers } from './providers';
import './globals.css';

const cairo = Cairo({ 
  subsets: ['arabic'],
  weight: ['400', '600', '700'],
  display: 'swap'
});

export const metadata = {
  title: 'نظام إدارة الفواتير',
  description: 'نظام شامل لإدارة الفواتير والعملاء والوسطاء',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className={cairo.className}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}