import {
  Badge
} from "./chunk-5CYV2TKQ.js";
import {
  require_lib
} from "./chunk-WHHOTF2X.js";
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
  DialogFooter,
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
  Button
} from "./chunk-QJGH2NWF.js";
import {
  useApp
} from "./chunk-NK4XTXE4.js";
import {
  cn,
  require_jsx_runtime,
  require_lucide_react,
  require_react
} from "./chunk-DRE5VB34.js";
import "./chunk-N4P3GZ6L.js";
import {
  __toESM
} from "./chunk-IWXS4Z3P.js";

// src/pages/Metas.tsx
var import_react = __toESM(require_react(), 1);

// src/components/ui/chart.tsx
var React = __toESM(require_react(), 1);
var RechartsPrimitive = __toESM(require_lib(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
var THEMES = { light: "", dark: ".dark" };
var ChartContext = React.createContext(null);
function useChart() {
  const context = React.useContext(ChartContext);
  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />");
  }
  return context;
}
function ChartContainer({
  id,
  className,
  children,
  config,
  ...props
}) {
  const uniqueId = React.useId();
  const chartId = `chart-${id || uniqueId.replace(/:/g, "")}`;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartContext.Provider, { value: { config }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      "data-slot": "chart",
      "data-chart": chartId,
      className: cn(
        "[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border flex aspect-video justify-center text-xs [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
        className
      ),
      ...props,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartStyle, { id: chartId, config }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RechartsPrimitive.ResponsiveContainer, { children })
      ]
    }
  ) });
}
var ChartStyle = ({ id, config }) => {
  const colorConfig = Object.entries(config).filter(
    ([, config2]) => config2.theme || config2.color
  );
  if (!colorConfig.length) {
    return null;
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "style",
    {
      dangerouslySetInnerHTML: {
        __html: Object.entries(THEMES).map(
          ([theme, prefix]) => `
${prefix} [data-chart=${id}] {
${colorConfig.map(([key, itemConfig]) => {
            const color = itemConfig.theme?.[theme] || itemConfig.color;
            return color ? `  --color-${key}: ${color};` : null;
          }).join("\n")}
}
`
        ).join("\n")
      }
    }
  );
};
var ChartTooltip = RechartsPrimitive.Tooltip;
function ChartTooltipContent({
  active,
  payload,
  className,
  indicator = "dot",
  hideLabel = false,
  hideIndicator = false,
  label,
  labelFormatter,
  labelClassName,
  formatter,
  color,
  nameKey,
  labelKey
}) {
  const { config } = useChart();
  const tooltipLabel = React.useMemo(() => {
    if (hideLabel || !payload?.length) {
      return null;
    }
    const [item] = payload;
    const key = `${labelKey || item?.dataKey || item?.name || "value"}`;
    const itemConfig = getPayloadConfigFromPayload(config, item, key);
    const value = !labelKey && typeof label === "string" ? config[label]?.label || label : itemConfig?.label;
    if (labelFormatter) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("font-medium", labelClassName), children: labelFormatter(value, payload) });
    }
    if (!value) {
      return null;
    }
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("font-medium", labelClassName), children: value });
  }, [
    label,
    labelFormatter,
    payload,
    hideLabel,
    labelClassName,
    config,
    labelKey
  ]);
  if (!active || !payload?.length) {
    return null;
  }
  const nestLabel = payload.length === 1 && indicator !== "dot";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      className: cn(
        "border-border/50 bg-background gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl grid min-w-[8rem] items-start",
        className
      ),
      children: [
        !nestLabel ? tooltipLabel : null,
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "grid gap-1.5", children: payload.filter((item) => item.type !== "none").map((item, index) => {
          const key = `${nameKey || item.name || item.dataKey || "value"}`;
          const itemConfig = getPayloadConfigFromPayload(config, item, key);
          const indicatorColor = color || item.payload.fill || item.color;
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "div",
            {
              className: cn(
                "[&>svg]:text-muted-foreground flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5",
                indicator === "dot" && "items-center"
              ),
              children: formatter && item?.value !== void 0 && item.name ? formatter(item.value, item.name, item, index, item.payload) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                itemConfig?.icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(itemConfig.icon, {}) : !hideIndicator && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "div",
                  {
                    className: cn(
                      "shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg)",
                      {
                        "h-2.5 w-2.5": indicator === "dot",
                        "w-1": indicator === "line",
                        "w-0 border-[1.5px] border-dashed bg-transparent": indicator === "dashed",
                        "my-0.5": nestLabel && indicator === "dashed"
                      }
                    ),
                    style: {
                      "--color-bg": indicatorColor,
                      "--color-border": indicatorColor
                    }
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "div",
                  {
                    className: cn(
                      "flex flex-1 justify-between leading-none",
                      nestLabel ? "items-end" : "items-center"
                    ),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid gap-1.5", children: [
                        nestLabel ? tooltipLabel : null,
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-muted-foreground", children: itemConfig?.label || item.name })
                      ] }),
                      item.value && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-foreground font-mono font-medium tabular-nums", children: item.value.toLocaleString() })
                    ]
                  }
                )
              ] })
            },
            item.dataKey
          );
        }) })
      ]
    }
  );
}
function getPayloadConfigFromPayload(config, payload, key) {
  if (typeof payload !== "object" || payload === null) {
    return void 0;
  }
  const payloadPayload = "payload" in payload && typeof payload.payload === "object" && payload.payload !== null ? payload.payload : void 0;
  let configLabelKey = key;
  if (key in payload && typeof payload[key] === "string") {
    configLabelKey = payload[key];
  } else if (payloadPayload && key in payloadPayload && typeof payloadPayload[key] === "string") {
    configLabelKey = payloadPayload[key];
  }
  return configLabelKey in config ? config[configLabelKey] : config[key];
}

