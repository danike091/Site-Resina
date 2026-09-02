import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "./chunk-PHFODL7F.js";
import {
  Button
} from "./chunk-QJGH2NWF.js";
import {
  exportarRelatorioPessoalPDF
} from "./chunk-NK4XTXE4.js";
import {
  require_jsx_runtime,
  require_lucide_react
} from "./chunk-DRE5VB34.js";
import {
  __toESM
} from "./chunk-IWXS4Z3P.js";

// src/components/RelatorioPessoal.tsx
var import_lucide_react = __toESM(require_lucide_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function formatCurrency(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function formatKg(v) {
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)}t`;
  return `${v.toLocaleString("pt-BR")} kg`;
}
function RelatorioPessoalView({ p }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-4", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-start justify-between gap-3 flex-wrap", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", { className: "text-lg font-bold text-foreground", children: [
          "Relat\xF3rio Individual \u2014 ",
          p.mesNome,
          " de ",
          p.ano
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-muted-foreground", children: [
          p.nome,
          " (@",
          p.username,
          ") \xB7 Gerado em ",
          new Date(p.geradoEm).toLocaleDateString("pt-BR")
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        Button,
        {
          variant: "outline",
          size: "sm",
          onClick: () => exportarRelatorioPessoalPDF(p),
          className: "gap-1.5",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileDown, { className: "w-4 h-4" }),
            " Exportar PDF"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "p-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 mb-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.DollarSign, { className: "w-3.5 h-3.5 text-emerald-600" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground font-medium uppercase", children: "Faturamento" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-lg font-bold text-foreground", children: formatCurrency(p.totalReais) })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "p-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 mb-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Package, { className: "w-3.5 h-3.5 text-chart-2" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground font-medium uppercase", children: "Volume" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-lg font-bold text-foreground", children: formatKg(p.totalKg) })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "p-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 mb-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building2, { className: "w-3.5 h-3.5 text-primary" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground font-medium uppercase", children: "Empresas vendidas" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-lg font-bold text-foreground", children: p.numEmpresasVendidas })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "p-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 mb-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Wallet, { className: "w-3.5 h-3.5 text-chart-3" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground font-medium uppercase", children: "A receber" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-lg font-bold text-foreground", children: formatCurrency(p.totalRecebido) })
      ] }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { className: "pb-2", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, { className: "text-sm font-semibold", children: "Resumo do m\xEAs" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, { className: "grid grid-cols-2 sm:grid-cols-3 gap-3 pt-0", children: [
        { icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.DollarSign, { className: "w-3.5 h-3.5" }), label: "Vendas realizadas", value: String(p.numVendas) },
        { icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.UserPlus, { className: "w-3.5 h-3.5" }), label: "Novos clientes abertos", value: String(p.novosClientes) },
        { icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { className: "w-3.5 h-3.5" }), label: "Visitas feitas", value: String(p.visitasFeitas) },
        { icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Target, { className: "w-3.5 h-3.5" }), label: "Prospec\xE7\xE3o \u2014 registradas", value: String(p.prospeccaoRegistradas) },
        { icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowRight, { className: "w-3.5 h-3.5" }), label: "Prospec\xE7\xE3o \u2014 importou resultado", value: String(p.prospeccaoResultados) },
        { icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowRight, { className: "w-3.5 h-3.5" }), label: "Prospec\xE7\xE3o \u2014 progrediu p/ lead", value: String(p.progrediuParaLead) }
      ].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "bg-muted/40 rounded-lg p-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1.5 text-muted-foreground mb-1", children: [
          m.icon,
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-[11px]", children: m.label })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-base font-bold text-foreground", children: m.value })
      ] }, m.label)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { className: "pb-2", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, { className: "text-sm font-semibold flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Wallet, { className: "w-4 h-4 text-primary" }),
        " Remunera\xE7\xE3o (do Financeiro)"
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "pt-0 space-y-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex justify-between text-sm bg-muted/30 rounded-lg px-3 py-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-muted-foreground", children: "Sal\xE1rio fixo" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-semibold text-foreground", children: formatCurrency(p.salarioFixo) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex justify-between text-sm bg-muted/30 rounded-lg px-3 py-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-muted-foreground", children: "Comiss\xE3o" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-semibold text-emerald-700", children: formatCurrency(p.comissao) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex justify-between text-sm bg-primary/10 rounded-lg px-3 py-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-medium text-foreground", children: "Total a receber" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-bold text-primary", children: formatCurrency(p.totalRecebido) })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { className: "pb-2", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, { className: "text-sm font-semibold flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building2, { className: "w-4 h-4 text-primary" }),
        " Clientes vendidos no m\xEAs"
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, { className: "p-0", children: p.clientes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm text-muted-foreground text-center py-6", children: "Nenhuma venda registrada no per\xEDodo." }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "overflow-x-auto", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", { className: "w-full text-sm", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { className: "border-b border-border bg-muted/40", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { className: "text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase", children: "Empresa" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { className: "text-center px-4 py-2 text-xs font-semibold text-muted-foreground uppercase", children: "Vendas" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { className: "text-right px-4 py-2 text-xs font-semibold text-muted-foreground uppercase", children: "Quantidade" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { className: "text-right px-4 py-2 text-xs font-semibold text-muted-foreground uppercase", children: "Valor" })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { className: "divide-y divide-border", children: p.clientes.map((c, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { className: "hover:bg-muted/20", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "px-4 py-2.5 font-medium text-foreground", children: c.nome }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "px-4 py-2.5 text-center text-muted-foreground", children: c.vendas }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "px-4 py-2.5 text-right text-muted-foreground", children: formatKg(c.kg) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "px-4 py-2.5 text-right font-bold text-foreground", children: formatCurrency(c.valor) })
        ] }, c.nome + i)) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tfoot", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { className: "border-t-2 border-border bg-muted/30", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "px-4 py-2.5 font-semibold text-foreground", colSpan: 2, children: "Total" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "px-4 py-2.5 text-right font-semibold text-foreground", children: formatKg(p.totalKg) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "px-4 py-2.5 text-right font-bold text-primary", children: formatCurrency(p.totalReais) })
        ] }) })
      ] }) }) })
    ] })
  ] });
}

export {
  RelatorioPessoalView
};
