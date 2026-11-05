import { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  Trophy, Send, Eye, FileText, CheckCircle2, Loader2, CalendarDays,
} from 'lucide-react';
import {
  obterRelatorioPessoal,
  type RelatorioPessoalPayload,
} from '@/lib/relatorio-pessoal';
import { RelatorioPessoalView } from '@/components/RelatorioPessoal';

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

interface Enviado {
  userId: string;
  mesChave: string;
  enviadoEm: string;
}

export default function RelatoriosIndividuais() {
  const { currentUser, data } = useApp();
  const vendedores = data.users.filter(u => u.role === 'vendedor' || u.role === 'gestor');

  const now = new Date();
  const [mesSel, setMesSel] = useState(now.getMonth() + 1);
  const [anoSel, setAnoSel] = useState(now.getFullYear());

  const [enviados, setEnviados] = useState<Enviado[]>([]);
  const [loadingEnv, setLoadingEnv] = useState(false);
  const [gerando, setGerando] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [enviandoTodos, setEnviandoTodos] = useState(false);
  const [preview, setPreview] = useState<RelatorioPessoalPayload | null>(null);

  const mesChave = `${anoSel}-${String(mesSel).padStart(2, '0')}`;

  const carregarEnviados = async () => {
    setLoadingEnv(true);
    try {
      const { data: rows } = await supabase
        .from('relatorios_pessoais')
        .select('user_id, mes_chave, enviado_em')
        .order('mes_chave', { ascending: false });
      setEnviados((rows || []).map((r: { user_id: string; mes_chave: string; enviado_em: string }) => ({
        userId: r.user_id, mesChave: r.mes_chave, enviadoEm: r.enviado_em,
      })));
    } catch {
      // silencioso
    } finally {
      setLoadingEnv(false);
    }
  };

  useEffect(() => { carregarEnviados(); }, []);

  const foiEnviado = (userId: string) =>
    enviados.some(e => e.userId === userId && e.mesChave === mesChave);

  const gerar = async (userId: string, nome: string, username: string) => {
    setGerando(userId);
    try {
      const payload = await obterRelatorioPessoal(
        userId, nome, username, mesSel, anoSel,
        data.vendas, data.clientes, data.visitas, data.leads, data.negociacoesHist,
      );
      setPreview(payload);
    } catch (err) {
      console.error(err);
      toast.error('Erro ao gerar relatório individual');
    } finally {
      setGerando(null);
    }
  };

  const enviar = async (userId: string, nome: string, username: string) => {
    setEnviando(userId);
    try {
      const payload = await obterRelatorioPessoal(
        userId, nome, username, mesSel, anoSel,
        data.vendas, data.clientes, data.visitas, data.leads, data.negociacoesHist,
      );
      const { error } = await supabase.from('relatorios_pessoais').upsert({
        user_id: userId,
        nome_vendedor: nome,
        mes_chave: mesChave,
        mes: mesSel,
        ano: anoSel,
        payload,
        gerado_por: currentUser?.id || null,
        enviado_em: new Date().toISOString(),
      }, { onConflict: 'user_id,mes_chave' });
      if (error) throw error;
      toast.success(`Relatório de ${nome} enviado! Ele verá o botão "Ver relatório pessoal" no topo.`);
      await carregarEnviados();
    } catch (err) {
      console.error(err);
      toast.error('Erro ao enviar relatório');
    } finally {
      setEnviando(null);
    }
  };

  const enviarTodos = async () => {
    setEnviandoTodos(true);
    let ok = 0;
    let erros = 0;
    try {
      for (const v of vendedores) {
        try {
          const payload = await obterRelatorioPessoal(
            v.id, v.name, v.username, mesSel, anoSel,
            data.vendas, data.clientes, data.visitas, data.leads, data.negociacoesHist,
          );
          const { error } = await supabase.from('relatorios_pessoais').upsert({
            user_id: v.id,
            nome_vendedor: v.name,
            mes_chave: mesChave,
            mes: mesSel,
            ano: anoSel,
            payload,
            gerado_por: currentUser?.id || null,
            enviado_em: new Date().toISOString(),
          }, { onConflict: 'user_id,mes_chave' });
          if (error) { erros++; } else { ok++; }
        } catch {
          erros++;
        }
      }
      if (erros === 0) {
        toast.success(`${ok} relatório(s) enviado(s) com sucesso! Os vendedores verão a notificação no topo.`);
      } else if (ok > 0) {
        toast.warning(`${ok} enviados, ${erros} com erro.`);
      } else {
        toast.error('Não foi possível enviar os relatórios.');
      }
      await carregarEnviados();
    } finally {
      setEnviandoTodos(false);
    }
  };

  // Lista de meses/anos disponíveis para seleção (últimos 12 + atual)
  const mesesOpcoes: { mes: number; ano: number; chave: string }[] = [];
  let m = now.getMonth() + 1;
  let y = now.getFullYear();
  for (let i = 0; i < 14; i++) {
    mesesOpcoes.push({ mes: m, ano: y, chave: `${y}-${String(m).padStart(2, '0')}` });
    m--; if (m === 0) { m = 12; y--; }
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho + seletor de mês */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Trophy className="w-4 h-4 text-primary" /> Relatórios individuais por vendedor
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Gere o relatório individual de cada vendedor e envie para ele visualizar.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={enviarTodos}
            disabled={enviandoTodos || vendedores.length === 0}
            className="gap-1.5"
          >
            {enviandoTodos ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Enviar para todos
          </Button>
          <CalendarDays className="w-4 h-4 text-muted-foreground" />
          <Select
            value={mesChave}
            onValueChange={v => {
              const [a, mo] = v.split('-').map(Number);
              setAnoSel(a); setMesSel(mo);
            }}
          >
            <SelectTrigger className="w-[190px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {mesesOpcoes.map(o => (
                <SelectItem key={o.chave} value={o.chave}>
                  {MESES[o.mes - 1]}/{o.ano}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {loadingEnv ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
        </div>
      ) : vendedores.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-muted-foreground text-sm">
            Nenhum vendedor cadastrado.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {vendedores.map(v => {
            const enviado = foiEnviado(v.id);
            const envInfo = enviados.find(e => e.userId === v.id && e.mesChave === mesChave);
            return (
              <Card key={v.id} className={enviado ? 'border-emerald-500/40' : ''}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shrink-0 overflow-hidden">
                      {v.avatar ? (
                        <img src={v.avatar} alt={v.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-primary-foreground font-bold">{v.name.charAt(0)}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground truncate">{v.name}</p>
                      <p className="text-xs text-muted-foreground">@{v.username}</p>
                    </div>
                    {enviado && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" /> Enviado
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-muted-foreground">
                    Período: <span className="font-medium text-foreground">{MESES[mesSel - 1]}/{anoSel}</span>
                    {envInfo && (
                      <span className="block mt-0.5">Enviado em {new Date(envInfo.enviadoEm).toLocaleDateString('pt-BR')}</span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => gerar(v.id, v.name, v.username)}
                      disabled={gerando === v.id}
                      className="gap-1.5"
                    >
                      {gerando === v.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
                      Gerar
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => enviar(v.id, v.name, v.username)}
                      disabled={enviando === v.id}
                      className="gap-1.5"
                    >
                      {enviando === v.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Enviar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pré-visualização do relatório gerado */}
      <Dialog open={!!preview} onOpenChange={open => { if (!open) setPreview(null); }}>
        <DialogContent className="max-w-3xl w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" /> Pré-visualização do relatório
            </DialogTitle>
          </DialogHeader>
          {preview && <RelatorioPessoalView p={preview} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
