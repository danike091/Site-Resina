import {
  Alert,
  AlertDescription
} from "./chunk-Z6CPESXR.js";
import {
  require_dist
} from "./chunk-UPDDN5RL.js";
import {
  Card,
  CardContent
} from "./chunk-PHFODL7F.js";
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
  require_jsx_runtime,
  require_lucide_react,
  require_react
} from "./chunk-DRE5VB34.js";
import "./chunk-N4P3GZ6L.js";
import {
  __toESM
} from "./chunk-IWXS4Z3P.js";

// src/pages/Login.tsx
var import_react = __toESM(require_react(), 1);
var import_react_router_dom = __toESM(require_dist(), 1);
var import_lucide_react = __toESM(require_lucide_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function Login() {
  const [username, setUsername] = (0, import_react.useState)("");
  const [password, setPassword] = (0, import_react.useState)("");
  const [error, setError] = (0, import_react.useState)("");
  const [loading, setLoading] = (0, import_react.useState)(false);
  const { login } = useApp();
  const navigate = (0, import_react_router_dom.useNavigate)();
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    await new Promise((r) => setTimeout(r, 600));
    const ok = login(username, password);
    setLoading(false);
    if (ok) {
      navigate("/");
    } else {
      setError("Usu\xE1rio ou senha incorretos. Verifique suas credenciais.");
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-primary/10 blur-3xl" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute -bottom-32 -left-24 w-80 h-80 rounded-full bg-primary/5 blur-3xl" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "w-full max-w-sm relative z-10", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "text-center mb-8", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary mb-4 shadow-lg shadow-primary/25", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-primary-foreground font-bold text-lg", children: "BR" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { className: "text-2xl font-bold text-foreground tracking-tight", children: "BlueResin CRM" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-muted-foreground mt-1 text-sm", children: "Gest\xE3o Comercial de Mat\xE9ria-Prima Pl\xE1stica" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { className: "border-border shadow-xl shadow-foreground/5", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "p-7", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "text-lg font-semibold text-foreground mb-1", children: "Entrar na sua conta" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm text-muted-foreground mb-6", children: "Bem-vindo de volta. Acesse seu painel." }),
        error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, { variant: "destructive", className: "mb-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "h-4 w-4" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: error })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { onSubmit: handleSubmit, className: "space-y-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { htmlFor: "username", className: "text-sm font-medium", children: "Usu\xE1rio" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "relative", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.User, { className: "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                Input,
                {
                  id: "username",
                  type: "text",
                  placeholder: "seu.usuario",
                  value: username,
                  onChange: (e) => setUsername(e.target.value),
                  className: "pl-10",
                  required: true,
                  autoComplete: "username"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { htmlFor: "password", className: "text-sm font-medium", children: "Senha" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "relative", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Lock, { className: "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                Input,
                {
                  id: "password",
                  type: "password",
                  placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022",
                  value: password,
                  onChange: (e) => setPassword(e.target.value),
                  className: "pl-10",
                  required: true,
                  autoComplete: "current-password"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { type: "submit", className: "w-full h-10 mt-2", disabled: loading, children: loading ? "Entrando..." : "Entrar" })
        ] })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-center text-muted-foreground/60 text-xs mt-6", children: "\xA9 2026 BlueResin CRM \xB7 Todos os direitos reservados" })
    ] })
  ] });
}
export {
  Login as default
};
