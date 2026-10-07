// Reinicia o servidor de preview do Vite quando o esbuild trava ("The service is no longer running").
// Mata os processos do vite em execução; o backend da plataforma reinicia o servidor automaticamente.
import { execSync } from 'child_process';

try {
  // Lista PIDs que correspondem ao vite dev server na porta 8080
  const out = execSync("pgrep -f 'vite --host'", { encoding: 'utf8' });
  const pids = out.split('\n').map(s => s.trim()).filter(Boolean).map(Number);
  if (pids.length === 0) {
    console.log('Nenhum processo vite encontrado — o backend vai reiniciá-lo.');
  } else {
    for (const pid of pids) {
      try { process.kill(pid, 'SIGTERM'); console.log(`SIGTERM enviado para ${pid}`); }
      catch (e) { try { process.kill(pid, 'SIGKILL'); console.log(`SIGKILL enviado para ${pid}`); } catch (e2) { console.log(`Não foi possível matar ${pid}: ${e2.message}`); } }
    }
    // Dá um tempinho e garante com SIGKILL os que sobrarem
    setTimeout(() => {
      for (const pid of pids) {
        try { process.kill(pid, 'SIGKILL'); } catch (_) {}
      }
      console.log('Servidor de preview reiniciado. O backend subirá um novo automaticamente.');
    }, 1500);
  }
} catch (e) {
  console.log('Nenhum processo vite encontrado (pgrep vazio). O backend já vai subir um novo.');
}
