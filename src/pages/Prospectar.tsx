import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
  Building2, MapPin, Globe, Package, Hash,
  Loader2, Sparkles, RefreshCw, AlertCircle,
  CheckCircle2, Factory, TrendingUp, FlaskConical, Phone,
  ShieldAlert, Clock
} from 'lucide-react';

interface EmpresaProspectada {
  nome: string;
  cnpj: string;
  endereco: string;
  cidade: string;
  estado: string;
  telefone: string;
  site: string;
  produtos: string[];
  resinasPotenciais: string[];
  segmento: string;
  porte: 'Pequeno' | 'Médio' | 'Grande';
  potencialConsumo: string;
  observacao: string;
  score: number; // 1-10
}

const FRASES_PENSAMENTO = [
  'Mapeando indústrias de embalagens flexíveis no Brasil...',
  'Filtrando fabricantes de filmes e bobinas plásticas...',
  'Descartando plástico rígido, PET e injeção plástica...',
  'Identificando consumidores de PEBD, PEBDL e PEAD...',
  'Verificando CNPJs e dados cadastrais...',
  'Avaliando potencial de consumo mensal por empresa...',
  'Calculando score de qualificação...',
  'Selecionando as 4 melhores oportunidades...',
];

const EMPRESAS_EXEMPLO: EmpresaProspectada[] = [
  {
    nome: 'FlexiPak Indústria de Embalagens Ltda',
    cnpj: '12.345.678/0001-90',
    endereco: 'Av. das Indústrias, 1.250 - Distrito Industrial',
    cidade: 'Campinas',
    estado: 'SP',
    telefone: '(19) 3301-4500',
    site: 'www.flexipak.com.br',
    produtos: ['Filmes stretch', 'Bobinas de polietileno', 'Embalagens flexíveis para alimentos'],
    resinasPotenciais: ['PEBD', 'PEBDL'],
    segmento: 'Filmes e Embalagens Flexíveis',
    porte: 'Médio',
    potencialConsumo: '80 – 150 ton/mês',
    observacao: 'Fabricante especializado em filmes stretch e embalagens para food service. Opera linha de coextrusão de 3 camadas. Alta demanda por PEBDL para linha de filmes de alta resistência.',
    score: 9,
  },
  {
    nome: 'PoliFilmes do Brasil S.A.',
    cnpj: '98.765.432/0001-10',
    endereco: 'Rua Industrial, 540 - Polo Industrial Sul',
    cidade: 'Joinville',
    estado: 'SC',
    telefone: '(47) 3422-8800',
    site: 'www.polifilmes.com.br',
    produtos: ['Sacos plásticos industriais', 'Bobinas de PEAD', 'Filme agrícola silagem'],
    resinasPotenciais: ['PEAD', 'PEBD'],
    segmento: 'Sacos e Bobinas Industriais',
    porte: 'Grande',
    potencialConsumo: '200 – 400 ton/mês',
    observacao: 'Um dos maiores fabricantes de sacarias industriais do Sul do Brasil. Extrusão soprada de grande porte. Potencial de consumo elevado de PEAD para sacos de alta tenacidade.',
    score: 10,
  },
  {
    nome: 'AgroBag Embalagens Agrícolas Ltda',
    cnpj: '34.567.890/0001-55',
    endereco: 'Rod. BR-163, Km 38 - Zona Industrial',
    cidade: 'Sorriso',
    estado: 'MT',
    telefone: '(66) 3544-1200',
    site: 'www.agrobag.com.br',
    produtos: ['Sacolas para colheita', 'Filme silagem', 'Embalagens de adubo'],
    resinasPotenciais: ['PEBDL', 'PEAD'],
    segmento: 'Embalagens Agrícolas Flexíveis',
    porte: 'Médio',
    potencialConsumo: '60 – 120 ton/mês',
    observacao: 'Atende o agronegócio do Centro-Oeste com filmes de silagem e embalagens de defensivos. Sazonalidade alta no 1º semestre. Demanda por PEBDL para filmes de alta resistência ao estiramento.',
    score: 8,
  },
  {
    nome: 'TransPak Embalagens Transparentes',
    cnpj: '56.789.012/0001-33',
    endereco: 'Av. Comercial, 780 - Parque Industrial Norte',
    cidade: 'Londrina',
    estado: 'PR',
    telefone: '(43) 3377-5500',
    site: 'www.transpak.ind.br',
    produtos: ['Filmes transparentes para varejo', 'Bobinas tubulares', 'Sacolas de supermercado'],
    resinasPotenciais: ['PEBD', 'PEBDL'],
    segmento: 'Filmes Transparentes e Sacolas',
    porte: 'Pequeno',
    potencialConsumo: '30 – 60 ton/mês',
    observacao: 'Fabricante de filmes transparentes para embalagem de hortifrúti e varejo. Linha de extrusão soprada. Consome predominantemente PEBD de baixa densidade para filmes macios e transparentes.',
    score: 7,
  },
];

