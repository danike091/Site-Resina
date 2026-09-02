import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import { AppProvider } from '@/contexts/AppContext';

import Metas from '@/pages/Metas';
import Gestao from '@/pages/Gestao';
import Vendas from '@/pages/Vendas';
import Visitas from '@/pages/Visitas';
import Leads from '@/pages/Leads';
import Ferias from '@/pages/Ferias';
import GeradorPedidos from '@/pages/GeradorPedidos';
import Scripit from '@/pages/Scripit';
import Prospeccao from '@/pages/Prospeccao';
import Login from '@/pages/Login';

const pages: [string, React.ComponentType][] = [
  ['Metas', Metas],
  ['Gestao', Gestao],
  ['Vendas', Vendas],
  ['Visitas', Visitas],
  ['Leads', Leads],
  ['Ferias', Ferias],
  ['GeradorPedidos', GeradorPedidos],
  ['Scripit', Scripit],
  ['Prospeccao', Prospeccao],
  ['Login', Login],
];

(async () => {
  for (const [name, Comp] of pages) {
    const div = document.createElement('div');
    div.id = 'page-' + name;
    document.body.appendChild(div);
    const localErrs: string[] = [];
    const onErr = (ev: any) => {
      localErrs.push(String(ev?.error?.stack || ev?.error?.message || ev?.message || ev));
    };
    window.addEventListener('error', onErr);
    window.addEventListener('unhandledrejection', onErr as any);
    const root = createRoot(div);
    try {
      root.render(
        <StrictMode>
          <BrowserRouter>
            <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
              <AppProvider>
                <Comp />
              </AppProvider>
            </ThemeProvider>
          </BrowserRouter>
        </StrictMode>
      );
      await new Promise((r) => setTimeout(r, 1500));
    } catch (e: any) {
      console.log(`\n### ${name}: THROW ${e?.stack || e?.message}`);
    }
    if (localErrs.length) console.log(`\n### ${name}: ${localErrs.length} error(s)\n` + localErrs.join('\n---\n'));
    else console.log(`OK ${name}`);
    try { root.unmount(); } catch {}
    window.removeEventListener('error', onErr);
    window.removeEventListener('unhandledrejection', onErr as any);
    div.remove();
    await new Promise((r) => setTimeout(r, 200));
  }
  console.log('\nALL PAGES DONE');
})();
