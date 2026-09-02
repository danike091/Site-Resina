import {
  z
} from "./chunk-URQMK5RL.js";
import {
  Badge
} from "./chunk-5CYV2TKQ.js";
import {
  Textarea
} from "./chunk-NJZ6DE5B.js";
import {
  require_dist
} from "./chunk-UPDDN5RL.js";
import {
  RelatorioPessoalView
} from "./chunk-IOWOMW4U.js";
import {
  Progress
} from "./chunk-GQX5SUQF.js";
import {
  Card,
  CardContent
} from "./chunk-PHFODL7F.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-PK23LZUI.js";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "./chunk-5JLCSIKG.js";
import {
  Label
} from "./chunk-MEENMYEL.js";
import {
  Input
} from "./chunk-GD7MM4TJ.js";
import {
  Button,
  dist_exports4 as dist_exports,
  dist_exports5 as dist_exports2
} from "./chunk-QJGH2NWF.js";
import {
  supabase,
  useApp
} from "./chunk-NK4XTXE4.js";
import {
  cn,
  require_jsx_runtime,
  require_lucide_react,
  require_react,
  toast
} from "./chunk-DRE5VB34.js";
import "./chunk-N4P3GZ6L.js";
import {
  __toESM
} from "./chunk-IWXS4Z3P.js";

// src/components/Layout.tsx
var import_react4 = __toESM(require_react(), 1);
var import_react_router_dom = __toESM(require_dist(), 1);
var import_lucide_react5 = __toESM(require_lucide_react(), 1);