const PROMPT_IA = `Você é um especialista sênior em prospecção de clientes para distribuidoras de resinas de polietileno no Brasil.

MISSÃO: Identificar EXATAMENTE 4 empresas brasileiras REAIS que sejam fábricas ou indústrias transformadoras de PLÁSTICO FLEXÍVEL com alto potencial de consumo de resinas de polietileno.

=== PERFIL ALVO (PRIORIZAR) ===
Empresas que fabricam ou vendam:
• Filmes plásticos (stretch, shrink, agrícola, silagem)
• Bobinas plásticas (sopradas ou planas)
• Embalagens flexíveis (food grade, industrial, varejo)
• Sacos e sacolas plásticas
• Embalagens transparentes de polietileno
• Produtos por coextrusão ou extrusão de filmes

Matérias-primas que devem consumir:
• PEBD (Polietileno de Baixa Densidade)
• PEBDL (Polietileno de Baixa Densidade Linear)
• PEAD (Polietileno de Alta Densidade)

=== EMPRESAS PROIBIDAS (DESCARTAR) ===
NÃO incluir empresas que trabalhem com:
• Plástico rígido (caixas, baldes, potes)
• PET, PP, PS, ABS para produtos rígidos
• Injeção plástica
• Garrafas, frascos ou bisnagas
• Tampas e peças plásticas
• Utilidades domésticas rígidas

=== FORMATO DE RESPOSTA (somente JSON) ===
{
  "empresas": [
    {
      "nome": "Razão social completa",
      "cnpj": "XX.XXX.XXX/XXXX-XX",
      "endereco": "Rua, número e bairro/distrito",
      "cidade": "Cidade",
      "estado": "UF (2 letras)",
      "telefone": "(XX) XXXX-XXXX",
      "site": "www.site.com.br",
      "produtos": ["produto principal 1", "produto principal 2", "produto principal 3"],
      "resinasPotenciais": ["PEBD", "PEBDL", "PEAD"],
      "segmento": "Subcategoria específica (ex: Filmes Stretch, Sacolas Plásticas)",
      "porte": "Pequeno ou Médio ou Grande",
      "potencialConsumo": "Estimativa em ton/mês (ex: 50 - 100 ton/mês)",
      "observacao": "Análise de 2-3 frases sobre o perfil de compra, processo produtivo e oportunidade comercial",
      "score": 8
    }
  ]
}

REGRAS IMPORTANTES:
1. Inclua empresas de regiões variadas do Brasil (Sudeste, Sul, Centro-Oeste, Nordeste)
2. Varie os portes: ao menos 1 grande, 2 médias, 1 pequena
3. Score deve refletir: volume potencial, adequação ao perfil e facilidade de abordagem (1-10)
4. Priorize empresas com processo de extrusão (soprada ou plana) e coextrusão
5. Forneça APENAS o JSON, sem texto adicional antes ou depois`;

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 9 ? 'bg-chart-3/20 text-chart-3 border-chart-3/30' :
    score >= 7 ? 'bg-primary/15 text-primary border-primary/30' :
    'bg-muted text-muted-foreground border-border';
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded border ${color}`}>
      <TrendingUp className="w-3 h-3" />
      Score {score}/10
    </span>
  );
}

function PorteBadge({ porte }: { porte: string }) {
  const color =
    porte === 'Grande' ? 'bg-accent text-accent-foreground' :
    porte === 'Médio' ? 'bg-secondary text-secondary-foreground' :
    'bg-muted text-muted-foreground';
  return (
    <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded ${color}`}>
      {porte}
    </span>
  );
}

const LIMITE_DIA = 10;

