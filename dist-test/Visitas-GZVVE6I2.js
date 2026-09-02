import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "./chunk-PHFODL7F.js";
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
  Button,
  dist_exports3 as dist_exports
} from "./chunk-QJGH2NWF.js";
import {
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

// src/pages/Visitas.tsx
var import_react = __toESM(require_react(), 1);

// src/components/ui/alert-dialog.tsx
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function AlertDialog({
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(dist_exports.Root, { "data-slot": "alert-dialog", ...props });
}
function AlertDialogPortal({
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(dist_exports.Portal, { "data-slot": "alert-dialog-portal", ...props });
}
function AlertDialogOverlay({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    dist_exports.Overlay,
    {
      "data-slot": "alert-dialog-overlay",
      className: cn("data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs fixed inset-0 z-50", className),
      ...props
    }
  );
}
function AlertDialogContent({
  className,
  size = "default",
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogPortal, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogOverlay, {}),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      dist_exports.Content,
      {
        "data-slot": "alert-dialog-content",
        "data-size": size,
        className: cn(
          "data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 bg-background ring-foreground/10 gap-6 rounded-xl p-6 ring-1 duration-100 data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-lg group/alert-dialog-content fixed top-1/2 left-1/2 z-50 grid w-full -translate-x-1/2 -translate-y-1/2 outline-none",
          className
        ),
        ...props
      }
    )
  ] });
}
function AlertDialogHeader({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "div",
    {
      "data-slot": "alert-dialog-header",
      className: cn("grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-6 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]", className),
      ...props
    }
  );
}
function AlertDialogFooter({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "div",
    {
      "data-slot": "alert-dialog-footer",
      className: cn(
        "flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end",
        className
      ),
      ...props
    }
  );
}
function AlertDialogTitle({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    dist_exports.Title,
    {
      "data-slot": "alert-dialog-title",
      className: cn("text-lg font-medium sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2", className),
      ...props
    }
  );
}
function AlertDialogDescription({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    dist_exports.Description,
    {
      "data-slot": "alert-dialog-description",
      className: cn("text-muted-foreground *:[a]:hover:text-foreground text-sm text-balance md:text-pretty *:[a]:underline *:[a]:underline-offset-3", className),
      ...props
    }
  );
}
function AlertDialogAction({
  className,
  variant = "default",
  size = "default",
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant, size, asChild: true, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    dist_exports.Action,
    {
      "data-slot": "alert-dialog-action",
      className: cn(className),
      ...props
    }
  ) });
}
function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant, size, asChild: true, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    dist_exports.Cancel,
    {
      "data-slot": "alert-dialog-cancel",
      className: cn(className),
      ...props
    }
  ) });
}