// src/components/GastosModal.tsx
var import_react = __toESM(require_react(), 1);
var import_lucide_react = __toESM(require_lucide_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
var TIPOS_GASTO = [
  "Gasolina",
  "Almo\xE7o / Refei\xE7\xE3o",
  "Hospedagem",
  "Ped\xE1gio",
  "Estacionamento",
  "Material de escrit\xF3rio",
  "Transporte / Uber / Taxi",
  "Outros"
];
function GastosModal({ open, onClose, userId, userName }) {
  const hoje = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
  const [data, setData] = (0, import_react.useState)(hoje);
  const [tipoGasto, setTipoGasto] = (0, import_react.useState)("");
  const [valor, setValor] = (0, import_react.useState)("");
  const [observacao, setObservacao] = (0, import_react.useState)("");
  const [arquivo, setArquivo] = (0, import_react.useState)(null);
  const [salvando, setSalvando] = (0, import_react.useState)(false);
  const handleArquivo = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error("Arquivo muito grande. M\xE1ximo 10MB.");
        return;
      }
      setArquivo(file);
    }
  };
  const resetForm = () => {
    setData(hoje);
    setTipoGasto("");
    setValor("");
    setObservacao("");
    setArquivo(null);
  };
  const handleSalvar = async () => {
    if (!data || !tipoGasto || !valor) {
      toast.error("Preencha data, tipo de gasto e valor.");
      return;
    }
    const valorNum = parseFloat(valor.replace(",", "."));
    if (isNaN(valorNum) || valorNum <= 0) {
      toast.error("Informe um valor v\xE1lido.");
      return;
    }
    setSalvando(true);
    try {
      let comprovanteUrl = null;
      let comprovanteNome = null;
      if (arquivo) {
        const ext = arquivo.name.split(".").pop();
        const nomeArquivo = `${userId}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("comprovantes-gastos").upload(nomeArquivo, arquivo, { upsert: false });
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from("comprovantes-gastos").getPublicUrl(nomeArquivo);
        comprovanteUrl = urlData.publicUrl;
        comprovanteNome = arquivo.name;
      }
      const { error } = await supabase.from("gastos_vendedor").insert({
        user_id: userId,
        user_name: userName,
        data,
        tipo_gasto: tipoGasto,
        valor: valorNum,
        observacao: observacao || null,
        comprovante_url: comprovanteUrl,
        comprovante_nome: comprovanteNome
      });
      if (error) throw error;
      toast.success("Gasto registrado com sucesso!");
      resetForm();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao salvar gasto.";
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open, onOpenChange: (v) => {
    if (!v) onClose();
  }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-md", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Registrar Gasto" }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-4 pt-1", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { htmlFor: "data-gasto", children: "Data do gasto" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Input,
          {
            id: "data-gasto",
            type: "date",
            value: data,
            onChange: (e) => setData(e.target.value)
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Tipo de gasto" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: tipoGasto, onValueChange: setTipoGasto, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Selecione o tipo..." }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: TIPOS_GASTO.map((tipo) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: tipo, children: tipo }, tipo)) })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { htmlFor: "valor-gasto", children: "Valor gasto (R$)" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Input,
          {
            id: "valor-gasto",
            type: "number",
            min: "0",
            step: "0.01",
            placeholder: "0,00",
            value: valor,
            onChange: (e) => setValor(e.target.value)
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { htmlFor: "obs-gasto", children: "Observa\xE7\xE3o / Motivo" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Textarea,
          {
            id: "obs-gasto",
            placeholder: "Descreva o motivo ou detalhes do gasto...",
            rows: 3,
            value: observacao,
            onChange: (e) => setObservacao(e.target.value)
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { children: "Anexar comprovante" }),
        arquivo ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 p-2.5 border rounded-lg bg-muted/50", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Paperclip, { className: "w-4 h-4 text-muted-foreground shrink-0" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-sm truncate flex-1", children: arquivo.name }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              onClick: () => setArquivo(null),
              className: "text-muted-foreground hover:text-foreground",
              children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-4 h-4" })
            }
          )
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "flex items-center gap-2 p-2.5 border border-dashed rounded-lg cursor-pointer hover:bg-muted/30 transition-colors", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Paperclip, { className: "w-4 h-4 text-muted-foreground" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-sm text-muted-foreground", children: "Clique para anexar (foto, PDF...)" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              type: "file",
              className: "hidden",
              accept: "image/*,.pdf",
              onChange: handleArquivo
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Aceita imagens e PDF. M\xE1ximo 10MB." })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex gap-2 pt-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", className: "flex-1", onClick: () => {
          resetForm();
          onClose();
        }, disabled: salvando, children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { className: "flex-1", onClick: handleSalvar, disabled: salvando, children: salvando ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Loader2, { className: "w-4 h-4 mr-2 animate-spin" }),
          "Salvando..."
        ] }) : "Salvar gasto" })
      ] })
    ] })
  ] }) });
}

// src/components/MetasView.tsx
var import_react2 = __toESM(require_react(), 1);

// src/components/ui/avatar.tsx
var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
function Avatar({
  className,
  size = "default",
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    dist_exports.Root,
    {
      "data-slot": "avatar",
      "data-size": size,
      className: cn(
        "size-8 rounded-full after:rounded-full data-[size=lg]:size-10 data-[size=sm]:size-6 after:border-border group/avatar relative flex shrink-0 select-none after:absolute after:inset-0 after:border after:mix-blend-darken dark:after:mix-blend-lighten",
        className
      ),
      ...props
    }
  );
}
function AvatarFallback({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    dist_exports.Fallback,
    {
      "data-slot": "avatar-fallback",
      className: cn(
        "bg-muted text-muted-foreground rounded-full flex size-full items-center justify-center text-sm group-data-[size=sm]/avatar:text-xs",
        className
      ),
      ...props
    }
  );
}

// src/components/MetasView.tsx
var import_lucide_react2 = __toESM(require_lucide_react(), 1);
var import_jsx_runtime3 = __toESM(require_jsx_runtime(), 1);
var now = /* @__PURE__ */ new Date();
var MONTH = now.getMonth() + 1;
var YEAR = now.getFullYear();
var monthNames = [
  "Janeiro",
  "Fevereiro",
  "Mar\xE7o",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro"
];
function formatCurrency(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}
function formatKg(v) {
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)}t`;
  return `${v.toLocaleString("pt-BR")} kg`;
}
function pct(atual, meta) {
  if (!meta) return 0;
  return Math.round(atual / meta * 100);
}
function isDoMes(dataStr, mes, ano) {
  if (!dataStr) return false;
  const p = dataStr.split("T")[0].split("-");
  return parseInt(p[1]) === mes && parseInt(p[0]) === ano;
}
function MetasView({ open, onClose }) {
  const { data, getTotalVendidoReais, getTotalVendidoKg } = useApp();
  (0, import_react2.useEffect)(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  const metaEsc = data.metaEscritorio.find((m) => m.month === MONTH && m.year === YEAR);
  const totalReais = data.vendas.filter((v) => isDoMes(v.dataEmissao, MONTH, YEAR)).reduce((s, v) => s + v.valorTotal, 0);
  const totalKg = data.vendas.filter((v) => isDoMes(v.dataEmissao, MONTH, YEAR)).reduce((s, v) => s + v.totalKg, 0);
  const clientesTotal = data.clientes.filter((c) => {
    const dataCriacao = c.criadoEm?.split("T")[0] || "";
    return isDoMes(c.criadoEm, MONTH, YEAR) && dataCriacao >= `${YEAR}-${String(MONTH).padStart(2, "0")}-01`;
  }).filter((c) => {
    const empresa = c.empresa?.toLowerCase().trim();
    const temPedidoAnterior = data.vendas.some((v) => {
      const dataVenda = v.dataEmissao?.split("T")[0] || "";
      const ehMesmaEmpresa = c.id && v.clienteId === c.id || empresa && v.clienteNome?.toLowerCase().trim() === empresa;
      const inicioMes = `${YEAR}-${String(MONTH).padStart(2, "0")}-01`;
      return ehMesmaEmpresa && dataVenda < inicioMes;
    });
    if (temPedidoAnterior) return false;
    const lead = data.leads.find((l) => l.empresa?.toLowerCase().trim() === empresa);
    if (lead && lead.clienteNovo === false) return false;
    return true;
  }).length;
  const visitasTotal = data.visitas.filter(
    (v) => v.realizada && v.data?.split("-")[1] && Number(v.data.split("-")[1]) === MONTH && Number(v.data.split("-")[0]) === YEAR
  ).length;
  const vendasMes = data.vendas.filter((v) => isDoMes(v.dataEmissao, MONTH, YEAR));
  const totalPedidos = vendasMes.length;
  const clientesAtendidosSet = /* @__PURE__ */ new Set();
  vendasMes.forEach((v) => {
    const key = v.clienteId || v.clienteNome?.toLowerCase().trim();
    if (key) clientesAtendidosSet.add(key);
  });
  const clientesAtendidos = clientesAtendidosSet.size;
  const topClientesMap = /* @__PURE__ */ new Map();
  vendasMes.forEach((v) => {
    const key = v.clienteId || v.clienteNome?.toLowerCase().trim() || v.clienteNome;
    const entry = topClientesMap.get(key);
    if (entry) {
      entry.total += v.valorTotal;
      entry.kg += v.totalKg;
      entry.pedidos += 1;
    } else {
      topClientesMap.set(key, {
        nome: v.clienteNome || "\u2014",
        total: v.valorTotal,
        kg: v.totalKg,
        pedidos: 1,
        vendedorId: v.vendedorId
      });
    }
  });
  const topClientes = Array.from(topClientesMap.values()).sort((a, b) => b.total - a.total).slice(0, 5);
  const escMetricas = [
    { key: "reais", label: "Faturamento", atual: totalReais, meta: metaEsc?.metaReais ?? 0, fmt: (v) => formatCurrency(v), color: "var(--chart-1)", icon: import_lucide_react2.TrendingUp },
    { key: "kg", label: "Volume (KG)", atual: totalKg, meta: metaEsc?.metaKg ?? 0, fmt: (v) => formatKg(v), color: "var(--chart-2)", icon: import_lucide_react2.Package },
    { key: "clientes", label: "Novos Clientes", atual: clientesTotal, meta: metaEsc?.metaClientes ?? 0, fmt: (v) => v.toLocaleString("pt-BR"), color: "var(--chart-3)", icon: import_lucide_react2.Users },
    { key: "visitas", label: "Visitas Feitas", atual: visitasTotal, meta: metaEsc?.metaVisitas ?? 0, fmt: (v) => v.toLocaleString("pt-BR"), color: "var(--chart-5)", icon: import_lucide_react2.Eye }
  ];
  const vendedores = data.users;
  const ranking = vendedores.map((v) => {
    const reais = getTotalVendidoReais(v.id, MONTH, YEAR);
    const kg = getTotalVendidoKg(v.id, MONTH, YEAR);
    const meta = data.metas.find((m) => m.userId === v.id && m.month === MONTH && m.year === YEAR);
    return { user: v, reais, kg, meta };
  }).sort((a, b) => b.reais - a.reais);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fixed inset-0 z-[100] bg-background overflow-y-auto animate-in fade-in duration-200", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "px-4 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center gap-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-center gap-2.5", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "w-8 h-8 rounded-lg bg-primary flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.Building2, { className: "w-4 h-4 text-primary-foreground" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "leading-none", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h1", { className: "text-[15px] font-bold text-foreground tracking-tight", children: "Vis\xE3o de Metas" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "text-[11px] text-muted-foreground mt-0.5", children: [
            monthNames[MONTH - 1],
            " de ",
            YEAR
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "flex-1" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          onClick: onClose,
          "aria-label": "Fechar",
          className: "w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors border border-border",
          children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.X, { className: "w-5 h-5" })
        }
      )
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "px-4 sm:px-6 lg:px-8 xl:px-10 py-6 pb-16 space-y-8", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("h2", { className: "text-base font-semibold text-foreground flex items-center gap-2 mb-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.Trophy, { className: "w-4 h-4 text-primary" }),
          " Meta do Escrit\xF3rio"
        ] }),
        metaEsc ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4", children: escMetricas.map((m) => {
            const p = pct(m.atual, m.meta);
            const falta = Math.max(0, m.meta - m.atual);
            const Icon = m.icon;
            return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { className: "overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(CardContent, { className: "p-5", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-start justify-between mb-3", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "p-2 rounded-lg", style: { backgroundColor: `color-mix(in oklch, ${m.color} 12%, transparent)` }, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { className: "w-4 h-4", style: { color: m.color } }) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  Badge,
                  {
                    variant: p >= 100 ? "default" : p >= 70 ? "secondary" : "outline",
                    className: `text-xs ${p > 100 ? "bg-green-600 text-white hover:bg-green-600" : ""}`,
                    children: [
                      p,
                      "%"
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-xs text-muted-foreground mb-1", children: m.label }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-2xl font-bold text-foreground tabular-nums", children: m.fmt(m.atual) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "text-xs text-muted-foreground mt-0.5", children: [
                "Meta: ",
                m.fmt(m.meta)
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Progress, { value: Math.min(100, p), className: "mt-3 h-1.5" }),
              falta > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "text-xs text-muted-foreground mt-1.5", children: [
                "Falta: ",
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "font-medium text-foreground", children: m.fmt(falta) })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "text-xs font-medium mt-1.5 flex items-center gap-1 text-green-600", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.Star, { className: "w-3 h-3" }),
                " ",
                p > 100 ? `Superada em ${p - 100}%` : "Meta atingida!"
              ] })
            ] }) }, m.key);
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-4", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { className: "overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(CardContent, { className: "p-5", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-start justify-between mb-3", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "p-2 rounded-lg bg-primary/10", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.Users, { className: "w-4 h-4 text-primary" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { variant: "outline", className: "text-xs", children: "m\xEAs" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-xs text-muted-foreground mb-1", children: "Clientes Atendidos" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-2xl font-bold text-foreground tabular-nums", children: clientesAtendidos.toLocaleString("pt-BR") }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-xs text-muted-foreground mt-0.5", children: "com pedido no m\xEAs" })
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { className: "overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(CardContent, { className: "p-5", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-start justify-between mb-3", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "p-2 rounded-lg bg-chart-2/10", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.ShoppingCart, { className: "w-4 h-4 text-chart-2" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { variant: "outline", className: "text-xs", children: "m\xEAs" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-xs text-muted-foreground mb-1", children: "Total de Pedidos" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-2xl font-bold text-foreground tabular-nums", children: totalPedidos.toLocaleString("pt-BR") }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-xs text-muted-foreground mt-0.5", children: "emitidos no m\xEAs" })
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { className: "overflow-hidden xl:col-span-2", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(CardContent, { className: "p-5", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-center gap-2 mb-4", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "p-2 rounded-lg bg-yellow-400/15", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.Crown, { className: "w-4 h-4 text-yellow-600" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-sm font-semibold text-foreground", children: "Top 5 Clientes do M\xEAs" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-[11px] text-muted-foreground", children: "por valor comprado" })
                ] })
              ] }),
              topClientes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "space-y-2.5", children: topClientes.map((c, idx) => {
                const vendedor = data.users.find((u) => u.id === c.vendedorId);
                return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-center gap-3", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: `w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${idx === 0 ? "bg-yellow-400/20 text-yellow-600" : idx === 1 ? "bg-muted-foreground/20 text-muted-foreground" : idx === 2 ? "bg-orange-400/20 text-orange-600" : "bg-muted text-muted-foreground"}`, children: idx + 1 }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex-1 min-w-0", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-sm font-medium text-foreground truncate", children: c.nome }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "text-[11px] text-muted-foreground truncate", children: [
                      c.pedidos,
                      " ",
                      c.pedidos === 1 ? "pedido" : "pedidos",
                      " \xB7 ",
                      formatKg(c.kg),
                      vendedor ? ` \xB7 ${vendedor.name}` : ""
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-sm font-semibold text-foreground tabular-nums shrink-0", children: formatCurrency(c.total) })
                ] }, idx);
              }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-sm text-muted-foreground py-4 text-center", children: "Nenhum pedido no m\xEAs ainda." })
            ] }) })
          ] })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(CardContent, { className: "p-8 text-center", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.Trophy, { className: "w-10 h-10 text-muted-foreground mx-auto mb-3" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-muted-foreground", children: "Nenhuma meta de escrit\xF3rio definida para este m\xEAs." })
        ] }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("h2", { className: "text-base font-semibold text-foreground flex items-center gap-2 mb-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.Users, { className: "w-4 h-4 text-primary" }),
          " Meta de cada Vendedor"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4", children: [
          ranking.map((item, idx) => {
            const pReais = item.meta ? pct(item.reais, item.meta.metaReais) : 0;
            const pKg = item.meta ? pct(item.kg, item.meta.metaKg) : 0;
            return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { className: "overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(CardContent, { className: "p-5", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-center gap-3 mb-4", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: `w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${idx === 0 ? "bg-yellow-400/20 text-yellow-600" : idx === 1 ? "bg-muted text-muted-foreground" : "bg-muted text-muted-foreground"}`, children: idx + 1 }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Avatar, { className: "w-8 h-8", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AvatarFallback, { className: "bg-primary text-primary-foreground text-xs", children: item.user.name.charAt(0) }) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex-1 min-w-0", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "font-semibold text-sm text-foreground truncate", children: item.user.name }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "text-[11px] text-muted-foreground", children: item.user.role === "gestor" ? "Gestor" : "Vendedor" })
                ] }),
                !item.meta && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { variant: "outline", className: "text-[10px]", children: "Sem meta" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "space-y-1.5 mb-3", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.TrendingUp, { className: "w-3.5 h-3.5 text-primary" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "text-xs text-muted-foreground font-medium", children: "Faturamento (R$)" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-baseline gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "text-lg font-bold text-foreground tabular-nums", children: formatCurrency(item.reais) }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "text-xs text-muted-foreground", children: [
                    "/ ",
                    item.meta ? formatCurrency(item.meta.metaReais) : "\u2014"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Progress, { value: Math.min(100, pReais), className: "flex-1 h-1.5" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: `text-xs shrink-0 ${pReais > 100 ? "text-green-600 font-semibold" : "text-muted-foreground"}`, children: [
                    pReais,
                    "%"
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "space-y-1.5", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_lucide_react2.Package, { className: "w-3.5 h-3.5 text-chart-2" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "text-xs text-muted-foreground font-medium", children: "Volume (KG)" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-baseline gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "text-lg font-bold text-foreground tabular-nums", children: formatKg(item.kg) }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "text-xs text-muted-foreground", children: [
                    "/ ",
                    item.meta ? formatKg(item.meta.metaKg) : "\u2014"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Progress, { value: Math.min(100, pKg), className: "flex-1 h-1.5" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: `text-xs shrink-0 ${pKg > 100 ? "text-green-600 font-semibold" : "text-muted-foreground"}`, children: [
                    pKg,
                    "%"
                  ] })
                ] })
              ] })
            ] }) }, item.user.id);
          }),
          ranking.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { className: "md:col-span-2 lg:col-span-3 xl:col-span-4", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CardContent, { className: "p-8 text-center text-muted-foreground text-sm", children: "Nenhum vendedor cadastrado." }) })
        ] })
      ] })
    ] })
  ] });
}