export default function Prospectar() {
  const { currentUser } = useApp();
  const [fase, setFase] = useState<'inicial' | 'carregando' | 'resultado'>('inicial');
  const [faseTexto, setFaseTexto] = useState('');
  const [faseIndex, setFaseIndex] = useState(0);
  const [empresas, setEmpresas] = useState<EmpresaProspectada[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [limiteAtingido, setLimiteAtingido] = useState(false);
  const [usosHoje, setUsosHoje] = useState(0);
  const [restantes, setRestantes] = useState(LIMITE_DIA);

  const iniciarProspeccao = async () => {
    // Bloquear antes de chamar o servidor se limite já foi atingido localmente
    if (limiteAtingido) return;

    setFase('carregando');
    setErro(null);
    setEmpresas([]);
    setFaseIndex(0);

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl) {
      setErro('Configuração do servidor não encontrada.');
      setFase('inicial');
      return;
    }

    const edgeFunctionUrl = `${supabaseUrl}/functions/v1/prospeccao-ia`;
    const usuarioId = currentUser?.id || 'anonimo';

    let idx = 0;
    setFaseTexto(FRASES_PENSAMENTO[0]);
    const intervalo = setInterval(() => {
      idx++;
      if (idx < FRASES_PENSAMENTO.length) {
        setFaseIndex(idx);
        setFaseTexto(FRASES_PENSAMENTO[idx]);
      } else {
        clearInterval(intervalo);
      }
    }, 2000);

    try {
      const resposta = await fetch(edgeFunctionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseAnonKey || '',
        },
        body: JSON.stringify({ usuario_id: usuarioId }),
      });

      clearInterval(intervalo);

      const dados = await resposta.json();

      // Limite diário atingido (HTTP 429)
      if (resposta.status === 429 || dados.limite_atingido) {
        setUsosHoje(dados.usos_hoje ?? LIMITE_DIA);
        setRestantes(0);
        setLimiteAtingido(true);
        setFase('inicial');
        return;
      }

      if (!resposta.ok) {
        throw new Error(dados.error || `Erro na API: ${resposta.status}`);
      }

      const listaEmpresas: EmpresaProspectada[] = dados.empresas || [];
      if (listaEmpresas.length === 0) throw new Error('Nenhuma empresa retornada pela IA.');

      listaEmpresas.sort((a, b) => (b.score || 0) - (a.score || 0));

      // Atualizar contadores
      const novosUsos = dados.usos_hoje ?? usosHoje + 1;
      const novosRestantes = dados.restantes ?? Math.max(0, LIMITE_DIA - novosUsos);
      setUsosHoje(novosUsos);
      setRestantes(novosRestantes);
      if (novosRestantes === 0) setLimiteAtingido(true);

      setEmpresas(listaEmpresas);
      setFase('resultado');
    } catch (err: unknown) {
      clearInterval(intervalo);
      const mensagem = err instanceof Error ? err.message : 'Erro desconhecido';
      setErro(mensagem);
      setFase('inicial');
    }
  };

  const reiniciar = () => {
    setFase('inicial');
    setEmpresas([]);
    setErro(null);
  };

  const usarExemplo = () => {
    setEmpresas(EMPRESAS_EXEMPLO);
    setFase('resultado');
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center shrink-0">
              <Factory className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Prospecção Inteligente</h1>
              <p className="text-sm text-muted-foreground">Indústrias de plástico flexível qualificadas para compra de PEBD, PEBDL e PEAD</p>
            </div>
          </div>

          {/* Contador de uso diário */}
          <div className="flex flex-col items-end gap-1 min-w-[160px]">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="w-3.5 h-3.5" />
              <span>Uso diário: <span className={`font-semibold ${limiteAtingido ? 'text-destructive' : 'text-foreground'}`}>{usosHoje}/{LIMITE_DIA}</span></span>
            </div>
            <Progress
              value={(usosHoje / LIMITE_DIA) * 100}
              className="h-1.5 w-40"
            />
            <span className="text-xs text-muted-foreground">
              {limiteAtingido ? 'Limite atingido hoje' : `${restantes} restante${restantes !== 1 ? 's' : ''} hoje`}
            </span>
          </div>
        </div>
      </div>

      {/* Painel de critérios — sempre visível */}
      <div className="mb-6 p-4 rounded-lg border border-border bg-card">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Critérios de qualificação ativos</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-foreground mb-1.5 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-chart-3" /> Segmentos priorizados
            </p>
            <div className="flex flex-wrap gap-1">
              {['Filmes plásticos', 'Bobinas', 'Embalagens flexíveis', 'Sacos plásticos', 'Sacolas', 'Coextrusão'].map(s => (
                <span key={s} className="text-xs px-2 py-0.5 rounded bg-chart-3/10 text-chart-3 border border-chart-3/20">{s}</span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-foreground mb-1.5 flex items-center gap-1">
              <FlaskConical className="w-3.5 h-3.5 text-primary" /> Resinas-alvo
            </p>
            <div className="flex flex-wrap gap-1">
              {['PEBD', 'PEBDL', 'PEAD'].map(r => (
                <span key={r} className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-mono font-semibold">{r}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Estado: Inicial */}
      {fase === 'inicial' && (
        <div className="flex flex-col items-center justify-center py-14 gap-6">

          {/* Limite atingido */}
          {limiteAtingido ? (
            <>
              <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center">
                <ShieldAlert className="w-10 h-10 text-destructive" />
              </div>
              <div className="text-center max-w-md">
                <h2 className="text-xl font-semibold text-foreground mb-2">Limite diário atingido</h2>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Você utilizou todas as <strong>{LIMITE_DIA} prospecções</strong> disponíveis hoje.<br />
                  O limite reinicia automaticamente à meia-noite.
                </p>
              </div>
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive font-medium">
                <Clock className="w-4 h-4 shrink-0" />
                Disponível novamente amanhã
              </div>
              <Button size="lg" variant="outline" onClick={usarExemplo} className="gap-2 px-8">
                Ver Exemplo
              </Button>
            </>
          ) : (
            <>
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-10 h-10 text-primary" />
              </div>
              <div className="text-center max-w-md">
                <h2 className="text-xl font-semibold text-foreground mb-2">Pronto para prospectar</h2>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  A IA vai mapear o mercado e entregar <strong>4 indústrias qualificadas</strong> — apenas fábricas de plástico flexível com potencial real de compra.
                </p>
              </div>

              {erro && (
                <div className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20 max-w-md w-full">
                  <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-destructive">Erro na prospecção</p>
                    <p className="text-xs text-destructive/80 mt-1">{erro}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <Button size="lg" onClick={iniciarProspeccao} className="gap-2 px-8">
                  <Sparkles className="w-4 h-4" />
                  Iniciar Prospecção
                </Button>
                <Button size="lg" variant="outline" onClick={usarExemplo} className="gap-2 px-8">
                  Ver Exemplo
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Estado: Carregando */}
      {fase === 'carregando' && (
        <div className="flex flex-col items-center justify-center py-14 gap-8">
          <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
          </div>
          <div className="text-center max-w-sm">
            <h2 className="text-lg font-semibold text-foreground mb-3">IA analisando o mercado...</h2>
            <p className="text-sm text-muted-foreground animate-pulse">{faseTexto}</p>
          </div>
          <div className="flex gap-2">
            {FRASES_PENSAMENTO.map((_, i) => (
              <div
                key={i}
                className={`w-2 h-2 rounded-full transition-all duration-500 ${i <= faseIndex ? 'bg-primary' : 'bg-border'}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Estado: Resultado */}
      {fase === 'resultado' && (
        <div>
          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-chart-3" />
              <h2 className="text-base font-semibold text-foreground">
                {empresas.length} empresas qualificadas encontradas
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {restantes > 0 && (
                <span className="text-xs text-muted-foreground">
                  {restantes} prospecção{restantes !== 1 ? 'ões' : ''} restante{restantes !== 1 ? 's' : ''} hoje
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={reiniciar}
                disabled={limiteAtingido}
                className="gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Nova Prospecção
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {empresas.map((empresa, index) => (
              <Card key={index} className="border border-border">
                <CardHeader className="pb-0 pt-4 px-5">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-foreground leading-snug">{empresa.nome}</h3>
                        <p className="text-xs text-muted-foreground">{empresa.segmento}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <PorteBadge porte={empresa.porte} />
                      <ScoreBadge score={empresa.score} />
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 px-5 pb-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 mb-4">
                    {/* CNPJ */}
                    <div className="flex items-center gap-2">
                      <Hash className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span className="text-xs text-muted-foreground">CNPJ:</span>
                      <span className="text-xs font-mono font-semibold text-foreground">{empresa.cnpj}</span>
                    </div>

                    {/* Consumo potencial */}
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span className="text-xs text-muted-foreground">Consumo estimado:</span>
                      <span className="text-xs font-semibold text-foreground">{empresa.potencialConsumo}</span>
                    </div>

                    {/* Localização */}
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-foreground">{empresa.endereco}</p>
                        <p className="text-xs text-muted-foreground">{empresa.cidade} — {empresa.estado}</p>
                      </div>
                    </div>

                    {/* Telefone */}
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span className="text-xs text-foreground">{empresa.telefone || '—'}</span>
                    </div>

                    {/* Site */}
                    <div className="flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span className="text-xs text-primary">{empresa.site}</span>
                    </div>
                  </div>

                  <Separator className="my-3" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Produtos */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1">
                        <Package className="w-3 h-3" /> Produtos fabricados
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {empresa.produtos.map((p, i) => (
                          <Badge key={i} variant="secondary" className="text-xs font-normal">{p}</Badge>
                        ))}
                      </div>
                    </div>

                    {/* Resinas */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1">
                        <FlaskConical className="w-3 h-3" /> Resinas consumidas
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {(empresa.resinasPotenciais || []).map((r, i) => (
                          <span key={i} className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-mono font-semibold">{r}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Observação */}
                  {empresa.observacao && (
                    <div className="mt-3 p-3 rounded-md bg-muted/50 border border-border">
                      <p className="text-xs text-muted-foreground leading-relaxed">{empresa.observacao}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-5 p-3 rounded-lg bg-muted/40 border border-border">
            <p className="text-xs text-muted-foreground text-center">
              Prospecção gerada por IA com foco em indústrias de plástico flexível. Valide os dados antes de iniciar contato comercial.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
