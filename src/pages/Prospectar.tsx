import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Search, Building2, MapPin, Globe, Package, Hash,
  Loader2, Sparkles, RefreshCw, ChevronRight, AlertCircle
} from 'lucide-react';

interface EmpresaProspectada {
  nome: string;
  cnpj: string;
  endereco: string;
  cidade: string;
  estado: string;
  site: string;
  produtos: string[];
  segmento: string;
  observacao: string;
}

const FRASES_PENSAMENTO = [
  'Analisando o mercado de resinas plásticas...',
  'Identificando empresas compradoras...',
  'Verificando perfil de consumo de materiais...',
  'Avaliando potencial de compra...',
  'Checando CNPJ e informações cadastrais...',
  'Selecionando as melhores oportunidades...',
  'Finalizando análise das empresas...',
];

const EMPRESAS_EXEMPLO: EmpresaProspectada[] = [
  {
    nome: 'Plastipak Indústria e Comércio Ltda',
    cnpj: '12.345.678/0001-90',
    endereco: 'Av. das Indústrias, 1.250 - Distrito Industrial',
    cidade: 'Campinas',
    estado: 'SP',
    site: 'www.plastipak.com.br',
    produtos: ['Embalagens plásticas', 'Frascos PET', 'Tampas e vedações'],
    segmento: 'Embalagens',
    observacao: 'Empresa com alto volume de consumo de resina LINEAR e CONVENCIONAL. Realiza compras mensais regulares.',
  },
  {
    nome: 'Tecnopeças Injeção Plástica S.A.',
    cnpj: '98.765.432/0001-10',
    endereco: 'Rua da Tecnologia, 450 - Polo Industrial Norte',
    cidade: 'São Bernardo do Campo',
    estado: 'SP',
    site: 'www.tecnopecas.ind.br',
    produtos: ['Peças automotivas', 'Componentes técnicos', 'Autopeças plásticas'],
    segmento: 'Automotivo',
    observacao: 'Fornecedora de grandes montadoras. Consome resina METALOCENO e ALTA performace para peças de engenharia.',
  },
  {
    nome: 'AgroPlast Equipamentos Rurais',
    cnpj: '34.567.890/0001-55',
    endereco: 'Rod. BR-163, Km 45 - Zona Industrial',
    cidade: 'Sorriso',
    estado: 'MT',
    site: 'www.agroplast.com.br',
    produtos: ['Caixas para colheita', 'Reservatórios de defensivos', 'Conexões de irrigação'],
    segmento: 'Agronegócio',
    observacao: 'Atende o agronegócio do Centro-Oeste. Grande consumidor de resina INDUSTRIAL e CRISTAL para produtos rurais.',
  },
  {
    nome: 'FlexiPak Soluções em Filmes Plásticos',
    cnpj: '56.789.012/0001-33',
    endereco: 'Av. Comercial, 780 - Parque Industrial',
    cidade: 'Londrina',
    estado: 'PR',
    site: 'www.flexipak.com.br',
    produtos: ['Filmes stretch', 'Sacarias de polietileno', 'Embalagens flexíveis'],
    segmento: 'Embalagens Flexíveis',
    observacao: 'Especialista em filmes plásticos. Demanda constante por resina LEITOSO e COLORIDO para linha de embalagens coloridas.',
  },
];