// src/components/RelatorioPessoalButton.tsx
var import_react3 = __toESM(require_react(), 1);
var import_lucide_react3 = __toESM(require_lucide_react(), 1);
var import_jsx_runtime4 = __toESM(require_jsx_runtime(), 1);
var MESES = [
  "Janeiro",
  "Fevereiro",
  "Mar\xE7o",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro"
];
function RelatorioPessoalButton({ externalOpen, onExternalOpenChange, hideButton }) {
  const { currentUser } = useApp();
  const [disponiveis, setDisponiveis] = (0, import_react3.useState)([]);
  const [internalOpen, setInternalOpen] = (0, import_react3.useState)(false);
  const [selChave, setSelChave] = (0, import_react3.useState)("");
  const [loading, setLoading] = (0, import_react3.useState)(true);
  const open = externalOpen !== void 0 ? externalOpen : internalOpen;
  const setOpen = (v) => {
    if (onExternalOpenChange) onExternalOpenChange(v);
    setInternalOpen(v);
  };
  (0, import_react3.useEffect)(() => {
    if (!currentUser) return;
    (async () => {
      setLoading(true);
      try {
        const { data: rows, error } = await supabase.from("relatorios_pessoais").select("id, mes_chave, mes, ano, payload, enviado_em").eq("user_id", currentUser.id).order("mes_chave", { ascending: false });
        if (error) throw error;
        const lista = (rows || []).map((r) => ({
          id: r.id,
          mes_chave: r.mes_chave,
          mes: Number(r.mes),
          ano: Number(r.ano),
          payload: r.payload,
          enviado_em: r.enviado_em
        }));
        setDisponiveis(lista);
        if (lista.length > 0 && !selChave) setSelChave(lista[0].mes_chave);
      } catch {
        toast.error("Erro ao carregar seu relat\xF3rio pessoal");
      } finally {
        setLoading(false);
      }
    })();
  }, [currentUser]);
  const mostrarBotao = !hideButton && !loading && disponiveis.length > 0;
  const selecionado = disponiveis.find((d) => d.mes_chave === selChave) || disponiveis[0];
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    mostrarBotao && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "button",
      {
        onClick: () => setOpen(true),
        title: "Ver relat\xF3rio pessoal",
        className: "flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all bg-primary/10 text-primary hover:bg-primary/20 ring-1 ring-primary/30",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "relative flex h-2 w-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "relative inline-flex rounded-full h-2 w-2 bg-primary" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react3.UserCircle, { className: "w-3.5 h-3.5" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "hidden sm:inline", children: "Ver relat\xF3rio pessoal" })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Dialog, { open, onOpenChange: setOpen, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(DialogContent, { className: "max-w-3xl w-full max-h-[90vh] overflow-y-auto", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react3.FileText, { className: "w-5 h-5 text-primary" }),
        " Meus relat\xF3rios"
      ] }) }),
      loading ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex items-center justify-center py-12 text-muted-foreground text-sm gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react3.Loader2, { className: "w-4 h-4 animate-spin" }),
        " Carregando seus relat\xF3rios..."
      ] }) : disponiveis.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex flex-col items-center justify-center py-10 text-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react3.Inbox, { className: "w-10 h-10 text-muted-foreground/40" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "text-sm text-muted-foreground font-medium", children: "Nenhum relat\xF3rio recebido ainda" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "text-xs text-muted-foreground/70", children: "Os relat\xF3rios enviados pelo seu gestor aparecem aqui." })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex items-center gap-2 mb-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react3.CalendarDays, { className: "w-4 h-4 text-muted-foreground" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Select, { value: selChave, onValueChange: setSelChave, children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(SelectTrigger, { className: "w-[200px]", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(SelectValue, {}) }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(SelectContent, { children: disponiveis.map((d) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(SelectItem, { value: d.mes_chave, children: [
              MESES[d.mes - 1],
              "/",
              d.ano
            ] }, d.mes_chave)) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "text-xs text-muted-foreground", children: [
            "Enviado em ",
            selecionado ? new Date(selecionado.enviado_em).toLocaleDateString("pt-BR") : "\u2014"
          ] })
        ] }),
        selecionado && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(RelatorioPessoalView, { p: selecionado.payload })
      ] })
    ] }) })
  ] });
}