// src/pages/Visitas.tsx
var import_lucide_react = __toESM(require_lucide_react(), 1);
var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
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
var DIAS_SEMANA = ["Domingo", "Segunda-feira", "Ter\xE7a-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "S\xE1bado"];
var ESTADOS_BR = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO"
];
var formVazio = {
  empresa: "",
  cidade: "",
  estado: "",
  data: "",
  horario: ""
};
function Visitas() {
  const { data, currentUser, deleteVisita, updateLead, addVisita } = useApp();
  const today = /* @__PURE__ */ new Date();
  const [month, setMonth] = (0, import_react.useState)(today.getMonth() + 1);
  const [year, setYear] = (0, import_react.useState)(today.getFullYear());
  const [confirmDelete, setConfirmDelete] = (0, import_react.useState)(null);
  const [modalAberto, setModalAberto] = (0, import_react.useState)(false);
  const [form, setForm] = (0, import_react.useState)(formVazio);
  const [salvando, setSalvando] = (0, import_react.useState)(false);
  const isGestor = currentUser?.role === "gestor";
  const foiRealizada = (v) => {
    if (v.realizada) return true;
    const dataVisita = /* @__PURE__ */ new Date(v.data + "T23:59:59");
    return dataVisita < today;
  };
  const visitas = (data.visitas || []).filter((v) => {
    const d = /* @__PURE__ */ new Date(v.data + "T12:00:00");
    return d.getMonth() + 1 === month && d.getFullYear() === year;
  }).sort((a, b) => {
    const dateA = (/* @__PURE__ */ new Date(a.data + "T" + (a.horario || "00:00"))).getTime();
    const dateB = (/* @__PURE__ */ new Date(b.data + "T" + (b.horario || "00:00"))).getTime();
    return dateA - dateB;
  });
  const getUserName = (id) => {
    const u = data.users.find((u2) => u2.id === id);
    return u ? u.name : "Desconhecido";
  };
  const formatDate = (dateStr) => {
    const [y, m, d] = dateStr.split("-").map(Number);
    return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
  };
  const canDelete = (visita) => {
    if (isGestor) return true;
    return visita.responsavelId === currentUser?.id;
  };
  const handleConfirmDelete = () => {
    if (!confirmDelete) return;
    deleteVisita(confirmDelete.id);
    if (confirmDelete.leadId) {
      updateLead(confirmDelete.leadId, { status: "negociacao" });
    }
    setConfirmDelete(null);
  };
  const handleAbrirModal = () => {
    setForm(formVazio);
    setModalAberto(true);
  };
  const handleFecharModal = () => {
    if (salvando) return;
    setModalAberto(false);
    setForm(formVazio);
  };
  const handleSalvar = async () => {
    if (!form.empresa.trim()) {
      toast.error("Informe o nome da empresa");
      return;
    }
    if (!form.data) {
      toast.error("Informe a data da visita");
      return;
    }
    setSalvando(true);
    try {
      const dataObj = /* @__PURE__ */ new Date(form.data + "T12:00:00");
      const diaSemana = DIAS_SEMANA[dataObj.getDay()];
      const cidadeCompleta = form.estado ? `${form.cidade} - ${form.estado}` : form.cidade;
      await addVisita({
        empresa: form.empresa.trim(),
        diaSemana,
        data: form.data,
        horario: form.horario || "",
        endereco: "",
        cidade: cidadeCompleta,
        contatoRecebimento: "",
        realizada: false,
        responsavelId: currentUser?.id || "",
        leadId: void 0
      });
      setMonth(dataObj.getMonth() + 1);
      setYear(dataObj.getFullYear());
      setModalAberto(false);
      setForm(formVazio);
    } finally {
      setSalvando(false);
    }
  };
  const years = [2025, 2026, 2027];
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "p-4 md:p-6 space-y-5", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h1", { className: "text-2xl font-bold text-foreground", children: "Visitas" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-sm text-muted-foreground mt-0.5", children: "Acompanhe todas as visitas agendadas do m\xEAs" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "select",
          {
            value: month,
            onChange: (e) => setMonth(Number(e.target.value)),
            className: "text-sm border border-border rounded-md px-3 py-1.5 bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
            children: MESES.map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: i + 1, children: m }, i + 1))
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "select",
          {
            value: year,
            onChange: (e) => setYear(Number(e.target.value)),
            className: "text-sm border border-border rounded-md px-3 py-1.5 bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
            children: years.map((y) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: y, children: y }, y))
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Button, { onClick: handleAbrirModal, size: "sm", className: "gap-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Plus, { className: "w-4 h-4" }),
          "Marcar Visita"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(CardContent, { className: "pt-4 pb-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-xs text-muted-foreground uppercase tracking-wide font-medium", children: "Total" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-2xl font-bold text-foreground mt-1", children: visitas.length }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-xs text-muted-foreground", children: "visitas no m\xEAs" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(CardContent, { className: "pt-4 pb-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-xs text-muted-foreground uppercase tracking-wide font-medium", children: "Pendentes" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-2xl font-bold text-foreground mt-1", children: visitas.filter((v) => !foiRealizada(v)).length }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-xs text-muted-foreground", children: "a realizar" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { className: "col-span-2 sm:col-span-1", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(CardContent, { className: "pt-4 pb-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-xs text-muted-foreground uppercase tracking-wide font-medium", children: "Realizadas" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-2xl font-bold text-foreground mt-1", children: visitas.filter((v) => foiRealizada(v)).length }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-xs text-muted-foreground", children: "conclu\xEDdas" })
      ] }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Card, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CardHeader, { className: "pb-3", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(CardTitle, { className: "text-base font-semibold flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Calendar, { className: "w-4 h-4 text-primary" }),
        "Visitas de ",
        MESES[month - 1],
        " ",
        year
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CardContent, { className: "p-0", children: visitas.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex flex-col items-center justify-center py-16 text-center px-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.MapPin, { className: "w-10 h-10 text-muted-foreground/30 mb-3" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "text-muted-foreground font-medium", children: "Nenhuma visita agendada" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "text-sm text-muted-foreground/70 mt-1", children: [
          "N\xE3o h\xE1 visitas registradas para ",
          MESES[month - 1],
          " de ",
          year,
          "."
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Button, { onClick: handleAbrirModal, variant: "outline", size: "sm", className: "mt-4 gap-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Plus, { className: "w-4 h-4" }),
          "Marcar primeira visita"
        ] })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "overflow-x-auto", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("table", { className: "w-full", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("tr", { className: "border-b border-border", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { className: "text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-5 py-3 w-10", children: "Status" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { className: "text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3", children: "Empresa" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { className: "text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3 hidden sm:table-cell", children: "Dia da Semana" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { className: "text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3", children: "Data" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { className: "text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3 hidden md:table-cell", children: "Hor\xE1rio" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { className: "text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3 hidden lg:table-cell", children: "Endere\xE7o / Cidade" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { className: "text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3 hidden lg:table-cell", children: "Contato" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { className: "text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3 hidden md:table-cell", children: "Vendedor" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("th", { className: "w-10 px-3 py-3" })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("tbody", { children: visitas.map((visita, idx) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "tr",
          {
            className: `border-b border-border last:border-0 transition-colors hover:bg-muted/40 ${idx % 2 === 0 ? "" : "bg-muted/20"}`,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { className: "px-5 py-4", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "span",
                {
                  className: `w-3 h-3 rounded-full inline-block ${foiRealizada(visita) ? "bg-purple-500" : "bg-green-500"}`,
                  title: foiRealizada(visita) ? "Visita realizada" : "Visita pendente"
                }
              ) }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { className: "px-3 py-4", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Building2, { className: "w-4 h-4 text-muted-foreground shrink-0 hidden sm:block" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-sm font-medium text-foreground", children: visita.empresa })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { className: "px-3 py-4 hidden sm:table-cell", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-sm text-muted-foreground", children: visita.diaSemana }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { className: "px-3 py-4", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex flex-col", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-sm font-medium text-foreground", children: formatDate(visita.data) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-xs text-muted-foreground sm:hidden", children: visita.diaSemana })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { className: "px-3 py-4 hidden md:table-cell", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center gap-1", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Clock, { className: "w-3.5 h-3.5 text-muted-foreground" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-sm text-muted-foreground", children: visita.horario || "\u2014" })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { className: "px-3 py-4 hidden lg:table-cell", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex flex-col", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-sm text-foreground", children: visita.endereco || "\u2014" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-xs text-muted-foreground", children: visita.cidade || "" })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { className: "px-3 py-4 hidden lg:table-cell", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-sm text-muted-foreground", children: visita.contatoRecebimento || "\u2014" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { className: "px-3 py-4 hidden md:table-cell", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center gap-1.5", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.User, { className: "w-3.5 h-3.5 text-muted-foreground" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-sm text-muted-foreground", children: getUserName(visita.responsavelId) })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { className: "px-3 py-4", children: canDelete(visita) ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Button,
                {
                  variant: "ghost",
                  size: "sm",
                  className: "h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10",
                  onClick: () => setConfirmDelete(visita),
                  title: "Cancelar visita",
                  children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Trash2, { className: "w-4 h-4" })
                }
              ) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "w-8" }) })
            ]
          },
          visita.id
        )) })
      ] }) }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center gap-5 text-sm text-muted-foreground", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "w-3 h-3 rounded-full bg-green-500 inline-block" }),
        "Visita pendente"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "w-3 h-3 rounded-full bg-purple-500 inline-block" }),
        "Visita realizada"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Dialog, { open: modalAberto, onOpenChange: (open) => {
      if (!open) handleFecharModal();
    }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(DialogContent, { className: "sm:max-w-md", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.MapPin, { className: "w-5 h-5 text-primary" }),
        "Marcar Visita"
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "space-y-4 py-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Label, { htmlFor: "empresa", children: [
            "Empresa ",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-destructive", children: "*" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "relative", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Building2, { className: "absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              Input,
              {
                id: "empresa",
                placeholder: "Nome da empresa",
                value: form.empresa,
                onChange: (e) => setForm((f) => ({ ...f, empresa: e.target.value })),
                className: "pl-9",
                autoFocus: true
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Label, { htmlFor: "cidade", children: "Cidade" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              Input,
              {
                id: "cidade",
                placeholder: "Ex: S\xE3o Paulo",
                value: form.cidade,
                onChange: (e) => setForm((f) => ({ ...f, cidade: e.target.value }))
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Label, { htmlFor: "estado", children: "Estado" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "select",
              {
                id: "estado",
                value: form.estado,
                onChange: (e) => setForm((f) => ({ ...f, estado: e.target.value })),
                className: "w-full h-9 text-sm border border-border rounded-md px-3 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary",
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "Selecione" }),
                  ESTADOS_BR.map((uf) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: uf, children: uf }, uf))
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Label, { htmlFor: "data", children: [
              "Data ",
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-destructive", children: "*" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "relative", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Calendar, { className: "absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Input,
                {
                  id: "data",
                  type: "date",
                  value: form.data,
                  onChange: (e) => setForm((f) => ({ ...f, data: e.target.value })),
                  className: "pl-9"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Label, { htmlFor: "horario", children: "Hor\xE1rio" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "relative", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Clock, { className: "absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Input,
                {
                  id: "horario",
                  type: "time",
                  value: form.horario,
                  onChange: (e) => setForm((f) => ({ ...f, horario: e.target.value })),
                  className: "pl-9"
                }
              )
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(DialogFooter, { className: "gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "outline", onClick: handleFecharModal, disabled: salvando, children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { onClick: handleSalvar, disabled: salvando, className: "gap-1.5", children: salvando ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" }),
          "Salvando..."
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.Plus, { className: "w-4 h-4" }),
          "Confirmar Visita"
        ] }) })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(AlertDialog, { open: !!confirmDelete, onOpenChange: (open) => {
      if (!open) setConfirmDelete(null);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(AlertDialogContent, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(AlertDialogHeader, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(AlertDialogTitle, { children: "Cancelar visita?" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(AlertDialogDescription, { children: [
          "A visita com ",
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: confirmDelete?.empresa }),
          " marcada para",
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: confirmDelete ? formatDate(confirmDelete.data) : "" }),
          " ser\xE1 removida.",
          confirmDelete?.leadId && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "block mt-2 text-muted-foreground", children: 'O lead voltar\xE1 para a coluna "Cota\xE7\xE3o Enviada" no pipeline.' })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(AlertDialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(AlertDialogCancel, { children: "Voltar" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          AlertDialogAction,
          {
            onClick: handleConfirmDelete,
            className: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
            children: "Sim, cancelar visita"
          }
        )
      ] })
    ] }) })
  ] });
}
export {
  Visitas as default
};