export default function Prospectar() {
  const [fase, setFase] = useState<'inicial' | 'carregando' | 'resultado'>('inicial');
  const [faseTexto, setFaseTexto] = useState('');
  const [faseIndex, setFaseIndex] = useState(0);
  const [empresas, setEmpresas] = useState<EmpresaProspectada[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  const iniciarProspeccao = async () => {
    setFase('carregando');
    setErro(null);
    setEmpresas([]);
    setFaseIndex(0);

    const apiKey = import.meta.env.VITE_OPENAI_API_KEY;

    if (!apiKey) {
      setErro('Configure a chave VITE_OPENAI_API_KEY para usar a prospecção por IA.');
      setFase('inicial');
      return;
    }

    // Animação das frases de pensamento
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
    }, 1800);

    try {
      const prompt = `Você é um especialista em prospecção de clientes para distribuidoras de resinas plásticas no Brasil.

Gere uma lista de EXATAMENTE 4 empresas brasileiras REAIS que compram resinas plásticas (polietileno, polipropileno, etc.).
Essas empresas devem ser fabricantes ou transformadores plásticos.

Para cada empresa, forneça as informações no seguinte formato JSON:
{
  "empresas": [
    {
      "nome": "Nome da empresa",
      "cnpj": "XX.XXX.XXX/XXXX-XX",
      "endereco": "Endereço completo com rua e número",
      "cidade": "Cidade",
      "estado": "UF",
      "site": "www.site.com.br",
      "produtos": ["produto 1", "produto 2", "produto 3"],
      "segmento": "Segmento de atuação",
      "observacao": "Breve observação sobre o perfil de compra de resinas"
    }
  ]
}

Varie as regiões do Brasil (Sudeste, Sul, Centro-Oeste, Nordeste).
Inclua empresas de diferentes segmentos: embalagens, automotivo, construção civil, agronegócio, utilidades domésticas.
Forneça apenas o JSON, sem texto adicional.`;

      const resposta = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.8,
          max_tokens: 2000,
        }),
      });

      clearInterval(intervalo);

      if (!resposta.ok) {
        const erroData = await resposta.json().catch(() => ({}));
        throw new Error(erroData.error?.message || `Erro na API: ${resposta.status}`);
      }

      const dados = await resposta.json();
      const conteudo = dados.choices?.[0]?.message?.content || '';

      // Extrair JSON da resposta
      const jsonMatch = conteudo.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('Formato de resposta inválido da IA.');

      const resultado = JSON.parse(jsonMatch[0]);
      const listaEmpresas: EmpresaProspectada[] = resultado.empresas || [];

      if (listaEmpresas.length === 0) throw new Error('Nenhuma empresa retornada pela IA.');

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
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
            <Search className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Prospectar</h1>
            <p className="text-sm text-muted-foreground">Encontre novos clientes compradores de resina com IA</p>
          </div>
        </div>
      </div>

      {/* Estado: Inicial */}
      {fase === 'inicial' && (
        <div className="flex flex-col items-center justify-center py-16 gap-6">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-10 h-10 text-primary" />
          </div>
          <div className="text-center max-w-md">
            <h2 className="text-xl font-semibold text-foreground mb-2">Prospecção Inteligente</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              A IA vai analisar o mercado e encontrar para você <strong>4 empresas qualificadas</strong> que compram resina plástica, com CNPJ, localização, site e produtos.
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
            <Button
              size="lg"
              onClick={iniciarProspeccao}
              className="gap-2 px-8"
            >
              <Sparkles className="w-4 h-4" />
              Iniciar Prospecção
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={usarExemplo}
              className="gap-2 px-8"
            >
              Ver Exemplo
            </Button>
          </div>
        </div>
      )}

      {/* Estado: Carregando */}
      {fase === 'carregando' && (
        <div className="flex flex-col items-center justify-center py-16 gap-8">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center">
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
            </div>
          </div>

          <div className="text-center max-w-sm">
            <h2 className="text-lg font-semibold text-foreground mb-3">IA analisando o mercado...</h2>
            <p className="text-sm text-muted-foreground animate-pulse">{faseTexto}</p>
          </div>

          {/* Progresso visual */}
          <div className="flex gap-2">
            {FRASES_PENSAMENTO.map((_, i) => (
              <div
                key={i}
                className={`w-2 h-2 rounded-full transition-all duration-500 ${
                  i <= faseIndex ? 'bg-primary' : 'bg-border'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Estado: Resultado */}
      {fase === 'resultado' && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">
                {empresas.length} empresas encontradas
              </h2>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={reiniciar}
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Nova Prospecção
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {empresas.map((empresa, index) => (
              <Card key={index} className="border border-border hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4 text-primary" />
                      </div>
                      <CardTitle className="text-base leading-tight">{empresa.nome}</CardTitle>
                    </div>
                    <Badge variant="secondary" className="shrink-0 text-xs">
                      {empresa.segmento}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* CNPJ */}
                  <div className="flex items-center gap-2 text-sm">
                    <Hash className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">CNPJ:</span>
                    <span className="font-mono font-medium text-foreground">{empresa.cnpj}</span>
                  </div>

                  {/* Localização */}
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <p className="text-foreground">{empresa.endereco}</p>
                      <p className="text-muted-foreground">{empresa.cidade} - {empresa.estado}</p>
                    </div>
                  </div>

                  {/* Site */}
                  <div className="flex items-center gap-2 text-sm">
                    <Globe className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="text-primary hover:underline cursor-pointer">{empresa.site}</span>
                  </div>

                  {/* Produtos */}
                  <div className="flex items-start gap-2 text-sm">
                    <Package className="w-4 h-4 text-muted-foreground shrink-0 mt-1" />
                    <div className="flex flex-wrap gap-1">
                      {empresa.produtos.map((produto, i) => (
                        <Badge key={i} variant="outline" className="text-xs">
                          {produto}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Observação */}
                  {empresa.observacao && (
                    <div className="flex items-start gap-2 text-sm pt-1 border-t border-border">
                      <ChevronRight className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <p className="text-muted-foreground text-xs leading-relaxed">{empresa.observacao}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-6 p-4 rounded-lg bg-muted/50 border border-border">
            <p className="text-xs text-muted-foreground text-center">
              Empresas geradas por inteligência artificial com base no perfil do mercado de resinas plásticas. Verifique os dados antes de entrar em contato.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
