# Implementation Plan

# Plano: Sistema de Férias

## Contexto
Adicionar um sistema de agendamento de férias para vendedores. Cada usuário tem:
- **20 dias fixos**: 21/dez a 10/jan (automático, não editável)
- **25 dias livres**: o usuário escolhe quando tirar, podendo dividir em até 3 períodos
  - 1 período → aviso de que perderá o fixo (só informativo)
  - 2 períodos → permitido normalmente
  - 3 períodos → permitido normalmente
  - 4+ períodos → bloqueado
- Vendedor vê só as próprias; gestor vê todos

---

## Arquitetura

### 1. Banco de dados — nova migração
Arquivo: `supabase/migrations/019_ferias.sql`
Script: `scripts/run-migration-019.js`

```sql
CREATE TABLE IF NOT EXISTS ferias (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('fixas', 'livre')),
  data_inicio DATE NOT NULL,
  data_fim DATE NOT NULL,
  periodo_num INTEGER NOT NULL DEFAULT 1,  -- 1, 2 ou 3 (para as livres)
  criado_em TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE ferias DISABLE ROW LEVEL SECURITY;
```

### 2. Tipos — `src/types/index.ts`
Adicionar ao final:
```typescript
export interface Ferias {
  id: string;
  userId: string;
  tipo: 'fixas' | 'livre';
  dataInicio: string;
  dataFim: string;
  periodoNum: number;
  criadoEm: string;
}
```
Adicionar `ferias: Ferias[]` ao `AppData`.

### 3. AppContext — `src/contexts/AppContext.tsx`
- Adicionar `ferias` ao `emptyAppData()`
- Carregar `ferias` no `loadAll()` junto com as outras tabelas
- Adicionar helper `dbFeriasToApp(row)`
- Adicionar métodos: `saveFerias(userId, periodos: {inicio:string, fim:string}[])` — faz delete dos períodos livres do user e re-insere
- Expor `ferias` no context

### 4. Botão na sidebar — `src/components/Layout.tsx`
Adicionar ao `navItems`:
```typescript
{ path: '/ferias', label: 'Férias', icon: Umbrella, roles: ['vendedor', 'gestor'] }
```
Importar `Umbrella` de `lucide-react`.

### 5. Nova página — `src/pages/Ferias.tsx`
Componente principal com 2 abas (para gestor) ou visão única (vendedor):

**Aba vendedor:**
- Calendário multi-mês (usando `<Calendar>` do shadcn, modo range com `DateRange`)
- Férias fixas (21/dez–10/jan) sempre exibidas em azul, read-only
- 3 slots de período livre (Período 1, 2, 3) cada um com botão de range picker
- Contador de dias usados / 25 restantes
- Alerta amarelo se só 1 período for definido: "Atenção: com apenas 1 período de férias você receberá somente comissão, sem o salário fixo."
- Botão "Salvar Férias"

**Aba gestor (só visível para gestor):**
- Lista de todos os vendedores com seus períodos agendados
- Calendário de visão geral marcando os períodos de todos

### 6. Rota — `src/App.tsx`
```typescript
const Ferias = lazy(() => import('@/pages/Ferias'))
// dentro de ProtectedRoute:
<Route path="ferias" element={<Ferias />} />
```

---

## Regras de negócio implementadas no frontend

| Regra | Implementação |
|-------|---------------|
| Máximo 25 dias livres | Contador em tempo real, bloqueia salvar se exceder |
| Máximo 3 períodos | Só exibe 3 slots; botão "adicionar período" some no 3º |
| Mínimo dias por período | Nenhum — qualquer range válido |
| 1 único período → aviso de fixo | Alert amarelo condicional |
| Férias fixas (21/dez–10/jan) | Exibidas read-only em todos os calendários |
| Períodos não podem se sobrepor | Validação antes de salvar |

---

## Arquivos modificados
1. `supabase/migrations/019_ferias.sql` — novo
2. `scripts/run-migration-019.js` — novo
3. `src/types/index.ts` — adicionar Ferias + AppData.ferias
4. `src/contexts/AppContext.tsx` — loadAll + métodos ferias
5. `src/components/Layout.tsx` — novo item nav
6. `src/App.tsx` — lazy import + rota
7. `src/pages/Ferias.tsx` — novo (componente principal)

---

## Verificação
1. TypeScript: `npx tsc --noEmit` sem erros
2. Preview: botão "Férias" aparece na sidebar
3. Vendedor: seleciona períodos, salva, recarrega e persiste
4. Gestor: vê todos os vendedores
5. Aviso de fixo aparece ao usar só 1 período
6. Férias fixas aparecem em azul no calendário