// src/pages/Metas.tsx
var import_recharts = __toESM(require_lib(), 1);
var import_lucide_react = __toESM(require_lucide_react(), 1);
var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
var now = /* @__PURE__ */ new Date();
var MONTH = now.getMonth() + 1;
var YEAR = now.getFullYear();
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
function MetricCard({ label, atual, meta, icon, format = "number", color = "bg-primary" }) {
  const p = pct(atual, meta);
  const falta = Math.max(0, meta - atual);
  const fmt = (v) => format === "currency" ? formatCurrency(v) : format === "kg" ? formatKg(v) : v.toLocaleString("pt-BR");
  const progressValue = Math.min(100, p);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { className: "overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(CardContent, { className: "p-5", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-start justify-between mb-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: `p-2 rounded-lg ${color}/10`, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: `${color.replace("bg-", "text-")}`, children: icon }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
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
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-xs text-muted-foreground mb-1", children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-2xl font-bold text-foreground", children: fmt(atual) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "text-xs text-muted-foreground mt-0.5", children: [
      "Meta: ",
      fmt(meta)
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Progress, { value: progressValue, className: "mt-3 h-1.5" }),
    falta > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "text-xs text-muted-foreground mt-1.5", children: [
      "Falta: ",
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "font-medium text-foreground", children: fmt(falta) })
    ] }),
    p === 100 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "text-xs text-primary font-medium mt-1.5 flex items-center gap-1", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Star, { className: "w-3 h-3" }),
      " Meta atingida!"
    ] }),
    p > 100 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "text-xs font-medium mt-1.5 flex items-center gap-1 text-green-600", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Trophy, { className: "w-3 h-3" }),
      " Meta superada em ",
      p - 100,
      "%!"
    ] })
  ] }) });
}
function Metas() {
  const { currentUser, data, updateMeta, updateMetaEscritorio, getTotalVendidoReais, getTotalVendidoKg } = useApp();
  const [editMetaOpen, setEditMetaOpen] = (0, import_react.useState)(false);
  const [editEscritorioOpen, setEditEscritorioOpen] = (0, import_react.useState)(false);
  const [selectedUserId, setSelectedUserId] = (0, import_react.useState)("");
  const [formMeta, setFormMeta] = (0, import_react.useState)({});
  const [formEscritorio, setFormEscritorio] = (0, import_react.useState)({});
  const isAdmin = currentUser?.role === "gestor";
  const userId = currentUser?.id || "";
  function clientesNovos(responsavelId, mes, ano) {
    const inicioMes = `${ano}-${String(mes).padStart(2, "0")}-01`;
    const fimMes = mes === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mes + 1).padStart(2, "0")}-01`;
    const clientesDoMes = data.clientes.filter((c) => {
      const dataCriacao = c.criadoEm?.split("T")[0] || "";
      const dentroDoMes = dataCriacao >= inicioMes && dataCriacao < fimMes;
      if (!dentroDoMes) return false;
      if (responsavelId !== null && c.responsavelId !== responsavelId) return false;
      return true;
    });
    return clientesDoMes.filter((c) => {
      const empresa = c.empresa?.toLowerCase().trim();
      const temPedidoAnterior = data.vendas.some((v) => {
        const dataVenda = v.dataEmissao?.split("T")[0] || "";
        const ehMesmaEmpresa = c.id && v.clienteId === c.id || empresa && v.clienteNome?.toLowerCase().trim() === empresa;
        return ehMesmaEmpresa && dataVenda < inicioMes;
      });
      if (temPedidoAnterior) return false;
      const lead = data.leads.find((l) => l.empresa?.toLowerCase().trim() === empresa);
      if (lead && lead.clienteNovo === false) return false;
      return true;
    }).length;
  }
  const myMeta = data.metas.find((m) => m.userId === userId && m.month === MONTH && m.year === YEAR);
  const myVendasReais = getTotalVendidoReais(userId, MONTH, YEAR);
  const myVendasKg = getTotalVendidoKg(userId, MONTH, YEAR);
  const myLeads = data.leads.filter((l) => {
    if (l.responsavelId !== userId) return false;
    if (!l.qualificado) return false;
    if (!l.atualizadoEm) return false;
    const p = l.atualizadoEm.split("T")[0].split("-").map(Number);
    return p[1] === MONTH && p[0] === YEAR;
  }).length;
  const myClientes = clientesNovos(userId, MONTH, YEAR);
  const myVisitas = data.visitas.filter((v) => v.responsavelId === userId && v.realizada && v.data?.split("-")[1] && Number(v.data.split("-")[1]) === MONTH && Number(v.data.split("-")[0]) === YEAR).length;
  const myCotacoes = data.leads.filter((l) => l.responsavelId === userId && l.status === "negociacao").length;
  const metaEsc = data.metaEscritorio.find((m) => m.month === MONTH && m.year === YEAR);
  function isDoMes(dataStr, mes, ano) {
    if (!dataStr) return false;
    const p = dataStr.split("T")[0].split("-");
    return parseInt(p[1]) === mes && parseInt(p[0]) === ano;
  }
  const totalReais = data.vendas.filter((v) => isDoMes(v.dataEmissao, MONTH, YEAR)).reduce((s, v) => s + v.valorTotal, 0);
  const totalKg = data.vendas.filter((v) => isDoMes(v.dataEmissao, MONTH, YEAR)).reduce((s, v) => s + v.totalKg, 0);
  const vendedores = data.users;
  const ranking = vendedores.map((v) => ({
    user: v,
    reais: getTotalVendidoReais(v.id, MONTH, YEAR),
    kg: getTotalVendidoKg(v.id, MONTH, YEAR),
    meta: data.metas.find((m) => m.userId === v.id && m.month === MONTH && m.year === YEAR)
  })).sort((a, b) => b.reais - a.reais);
  const openEditMeta = (uid) => {
    setSelectedUserId(uid);
    const m = data.metas.find((x) => x.userId === uid && x.month === MONTH && x.year === YEAR);
    setFormMeta(m || { userId: uid, month: MONTH, year: YEAR, metaReais: 0, metaKg: 0, metaClientes: 1, metaLeads: 5, metaVisitas: 3, metaCotacoes: 8 });
    setEditMetaOpen(true);
  };
  const openEditEscritorio = () => {
    setFormEscritorio(metaEsc || { month: MONTH, year: YEAR, metaReais: 0, metaKg: 0, metaClientes: 4, metaLeads: 20, metaVisitas: 12 });
    setEditEscritorioOpen(true);
  };
  const saveMeta = () => {
    updateMeta(formMeta);
    setEditMetaOpen(false);
  };
  const saveEscritorio = () => {
    updateMetaEscritorio(formEscritorio);
    setEditEscritorioOpen(false);
  };
  const monthNames = [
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
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "p-6 space-y-6", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center justify-between", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h1", { className: "text-2xl font-bold text-foreground", children: "Metas" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "text-muted-foreground text-sm mt-0.5", children: [
          monthNames[MONTH - 1],
          " de ",
          YEAR
        ] })
      ] }),
      isAdmin && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "flex gap-2", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Button, { variant: "outline", size: "sm", onClick: openEditEscritorio, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Edit, { className: "w-4 h-4 mr-1.5" }),
        " Meta do Escrit\xF3rio"
      ] }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center justify-between mb-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("h2", { className: "text-base font-semibold text-foreground flex items-center gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Target, { className: "w-4 h-4 text-primary" }),
          " Minhas Metas"
        ] }),
        isAdmin && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Button, { variant: "outline", size: "sm", onClick: () => openEditMeta(userId), children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Edit, { className: "w-4 h-4 mr-1.5" }),
          " Editar Metas"
        ] })
      ] }),
      myMeta ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MetricCard, { label: "Faturamento", atual: myVendasReais, meta: myMeta.metaReais, icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.TrendingUp, { className: "w-4 h-4" }), format: "currency", color: "bg-primary" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MetricCard, { label: "Volume (KG)", atual: myVendasKg, meta: myMeta.metaKg, icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Package, { className: "w-4 h-4" }), format: "kg", color: "bg-chart-2" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MetricCard, { label: "Novos Leads Qualificados", atual: myLeads, meta: myMeta.metaLeads, icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Users, { className: "w-4 h-4" }), color: "bg-chart-3" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MetricCard, { label: "Novos Clientes", atual: myClientes, meta: myMeta.metaClientes, icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Star, { className: "w-4 h-4" }), color: "bg-chart-4" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MetricCard, { label: "Visitas", atual: myVisitas, meta: myMeta.metaVisitas, icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Eye, { className: "w-4 h-4" }), color: "bg-primary" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MetricCard, { label: "Cota\xE7\xF5es", atual: myCotacoes, meta: myMeta.metaCotacoes, icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.FileText, { className: "w-4 h-4" }), color: "bg-chart-2" })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(CardContent, { className: "p-8 text-center", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Target, { className: "w-10 h-10 text-muted-foreground mx-auto mb-3" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-muted-foreground", children: "Nenhuma meta definida para este m\xEAs." }),
        isAdmin && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { size: "sm", className: "mt-4", onClick: () => openEditMeta(userId), children: "Definir Metas" })
      ] }) })
    ] }),
    metaEsc && (() => {
      const clientesTotal = clientesNovos(null, MONTH, YEAR);
      const leadsTotal = data.leads.filter((l) => {
        if (!l.qualificado) return false;
        if (!l.atualizadoEm) return false;
        const p = l.atualizadoEm.split("T")[0].split("-").map(Number);
        return p[1] === MONTH && p[0] === YEAR;
      }).length;
      const visitasTotal = data.visitas.filter((v) => v.realizada && v.data?.split("-")[1] && Number(v.data.split("-")[1]) === MONTH && Number(v.data.split("-")[0]) === YEAR).length;
      const escMetricas = [
        { key: "reais", label: "Faturamento", atual: totalReais, meta: metaEsc.metaReais, fmt: (v) => formatCurrency(v), color: "var(--chart-1)", icon: import_lucide_react.TrendingUp },
        { key: "kg", label: "Volume (KG)", atual: totalKg, meta: metaEsc.metaKg, fmt: (v) => formatKg(v), color: "var(--chart-2)", icon: import_lucide_react.Package },
        { key: "clientes", label: "Novos Clientes", atual: clientesTotal, meta: metaEsc.metaClientes, fmt: (v) => v.toLocaleString("pt-BR"), color: "var(--chart-3)", icon: import_lucide_react.Users },
        { key: "leads", label: "Leads Qualificados", atual: leadsTotal, meta: metaEsc.metaLeads, fmt: (v) => v.toLocaleString("pt-BR"), color: "var(--chart-4)", icon: import_lucide_react.Star },
        { key: "visitas", label: "Visitas", atual: visitasTotal, meta: metaEsc.metaVisitas, fmt: (v) => v.toLocaleString("pt-BR"), color: "var(--chart-5)", icon: import_lucide_react.Eye }
      ];
      const progressoGeral = Math.round(
        escMetricas.reduce((s, m) => s + Math.min(100, pct(m.atual, m.meta)), 0) / escMetricas.length
      );
      const chartData = escMetricas.map((m) => ({
        name: m.label,
        value: Math.min(100, pct(m.atual, m.meta)),
        fill: m.color,
        real: m.atual,
        meta: m.meta
      }));
      const chartConfig = {
        reais: { label: "Faturamento" },
        kg: { label: "Volume (KG)" },
        clientes: { label: "Novos Clientes" },
        leads: { label: "Leads Qualificados" },
        visitas: { label: "Visitas" }
      };
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("h2", { className: "text-base font-semibold text-foreground flex items-center gap-2 mb-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Trophy, { className: "w-4 h-4 text-primary" }),
          " Meta do Escrit\xF3rio"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { className: "border-border shadow-sm shadow-foreground/5", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CardContent, { className: "p-6", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6 items-center", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "relative flex items-center justify-center", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              ChartContainer,
              {
                config: chartConfig,
                className: "mx-auto aspect-square w-full max-w-[280px]",
                children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                  import_recharts.RadialBarChart,
                  {
                    data: chartData,
                    startAngle: 90,
                    endAngle: -270,
                    innerRadius: "48%",
                    outerRadius: "100%",
                    barSize: 11,
                    stackOffset: "silhouette",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_recharts.PolarAngleAxis, { type: "number", domain: [0, 100], tick: false }),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                        import_recharts.RadialBar,
                        {
                          dataKey: "value",
                          cornerRadius: 10,
                          background: { fill: "color-mix(in oklch, var(--foreground) 8%, transparent)" },
                          isAnimationActive: true
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                        ChartTooltip,
                        {
                          cursor: false,
                          content: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                            ChartTooltipContent,
                            {
                              indicator: "dot",
                              formatter: (value, _name, item) => {
                                const d = item.payload;
                                return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex w-full items-center justify-between gap-3", children: [
                                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-muted-foreground", children: d.name }),
                                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "font-medium text-foreground tabular-nums", children: [
                                    value,
                                    "% da meta"
                                  ] })
                                ] });
                              },
                              hideLabel: true
                            }
                          )
                        }
                      )
                    ]
                  }
                )
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "absolute inset-0 flex flex-col items-center justify-center pointer-events-none", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "text-3xl font-bold text-foreground tabular-nums tracking-tight leading-none", children: [
                progressoGeral,
                "%"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-[11px] text-muted-foreground mt-1", children: "progresso geral" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4", children: escMetricas.map((m) => {
            const p = pct(m.atual, m.meta);
            const falta = Math.max(0, m.meta - m.atual);
            const Icon = m.icon;
            return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "w-6 h-6 rounded-md flex items-center justify-center", style: { backgroundColor: `color-mix(in oklch, ${m.color} 14%, transparent)` }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { className: "w-3.5 h-3.5", style: { color: m.color } }) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-xs text-muted-foreground font-medium", children: m.label })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-baseline gap-2", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-lg font-bold text-foreground tabular-nums", children: m.fmt(m.atual) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "text-xs text-muted-foreground", children: [
                  "/ ",
                  m.fmt(m.meta)
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "relative h-2 rounded-full overflow-hidden bg-muted", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "div",
                {
                  className: "absolute inset-y-0 left-0 rounded-full transition-all",
                  style: { width: `${Math.min(100, p)}%`, backgroundColor: p > 100 ? "var(--chart-3)" : m.color }
                }
              ) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-[11px] text-muted-foreground", children: p >= 100 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "text-emerald-600 font-medium flex items-center gap-1", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Trophy, { className: "w-3 h-3" }),
                " Meta ",
                p > 100 ? `superada em ${p - 100}%` : "atingida!"
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
                "Faltam ",
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "font-medium text-foreground", children: m.fmt(falta) }),
                " \xB7 ",
                p,
                "%"
              ] }) })
            ] }, m.key);
          }) })
        ] }) }) })
      ] });
    })(),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("h2", { className: "text-base font-semibold text-foreground flex items-center gap-2 mb-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Trophy, { className: "w-4 h-4 text-primary" }),
        " Ranking de Vendedores"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CardContent, { className: "p-0", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "divide-y divide-border", children: [
        ranking.map((item, idx) => {
          const p = item.meta ? pct(item.reais, item.meta.metaReais) : 0;
          return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center gap-4 p-4", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: `w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${idx === 0 ? "bg-yellow-400/20 text-yellow-600" : idx === 1 ? "bg-muted text-muted-foreground" : "bg-muted text-muted-foreground"}`, children: idx + 1 }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex-1 min-w-0", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "font-medium text-sm text-foreground", children: item.user.name }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center gap-3 mt-1", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Progress, { value: Math.min(100, p), className: "flex-1 h-1.5" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: `text-xs shrink-0 ${p > 100 ? "text-green-600 font-semibold" : "text-muted-foreground"}`, children: [
                  p,
                  "%"
                ] })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "text-right shrink-0", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-sm font-semibold text-foreground", children: formatCurrency(item.reais) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-xs text-muted-foreground", children: formatKg(item.kg) })
            ] }),
            isAdmin && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "ghost", size: "icon", className: "w-7 h-7 shrink-0", onClick: () => openEditMeta(item.user.id), children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Edit, { className: "w-3.5 h-3.5" }) })
          ] }, item.user.id);
        }),
        ranking.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "p-8 text-center text-muted-foreground text-sm", children: "Nenhum vendedor cadastrado" })
      ] }) }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Dialog, { open: editMetaOpen, onOpenChange: setEditMetaOpen, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(DialogContent, { className: "max-w-md", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(DialogTitle, { children: [
        "Definir Metas \u2014 ",
        monthNames[MONTH - 1]
      ] }) }),
      isAdmin && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "space-y-2 mb-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Label, { children: "Vendedor" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Select, { value: selectedUserId, onValueChange: (uid) => {
          setSelectedUserId(uid);
          const m = data.metas.find((x) => x.userId === uid && x.month === MONTH && x.year === YEAR);
          setFormMeta(m || { userId: uid, month: MONTH, year: YEAR });
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SelectValue, { placeholder: "Selecionar vendedor" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SelectContent, { children: data.users.map((u) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SelectItem, { value: u.id, children: u.name }, u.id)) })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "grid grid-cols-2 gap-4", children: [
        { key: "metaReais", label: "Meta R$" },
        { key: "metaKg", label: "Meta KG" },
        { key: "metaClientes", label: "Meta Clientes" },
        { key: "metaLeads", label: "Meta Leads" },
        { key: "metaVisitas", label: "Meta Visitas" },
        { key: "metaCotacoes", label: "Meta Cota\xE7\xF5es" }
      ].map((f) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "space-y-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Label, { className: "text-xs", children: f.label }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          Input,
          {
            type: "number",
            value: formMeta[f.key] || "",
            onChange: (e) => setFormMeta((p) => ({ ...p, [f.key]: Number(e.target.value) }))
          }
        )
      ] }, f.key)) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(DialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "outline", onClick: () => setEditMetaOpen(false), children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { onClick: saveMeta, children: "Salvar Metas" })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Dialog, { open: editEscritorioOpen, onOpenChange: setEditEscritorioOpen, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(DialogContent, { className: "max-w-md", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(DialogTitle, { children: [
        "Meta do Escrit\xF3rio \u2014 ",
        monthNames[MONTH - 1]
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "grid grid-cols-2 gap-4", children: [
        { key: "metaReais", label: "Meta Total R$" },
        { key: "metaKg", label: "Meta Total KG" },
        { key: "metaClientes", label: "Meta Novos Clientes" },
        { key: "metaLeads", label: "Meta Total Leads" },
        { key: "metaVisitas", label: "Meta Total Visitas" }
      ].map((f) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "space-y-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Label, { className: "text-xs", children: f.label }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          Input,
          {
            type: "number",
            value: formEscritorio[f.key] || "",
            onChange: (e) => setFormEscritorio((p) => ({ ...p, [f.key]: Number(e.target.value) }))
          }
        )
      ] }, f.key)) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(DialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "outline", onClick: () => setEditEscritorioOpen(false), children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { onClick: saveEscritorio, children: "Salvar" })
      ] })
    ] }) })
  ] });
}
export {
  Metas as default
};
