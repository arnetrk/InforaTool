import './globals.css';

export const metadata = {
  title: 'InforaTool',
  description: 'Formulare feldweise über Gastzugänge abstimmen und nach Freigabe ins Fim-Repository exportieren',
};

export default function RootLayout({ children }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