// src/components/ui/dropdown-menu.tsx
var import_lucide_react4 = __toESM(require_lucide_react(), 1);
var import_jsx_runtime5 = __toESM(require_jsx_runtime(), 1);
function DropdownMenu({
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(dist_exports2.Root, { "data-slot": "dropdown-menu", ...props });
}
function DropdownMenuTrigger({
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    dist_exports2.Trigger,
    {
      "data-slot": "dropdown-menu-trigger",
      ...props
    }
  );
}
function DropdownMenuContent({
  className,
  align = "start",
  sideOffset = 4,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(dist_exports2.Portal, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    dist_exports2.Content,
    {
      "data-slot": "dropdown-menu-content",
      sideOffset,
      align,
      className: cn("data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 ring-foreground/10 bg-popover text-popover-foreground min-w-32 rounded-md p-1 shadow-md ring-1 duration-100 z-50 max-h-(--radix-dropdown-menu-content-available-height) w-(--radix-dropdown-menu-trigger-width) origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto data-[state=closed]:overflow-hidden", className),
      ...props
    }
  ) });
}
function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    dist_exports2.Item,
    {
      "data-slot": "dropdown-menu-item",
      "data-inset": inset,
      "data-variant": variant,
      className: cn(
        "focus:bg-accent focus:text-accent-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 dark:data-[variant=destructive]:focus:bg-destructive/20 data-[variant=destructive]:focus:text-destructive data-[variant=destructive]:*:[svg]:text-destructive not-data-[variant=destructive]:focus:**:text-accent-foreground gap-2 rounded-sm px-2 py-1.5 text-sm [&_svg:not([class*='size-'])]:size-4 group/dropdown-menu-item relative flex cursor-default items-center outline-hidden select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[inset]:pl-8 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      ),
      ...props
    }
  );
}
function DropdownMenuRadioGroup({
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    dist_exports2.RadioGroup,
    {
      "data-slot": "dropdown-menu-radio-group",
      ...props
    }
  );
}
function DropdownMenuRadioItem({
  className,
  children,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    dist_exports2.RadioItem,
    {
      "data-slot": "dropdown-menu-radio-item",
      className: cn(
        "focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm [&_svg:not([class*='size-'])]:size-4 relative flex cursor-default items-center outline-hidden select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      ),
      ...props,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "span",
          {
            className: "pointer-events-none absolute right-2 flex items-center justify-center pointer-events-none",
            "data-slot": "dropdown-menu-radio-item-indicator",
            children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(dist_exports2.ItemIndicator, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              import_lucide_react4.CheckIcon,
              {}
            ) })
          }
        ),
        children
      ]
    }
  );
}
function DropdownMenuLabel({
  className,
  inset,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    dist_exports2.Label,
    {
      "data-slot": "dropdown-menu-label",
      "data-inset": inset,
      className: cn("text-muted-foreground px-2 py-1.5 text-xs font-medium data-[inset]:pl-8", className),
      ...props
    }
  );
}
function DropdownMenuSeparator({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    dist_exports2.Separator,
    {
      "data-slot": "dropdown-menu-separator",
      className: cn("bg-border -mx-1 my-1 h-px", className),
      ...props
    }
  );
}
function DropdownMenuSub({
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(dist_exports2.Sub, { "data-slot": "dropdown-menu-sub", ...props });
}
function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    dist_exports2.SubTrigger,
    {
      "data-slot": "dropdown-menu-sub-trigger",
      "data-inset": inset,
      className: cn(
        "focus:bg-accent focus:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground gap-2 rounded-sm px-2 py-1.5 text-sm [&_svg:not([class*='size-'])]:size-4 flex cursor-default items-center outline-hidden select-none data-[inset]:pl-8 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      ),
      ...props,
      children: [
        children,
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react4.ChevronRightIcon, { className: "ml-auto" })
      ]
    }
  );
}
function DropdownMenuSubContent({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    dist_exports2.SubContent,
    {
      "data-slot": "dropdown-menu-sub-content",
      className: cn("data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 ring-foreground/10 bg-popover text-popover-foreground min-w-[96px] rounded-md p-1 shadow-lg ring-1 duration-100 z-50 origin-(--radix-dropdown-menu-content-transform-origin) overflow-hidden", className),
      ...props
    }
  );
}

