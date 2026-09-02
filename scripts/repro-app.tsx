import { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import App from '@/App';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <Suspense fallback={<div>loading</div>}>
        <App />
      </Suspense>
    </ThemeProvider>
  </BrowserRouter>
);

setTimeout(() => { console.log('[REPRO] done'); }, 4000);