// src/components/Layout.tsx
var import_jsx_runtime6 = __toESM(require_jsx_runtime(), 1);
var navItems = [
  { path: "/", label: "Metas", icon: import_lucide_react5.Target, roles: ["vendedor", "gestor"] },
  { path: "/leads", label: "Leads", icon: import_lucide_react5.Users, roles: ["vendedor", "gestor"] },
  { path: "/vendas", label: "Vendas", icon: import_lucide_react5.ShoppingCart, roles: ["vendedor", "gestor"] },
  { path: "/visitas", label: "Visitas", icon: import_lucide_react5.MapPin, roles: ["vendedor", "gestor"] },
  { path: "/gestao", label: "Gest\xE3o", icon: import_lucide_react5.BarChart3, roles: ["gestor"] },
  { path: "/pedidos", label: "Gerador de Pedidos", icon: import_lucide_react5.FileText, roles: ["vendedor", "gestor"] }
];
function Layout() {
  const { currentUser, logout } = useApp();
  const navigate = (0, import_react_router_dom.useNavigate)();
  const { theme, setTheme } = z();
  const [sidebarOpen, setSidebarOpen] = (0, import_react4.useState)(false);
  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  const [gastosOpen, setGastosOpen] = (0, import_react4.useState)(false);
  const [relOpen, setRelOpen] = (0, import_react4.useState)(false);
  const [viewOpen, setViewOpen] = (0, import_react4.useState)(false);
  const filteredNav = navItems.filter(
    (item) => currentUser ? item.roles.includes(currentUser.role) : false
  );
  const roleLabel = currentUser?.role === "gestor" ? "Gestor" : "Vendedor";
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "flex h-screen bg-background overflow-hidden", children: [
    sidebarOpen && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
      "div",
      {
        className: "fixed inset-0 bg-foreground/40 backdrop-blur-sm z-20 lg:hidden",
        onClick: () => setSidebarOpen(false)
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("aside", { className: cn(
      "fixed lg:relative z-30 h-full flex flex-col bg-sidebar border-r border-sidebar-border transition-transform duration-300",
      "w-[260px] shrink-0",
      sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
    ), children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "flex items-center gap-2.5 px-5 h-16 border-b border-sidebar-border", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "flex items-center justify-center w-8 h-8 rounded-lg bg-primary", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "text-primary-foreground font-bold text-sm", children: "BR" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "flex flex-col leading-none", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "text-sidebar-foreground font-bold text-[15px] tracking-tight", children: "BlueResin" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "text-sidebar-foreground/45 text-[11px] mt-0.5", children: "CRM Comercial" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "button",
          {
            className: "ml-auto lg:hidden text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors",
            onClick: () => setSidebarOpen(false),
            children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.X, { className: "w-5 h-5" })
          }
        )
      ] }),
      currentUser && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        GastosModal,
        {
          open: gastosOpen,
          onClose: () => setGastosOpen(false),
          userId: currentUser.id,
          userName: currentUser.name
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("nav", { className: "flex-1 px-3 pt-4 pb-2 space-y-0.5 overflow-y-auto", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40", children: "Menu" }),
        filteredNav.map((item) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          import_react_router_dom.NavLink,
          {
            to: item.path,
            end: item.path === "/",
            onClick: () => setSidebarOpen(false),
            className: ({ isActive }) => cn(
              "group relative flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all border",
              isActive ? "bg-sidebar-accent text-sidebar-accent-foreground border-sidebar-primary/60 ring-1 ring-sidebar-primary/30 shadow-sm shadow-sidebar-primary/10" : "border-sidebar-border text-sidebar-foreground/65 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground hover:border-sidebar-primary/40 hover:ring-1 hover:ring-sidebar-primary/20"
            ),
            children: ({ isActive }) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
              isActive && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-full bg-sidebar-primary" }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(item.icon, { className: cn("w-4 h-4 shrink-0 transition-colors", isActive ? "text-sidebar-primary" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground/80") }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "flex-1", children: item.label })
            ] })
          },
          item.path
        ))
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "px-3 pb-3", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        import_react_router_dom.NavLink,
        {
          to: "/scripit",
          onClick: () => setSidebarOpen(false),
          className: ({ isActive }) => cn(
            "flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl font-semibold text-[13px] transition-all",
            isActive ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white"
          ),
          children: () => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.BookOpen, { className: "w-4 h-4 shrink-0" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "flex-1 tracking-wide", children: "SCRIPIT" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.ChevronRight, { className: "w-3.5 h-3.5 opacity-50" })
          ] })
        }
      ) }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "px-3 py-3 border-t border-sidebar-border", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
        Button,
        {
          variant: "ghost",
          size: "sm",
          className: "w-full justify-start gap-2.5 h-9 text-[13px] text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent",
          onClick: handleLogout,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.LogOut, { className: "w-4 h-4" }),
            "Sair do sistema"
          ]
        }
      ) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "flex-1 flex flex-col min-w-0 overflow-hidden", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("header", { className: "h-16 bg-card/70 backdrop-blur-xl border-b border-border flex items-center px-4 sm:px-6 gap-3 shrink-0", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          Button,
          {
            variant: "ghost",
            size: "icon",
            className: "lg:hidden -ml-1",
            onClick: () => setSidebarOpen(true),
            children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.Menu, { className: "w-5 h-5" })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "flex-1" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          import_react_router_dom.NavLink,
          {
            to: "/prospeccao",
            className: ({ isActive }) => cn(
              "group relative flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all",
              isActive ? "bg-primary text-primary-foreground shadow-sm" : "bg-primary/10 text-primary hover:bg-primary/20 ring-1 ring-primary/30"
            ),
            children: ({ isActive }) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "relative flex h-2 w-2", children: [
                !isActive && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: cn(
                  "relative inline-flex rounded-full h-2 w-2",
                  isActive ? "bg-primary-foreground" : "bg-primary"
                ) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.Telescope, { className: "w-3.5 h-3.5" }),
              "Prospec\xE7\xE3o"
            ] })
          }
        ),
        currentUser?.role === "vendedor" && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(RelatorioPessoalButton, { externalOpen: relOpen, onExternalOpenChange: setRelOpen }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "flex items-center gap-3 pl-2 ml-1 border-l border-border", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(DropdownMenu, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DropdownMenuTrigger, { asChild: true, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("button", { className: "flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/40 transition-colors hover:bg-accent/50 -mr-1 pr-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "w-8 h-8 rounded-full bg-primary flex items-center justify-center overflow-hidden", children: currentUser?.avatar ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("img", { src: currentUser.avatar, alt: currentUser.name, className: "w-full h-full object-cover" }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "text-primary-foreground font-semibold text-xs", children: currentUser?.name.charAt(0) }) }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "hidden sm:block text-right leading-tight", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "text-[13px] font-semibold text-foreground", children: currentUser?.name.split(" ")[0] }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "text-[11px] text-muted-foreground", children: roleLabel })
            ] })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(DropdownMenuContent, { align: "end", className: "w-56", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DropdownMenuLabel, { className: "font-normal", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "flex flex-col space-y-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "text-sm font-medium leading-none", children: currentUser?.name }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "text-xs leading-none text-muted-foreground", children: roleLabel })
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DropdownMenuSeparator, {}),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
              DropdownMenuItem,
              {
                className: "cursor-pointer gap-2",
                onSelect: (e) => {
                  e.preventDefault();
                  setGastosOpen(true);
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.CircleDollarSign, { className: "w-4 h-4" }),
                  "Registrar gastos"
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
              DropdownMenuItem,
              {
                className: "cursor-pointer gap-2",
                onSelect: (e) => {
                  e.preventDefault();
                  setViewOpen(true);
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.Eye, { className: "w-4 h-4" }),
                  "View"
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
              DropdownMenuItem,
              {
                className: "cursor-pointer gap-2",
                onSelect: (e) => {
                  e.preventDefault();
                  navigate("/ferias");
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.Umbrella, { className: "w-4 h-4" }),
                  "F\xE9rias"
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(DropdownMenuSub, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(DropdownMenuSubTrigger, { className: "cursor-pointer gap-2", children: [
                theme === "dark" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.Moon, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.Sun, { className: "w-4 h-4" }),
                "Tema"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DropdownMenuSubContent, { children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(DropdownMenuRadioGroup, { value: theme, onValueChange: setTheme, children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(DropdownMenuRadioItem, { value: "light", className: "cursor-pointer gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.Sun, { className: "w-4 h-4" }),
                  " Claro"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(DropdownMenuRadioItem, { value: "dark", className: "cursor-pointer gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.Moon, { className: "w-4 h-4" }),
                  " Escuro"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(DropdownMenuRadioItem, { value: "system", className: "cursor-pointer gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.Monitor, { className: "w-4 h-4" }),
                  " Sistema"
                ] })
              ] }) })
            ] }),
            currentUser?.role === "vendedor" && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DropdownMenuSeparator, {}),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
                DropdownMenuItem,
                {
                  className: "cursor-pointer gap-2 text-primary focus:text-primary",
                  onSelect: (e) => {
                    e.preventDefault();
                    setRelOpen(true);
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.FileText, { className: "w-4 h-4" }),
                    "Meus relat\xF3rios"
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DropdownMenuSeparator, {}),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
              DropdownMenuItem,
              {
                className: "cursor-pointer gap-2 text-destructive focus:text-destructive",
                onSelect: (e) => {
                  e.preventDefault();
                  handleLogout();
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_lucide_react5.LogOut, { className: "w-4 h-4" }),
                  "Sair do sistema"
                ]
              }
            )
          ] })
        ] }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("main", { className: "flex-1 overflow-auto", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_react_router_dom.Outlet, {}) })
    ] }),
    currentUser && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(MetasView, { open: viewOpen, onClose: () => setViewOpen(false) })
  ] });
}
export {
  Layout as default
};
