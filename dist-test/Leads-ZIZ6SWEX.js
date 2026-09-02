import {
  empresasIguais
} from "./chunk-POQ3BZNV.js";
import {
  ScrollArea
} from "./chunk-ZM6JEEHO.js";
import {
  Textarea
} from "./chunk-NJZ6DE5B.js";
import {
  require_dist
} from "./chunk-UPDDN5RL.js";
import {
  Progress
} from "./chunk-GQX5SUQF.js";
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

// src/pages/Leads.tsx
var import_react = __toESM(require_react(), 1);
var import_react_router_dom = __toESM(require_dist(), 1);
var import_lucide_react = __toESM(require_lucide_react(), 1);

// src/lib/antiDumpingIA.ts
function base(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
var SUFIXOS = /* @__PURE__ */ new Set([
  "ltda",
  "limitada",
  "me",
  "epp",
  "eireli",
  "sa",
  "cia",
  "companhia",
  "comercio",
  "industria",
  "industrial"
]);
var CONECTIVOS = /* @__PURE__ */ new Set(["de", "da", "do", "das", "dos", "e", "the", "of", "la", "el"]);
function tokensFortes(s) {
  return base(s).split(" ").filter((t) => t.length >= 3 && !SUFIXOS.has(t) && !CONECTIVOS.has(t));
}
function shortlist(nome, candidatos) {
  const nb = base(nome);
  const cn2 = nb.replace(/\s+/g, "");
  const ts = tokensFortes(nome);
  const out = [];
  for (const c of candidatos) {
    const cb = base(c.nome);
    const cc = cb.replace(/\s+/g, "");
    let hit = false;
    if (nb && cb && nb.length >= 3 && cb.length >= 3 && (nb.includes(cb) || cb.includes(nb))) hit = true;
    if (!hit && cn2 && cc && cn2.length >= 4 && cc.length >= 4 && (cn2.includes(cc) || cc.includes(cn2))) hit = true;
    if (!hit && ts.length) {
      const ct = tokensFortes(c.nome);
      hit = ts.some((t) => ct.includes(t));
    }
    if (hit) {
      out.push(c);
      if (out.length >= 40) break;
    }
  }
  return out;
}
async function verificarDuplicidadeIA(nomeDigitado, candidatos) {
  const nome = (nomeDigitado || "").trim();
  if (nome.length < 3) return { duplicado: false, metodo: "nenhum" };
  const direto = candidatos.find((c) => c.nome && empresasIguais(c.nome, nome));
  if (direto) return { duplicado: true, empresa: direto, metodo: "deterministico" };
  const suspeitos = shortlist(nome, candidatos);
  if (suspeitos.length === 0) return { duplicado: false, metodo: "nenhum" };
  const apiKey = "testkey";
  if (!apiKey) {
    return { duplicado: false, metodo: "nenhum" };
  }
  const lista = suspeitos.map((c, i) => `${i + 1}. "${c.nome}"`).join("\n");
  const prompt = `Voc\xEA \xE9 um especialista em identificar nomes de empresa que se referem \xE0 MESMA empresa, mesmo quando escritos de formas diferentes (abrevia\xE7\xF5es, sufixos jur\xEDdicos como LTDA/ME/S/A/EIRELI, ordem trocada de palavras, erros de digita\xE7\xE3o, nome parcial, ou acr\xE9scimo do ramo de atividade como "embalagens", "pl\xE1sticos", "com\xE9rcio", "ind\xFAstria").

Nome digitado agora: "${nome}"

Empresas j\xE1 registradas:
${lista}

Decida se o nome digitado \xE9 a MESMA empresa que alguma da lista. Seja CONSERVADOR: s\xF3 considere duplicado quando houver evid\xEAncia clara de que \xE9 a mesma empresa (mesma marca/nome distintivo principal). Em caso de d\xFAvida, N\xC3O considere duplicado.

Responda SOMENTE JSON no formato: {"duplicado": true|false, "indice": <n\xFAmero do item da lista ou null>, "confianca": "alta"|"media"|"baixa"}`;
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
        max_tokens: 200
      })
    });
    if (!res.ok) return { duplicado: false, metodo: "ia" };
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(content);
    if (parsed?.duplicado === true && parsed?.confianca === "alta" && typeof parsed?.indice === "number") {
      const idx = parsed.indice - 1;
      const empresa = suspeitos[idx];
      if (empresa) return { duplicado: true, empresa, metodo: "ia" };
    }
    return { duplicado: false, metodo: "ia" };
  } catch {
    return { duplicado: false, metodo: "ia" };
  }
}
function formatarDataRegistro(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }) + " \xE0s " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

// src/pages/Leads.tsx
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function camposFaltandoIdentificacao(lead) {
  const faltando = [];
  const temNome = lead.comprador?.trim();
  const temTelefone = lead.telefone?.trim();
  const temEmail = lead.email?.trim();
  if (!temNome) faltando.push("Nome do comprador");
  if (!temTelefone && !temEmail) faltando.push("Telefone ou e-mail de contato");
  return faltando;
}
function camposFaltandoQualificado(lead) {
  const faltando = [];
  if (!lead.comprador?.trim()) faltando.push("Nome do comprador");
  if (!lead.telefone?.trim()) faltando.push("Telefone");
  if (!lead.cidade?.trim()) faltando.push("Cidade");
  if (!lead.materiais || lead.materiais.length === 0) faltando.push("Materiais que compra");
  if (!lead.volumeEstimado || lead.volumeEstimado <= 0) faltando.push("Volume estimado por m\xEAs");
  if (!lead.condicaoPagamento?.trim()) faltando.push("Condi\xE7\xE3o de pagamento");
  return faltando;
}
function getInicioMes() {
  const agora = /* @__PURE__ */ new Date();
  return new Date(agora.getFullYear(), agora.getMonth(), 1, 0, 0, 0, 0);
}
var COLUMNS = [
  {
    id: "identificacao",
    label: "Identifica\xE7\xE3o",
    color: "bg-blue-200 dark:bg-blue-900",
    bodyColor: "bg-blue-50 dark:bg-blue-950",
    desc: "Comprador identificado com telefone ou e-mail"
  },
  {
    id: "qualificado",
    label: "Qualificado",
    color: "bg-emerald-200 dark:bg-emerald-900",
    bodyColor: "bg-emerald-50 dark:bg-emerald-950",
    desc: "Todos os dados comerciais registrados"
  },
  {
    id: "negociacao",
    label: "Negocia\xE7\xE3o",
    color: "bg-amber-200 dark:bg-amber-900",
    bodyColor: "bg-amber-50 dark:bg-amber-950",
    desc: "Cota\xE7\xE3o enviada ou pre\xE7o em discuss\xE3o"
  },
  {
    id: "negociacao_perdida",
    label: "Negocia\xE7\xE3o Perdida",
    color: "bg-red-200 dark:bg-red-900",
    bodyColor: "bg-red-50 dark:bg-red-950",
    desc: "Volta para Qualificado automaticamente ap\xF3s 3 dias"
  }
];
var MATERIAIS = ["LINEAR", "CONVENCIONAL", "METALOCENO", "INDUSTRIAL", "ALTA", "CRISTAL", "LEITOSO", "COLORIDO", "EVA", "PP", "STRETCH", "PIGMENTO", "CANELA"];
var ESTADOS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
var emptyLead = {
  empresa: "",
  cidade: "",
  estado: "SP",
  comprador: "",
  telefone: "",
  email: "",
  condicaoPagamento: "",
  materiais: [],
  volumeEstimado: 0,
  clienteNovo: true,
  analiseCredito: "nao",
  observacoes: "",
  ultimoContato: "",
  proximaAcao: "",
  dataRetorno: "",
  responsavelId: "",
  status: "identificacao",
  emailEnviado: false,
  qualificado: false,
  vendaFechada: false,
  motivoPerda: "",
  marcadoX: false,
  motivoMarcacaoX: ""
};
function Leads() {
  const navigate = (0, import_react_router_dom.useNavigate)();
  const location = (0, import_react_router_dom.useLocation)();
  const {
    currentUser,
    data,
    addLead,
    updateLead,
    deleteLead,
    metaQualificadosSemana,
    updateMetaQualificadosSemana
  } = useApp();
  const prospeccaoParaRemover = (0, import_react.useRef)(null);
  const [formOpen, setFormOpen] = (0, import_react.useState)(false);
  const [detailOpen, setDetailOpen] = (0, import_react.useState)(false);
  const [editMetaSemanalOpen, setEditMetaSemanalOpen] = (0, import_react.useState)(false);
  const [novaMetaSemanal, setNovaMetaSemanal] = (0, import_react.useState)(metaQualificadosSemana);
  const [selectedLead, setSelectedLead] = (0, import_react.useState)(null);
  const [isEditing, setIsEditing] = (0, import_react.useState)(false);
  const [form, setForm] = (0, import_react.useState)(emptyLead);
  const [dragId, setDragId] = (0, import_react.useState)(null);
  const [filterVendedor, setFilterVendedor] = (0, import_react.useState)("");
  const [searchEmpresa, setSearchEmpresa] = (0, import_react.useState)("");
  const [filterMaterial, setFilterMaterial] = (0, import_react.useState)("");
  const [filterCidade, setFilterCidade] = (0, import_react.useState)("");
  const [bloqueioOpen, setBloqueioOpen] = (0, import_react.useState)(false);
  const [camposFaltando, setCamposFaltando] = (0, import_react.useState)([]);
  const [leadBloqueado, setLeadBloqueado] = (0, import_react.useState)(null);
  const [tituloBloqueio, setTituloBloqueio] = (0, import_react.useState)("");
  const [motivoPerdaOpen, setMotivoPerdaOpen] = (0, import_react.useState)(false);
  const [leadPerda, setLeadPerda] = (0, import_react.useState)(null);
  const [textoMotivo, setTextoMotivo] = (0, import_react.useState)("");
  const [transferMode, setTransferMode] = (0, import_react.useState)(false);
  const [selectedLeadIds, setSelectedLeadIds] = (0, import_react.useState)(/* @__PURE__ */ new Set());
  const [transferTargetId, setTransferTargetId] = (0, import_react.useState)("");
  const [transferConfirmOpen, setTransferConfirmOpen] = (0, import_react.useState)(false);
  const [marcacaoOpen, setMarcacaoOpen] = (0, import_react.useState)(false);
  const [leadMarcacao, setLeadMarcacao] = (0, import_react.useState)(null);
  const [textoMarcacao, setTextoMarcacao] = (0, import_react.useState)("");
  const [visualizarMarcacaoOpen, setVisualizarMarcacaoOpen] = (0, import_react.useState)(false);
  const [painelXOculto, setPainelXOculto] = (0, import_react.useState)(false);
  const [prospeccaoEmpresas, setProspeccaoEmpresas] = (0, import_react.useState)([]);
  const [dumpStatus, setDumpStatus] = (0, import_react.useState)("idle");
  const [dumpEmpresa, setDumpEmpresa] = (0, import_react.useState)(null);
  const [dumpMetodo, setDumpMetodo] = (0, import_react.useState)("nenhum");
  const isAdmin = currentUser?.role === "gestor";
  const empresasComVendaMes = (() => {
    const now = /* @__PURE__ */ new Date();
    const mes = now.getMonth() + 1;
    const ano = now.getFullYear();
    const set = /* @__PURE__ */ new Set();
    data.vendas.forEach((v) => {
      if (!v.dataEmissao) return;
      const partes = v.dataEmissao.split("T")[0].split("-").map(Number);
      if (partes[0] === ano && partes[1] === mes) {
        set.add(v.clienteNome.trim().toLowerCase());
      }
    });
    return set;
  })();
  (0, import_react.useEffect)(() => {
    const hoje = /* @__PURE__ */ new Date();
    hoje.setHours(0, 0, 0, 0);
    data.leads.forEach((lead) => {
      if (lead.status !== "negociacao_perdida") return;
      if (!lead.atualizadoEm) return;
      const partes = lead.atualizadoEm.split("T")[0].split("-").map(Number);
      const atualizadoEm = new Date(partes[0], partes[1] - 1, partes[2]);
      const dias = Math.floor((hoje.getTime() - atualizadoEm.getTime()) / (1e3 * 60 * 60 * 24));
      if (dias >= 3) {
        updateLead(lead.id, { status: "qualificado" });
      }
    });
  }, []);
  (0, import_react.useEffect)(() => {
    const estado = location.state;
    if (estado?.prospeccao) {
      const p = estado.prospeccao;
      prospeccaoParaRemover.current = p.id;
      const obs = [p.cnpj && `CNPJ: ${p.cnpj}`, p.site && `Site: ${p.site}`].filter(Boolean).join(" | ");
      setForm({
        ...emptyLead,
        empresa: p.nomeEmpresa,
        telefone: p.telefone,
        observacoes: obs,
        responsavelId: currentUser?.id || ""
      });
      setIsEditing(false);
      setSelectedLead(null);
      setFormOpen(true);
      toast.info("Progredendo para Lead", {
        description: `Ao salvar, "${p.nomeEmpresa}" sai da prospec\xE7\xE3o e passa a existir apenas aqui nos Leads.`
      });
      navigate("/leads", { replace: true, state: {} });
    }
  }, []);
  (0, import_react.useEffect)(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: rows } = await supabase.from("prospeccao_empresas").select("id, nome_empresa, usuario_id, criado_em");
        if (cancelled || !rows) return;
        setProspeccaoEmpresas(rows.map((r) => ({
          id: r.id,
          origem: "prospec\xE7\xE3o",
          nome: r.nome_empresa,
          registradoPorId: r.usuario_id,
          criadoEm: r.criado_em
        })));
      } catch {
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  const candidatosDumping = (0, import_react.useMemo)(() => {
    const leadsC = data.leads.map((l) => ({
      id: l.id,
      origem: "lead",
      nome: l.empresa,
      registradoPorId: l.responsavelId,
      criadoEm: l.criadoEm
    }));
    const clientesC = data.clientes.map((c) => ({
      id: c.id,
      origem: "cliente",
      nome: c.empresa,
      registradoPorId: c.responsavelId,
      criadoEm: c.criadoEm
    }));
    return [...leadsC, ...clientesC, ...prospeccaoEmpresas];
  }, [data.leads, data.clientes, prospeccaoEmpresas]);
  const nomeUsuario = (id) => data.users.find((u) => u.id === id)?.name || "outro vendedor";
  const origemLabel = (o) => o === "lead" ? "Lead" : o === "cliente" ? "Cliente" : "Prospec\xE7\xE3o";
  (0, import_react.useEffect)(() => {
    if (isEditing) {
      setDumpStatus("idle");
      setDumpEmpresa(null);
      return;
    }
    const nome = form.empresa.trim();
    if (nome.length < 3) {
      setDumpStatus("idle");
      setDumpEmpresa(null);
      return;
    }
    const excluirId = prospeccaoParaRemover.current;
    const lista = excluirId ? candidatosDumping.filter((c) => !(c.origem === "prospec\xE7\xE3o" && c.id === excluirId)) : candidatosDumping;
    setDumpStatus("checking");
    setDumpEmpresa(null);
    setDumpMetodo("nenhum");
    let cancelled = false;
    const t = setTimeout(async () => {
      const res = await verificarDuplicidadeIA(nome, lista);
      if (cancelled) return;
      if (res.duplicado && res.empresa) {
        setDumpStatus("bloqueado");
        setDumpEmpresa(res.empresa);
        setDumpMetodo(res.metodo);
      } else {
        setDumpStatus("livre");
      }
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [form.empresa, isEditing, candidatosDumping]);
  const cidadesDisponiveis = Array.from(
    new Set(data.leads.map((l) => l.cidade?.trim()).filter(Boolean))
  ).sort();
  const myLeads = data.leads.filter((l) => {
    if (isAdmin) {
      if (filterVendedor && l.responsavelId !== filterVendedor) return false;
    } else {
      if (l.responsavelId !== currentUser?.id) return false;
    }
    if (searchEmpresa.trim() && !l.empresa.toLowerCase().includes(searchEmpresa.toLowerCase())) return false;
    if (filterMaterial && !l.materiais.includes(filterMaterial)) return false;
    if (filterCidade && l.cidade?.trim().toLowerCase() !== filterCidade.toLowerCase()) return false;
    return true;
  });
  const leadsMarcadosX = data.leads.filter((l) => l.marcadoX).filter((l) => {
    if (searchEmpresa.trim() && !l.empresa.toLowerCase().includes(searchEmpresa.toLowerCase())) return false;
    if (filterMaterial && !l.materiais.includes(filterMaterial)) return false;
    if (filterCidade && l.cidade?.trim().toLowerCase() !== filterCidade.toLowerCase()) return false;
    return true;
  }).sort((a, b) => a.atualizadoEm < b.atualizadoEm ? 1 : -1);
  const inicioMes = getInicioMes();
  const progressUserId = filterVendedor || (!isAdmin ? currentUser?.id || "" : "");
  const progressUserName = filterVendedor ? data.users.find((u) => u.id === filterVendedor)?.name.split(" ")[0] || "" : !isAdmin ? currentUser?.name?.split(" ")[0] || "" : "";
  const qualificadosMes = data.leads.filter((l) => {
    if (!l.qualificado) return false;
    if (progressUserId && l.responsavelId !== progressUserId) return false;
    if (!l.atualizadoEm) return false;
    const partes = l.atualizadoEm.split("T")[0].split("-").map(Number);
    const atualizadoEm = new Date(partes[0], partes[1] - 1, partes[2]);
    return atualizadoEm >= inicioMes;
  }).length;
  const progressPct = Math.min(100, Math.round(qualificadosMes / metaQualificadosSemana * 100));
  const openNew = () => {
    prospeccaoParaRemover.current = null;
    setForm({ ...emptyLead, responsavelId: currentUser?.id || "" });
    setIsEditing(false);
    setFormOpen(true);
  };
  const openEdit = (lead) => {
    prospeccaoParaRemover.current = null;
    setForm({ ...lead });
    setSelectedLead(lead);
    setIsEditing(true);
    setFormOpen(true);
    setDetailOpen(false);
  };
  const cancelarForm = () => {
    prospeccaoParaRemover.current = null;
    setFormOpen(false);
  };
  const dumpBloqueado = !isEditing && (dumpStatus === "bloqueado" || dumpStatus === "checking");
  const handleSave = async () => {
    if (dumpBloqueado) {
      toast.error("Empresa duplicada \u2014 registro bloqueado", {
        description: dumpEmpresa ? `J\xE1 registrada como ${dumpEmpresa.origem} por ${nomeUsuario(dumpEmpresa.registradoPorId)}${dumpMetodo === "ia" ? " (identificado pela IA)" : ""}` : void 0
      });
      return;
    }
    if (isEditing && selectedLead) {
      const statusMudou = form.status !== selectedLead.status;
      if (statusMudou) {
        const { status: _s, ...restForm } = form;
        updateLead(selectedLead.id, restForm);
        setFormOpen(false);
        setTimeout(() => handleDropById(selectedLead.id, form.status), 100);
      } else {
        updateLead(selectedLead.id, form);
        setFormOpen(false);
      }
    } else {
      const novoLead = await addLead(form);
      setFormOpen(false);
      if (novoLead && prospeccaoParaRemover.current) {
        const id = prospeccaoParaRemover.current;
        prospeccaoParaRemover.current = null;
        try {
          await supabase.from("prospeccao_progressoes").insert({
            usuario_id: novoLead.responsavelId || "",
            nome_empresa: novoLead.empresa,
            lead_id: novoLead.id
          });
          await supabase.from("prospeccao_empresas").delete().eq("id", id);
          toast.success("Empresa progredida para Lead!", {
            description: "Ela saiu da prospec\xE7\xE3o e agora existe apenas na categoria Leads."
          });
        } catch {
        }
      }
    }
  };
  const handleDragStart = (id) => setDragId(id);
  const handleDropById = (id, status) => {
    const lead = data.leads.find((l) => l.id === id);
    if (!lead) return;
    if (status === "negociacao" || status === "negociacao_perdida") {
      updateLead(id, { status });
      setDragId(null);
      return;
    }
    if (status === "identificacao") {
      const faltando = camposFaltandoIdentificacao(lead);
      if (faltando.length > 0) {
        setCamposFaltando(faltando);
        setLeadBloqueado(lead);
        setTituloBloqueio("Identifica\xE7\xE3o incompleta");
        setBloqueioOpen(true);
        setDragId(null);
        return;
      }
      updateLead(id, { status: "identificacao" });
      setDragId(null);
      return;
    }
    if (status === "qualificado") {
      const faltando = camposFaltandoQualificado(lead);
      if (faltando.length > 0) {
        setCamposFaltando(faltando);
        setLeadBloqueado(lead);
        setTituloBloqueio("Dados incompletos para Qualificado");
        setBloqueioOpen(true);
        setDragId(null);
        return;
      }
      const jaEraQualificado = lead.qualificado === true;
      updateLead(id, { status: "qualificado", qualificado: true }, !jaEraQualificado);
      setDragId(null);
      return;
    }
    updateLead(id, { status });
    setDragId(null);
  };
  const handleDrop = (status) => {
    if (!dragId) return;
    handleDropById(dragId, status);
  };
  const toggleMaterial = (m) => {
    setForm((f) => ({
      ...f,
      materiais: f.materiais.includes(m) ? f.materiais.filter((x) => x !== m) : [...f.materiais, m]
    }));
  };
  const vendedoresTransfer = data.users.filter(
    (u) => (u.role === "vendedor" || u.role === "gestor") && u.id !== currentUser?.id
  );
  const toggleSelectLead = (id) => {
    setSelectedLeadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const entrarTransferMode = () => {
    setTransferMode(true);
    setSelectedLeadIds(/* @__PURE__ */ new Set());
    setTransferTargetId("");
  };
  const sairTransferMode = () => {
    setTransferMode(false);
    setSelectedLeadIds(/* @__PURE__ */ new Set());
    setTransferTargetId("");
    setTransferConfirmOpen(false);
  };
  const destinoTransfer = data.users.find((u) => u.id === transferTargetId);
  const abrirConfirmTransfer = () => {
    if (selectedLeadIds.size === 0) {
      toast.error("Selecione ao menos um lead para transferir.");
      return;
    }
    if (!transferTargetId) {
      toast.error("Escolha o vendedor que vai receber os leads.");
      return;
    }
    setTransferConfirmOpen(true);
  };
  const confirmarTransferencia = () => {
    if (!transferTargetId || selectedLeadIds.size === 0) return;
    const ids = Array.from(selectedLeadIds);
    ids.forEach((id) => updateLead(id, { responsavelId: transferTargetId }));
    toast.success(
      `${ids.length} lead${ids.length !== 1 ? "s" : ""} transferido${ids.length !== 1 ? "s" : ""} para ${destinoTransfer?.name || "o vendedor"}.`,
      { description: "Eles sa\xEDram do seu pipeline e agora aparecem s\xF3 para quem recebeu." }
    );
    sairTransferMode();
  };
  const abrirMarcacao = (lead) => {
    setLeadMarcacao(lead);
    setTextoMarcacao("");
    setMarcacaoOpen(true);
  };
  const salvarMarcacao = () => {
    if (!leadMarcacao || !textoMarcacao.trim()) return;
    updateLead(leadMarcacao.id, { marcadoX: true, motivoMarcacaoX: textoMarcacao.trim() });
    toast.success("Lead marcado em vermelho.", {
      description: "Toque no card vermelho para ler o motivo da marca\xE7\xE3o."
    });
    setMarcacaoOpen(false);
    setLeadMarcacao(null);
    setTextoMarcacao("");
  };
  const removerMarcacao = () => {
    if (!leadMarcacao) return;
    updateLead(leadMarcacao.id, { marcadoX: false, motivoMarcacaoX: "" });
    toast.success("Marca\xE7\xE3o removida.");
    setVisualizarMarcacaoOpen(false);
    setLeadMarcacao(null);
  };
  const statusColor = {
    novo_lead: "bg-muted text-muted-foreground",
    identificacao: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    qualificado: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
    negociacao: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    negociacao_perdida: "bg-destructive/20 text-destructive"
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col h-full", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "px-6 py-4 border-b border-border bg-card shrink-0 space-y-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { className: "text-xl font-bold text-foreground", children: "Leads" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-muted-foreground text-xs mt-0.5", children: [
            myLeads.filter((l) => !l.marcadoX).length,
            " leads no pipeline"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            Button,
            {
              size: "sm",
              variant: transferMode ? "default" : "outline",
              onClick: () => transferMode ? sairTransferMode() : entrarTransferMode(),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowLeftRight, { className: "w-4 h-4 mr-1.5" }),
                " Transferir"
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { size: "sm", onClick: openNew, disabled: transferMode, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { className: "w-4 h-4 mr-1.5" }),
            " Novo Lead"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "relative flex-1 min-w-40 max-w-64", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Search, { className: "absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Input,
            {
              placeholder: "Pesquisar empresa...",
              value: searchEmpresa,
              onChange: (e) => setSearchEmpresa(e.target.value),
              className: "h-8 pl-8 text-xs"
            }
          ),
          searchEmpresa && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: () => setSearchEmpresa(""), className: "absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-3 h-3" }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: filterMaterial || "all", onValueChange: (v) => setFilterMaterial(v === "all" ? "" : v), children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectTrigger, { className: "h-8 w-44 text-xs", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Filter, { className: "w-3 h-3 mr-1 shrink-0" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Todos os materiais" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "all", children: "Todos os materiais" }),
            MATERIAIS.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: m, children: m }, m))
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: filterCidade || "all", onValueChange: (v) => setFilterCidade(v === "all" ? "" : v), children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectTrigger, { className: "h-8 w-44 text-xs", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { className: "w-3 h-3 mr-1 shrink-0" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Todas as cidades" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "all", children: "Todas as cidades" }),
            cidadesDisponiveis.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: c, children: c }, c))
          ] })
        ] }),
        isAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: filterVendedor || "all", onValueChange: (v) => setFilterVendedor(v === "all" ? "" : v), children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectTrigger, { className: "h-8 w-48 text-xs", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.User, { className: "w-3 h-3 mr-1 shrink-0" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Todos os vendedores" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "all", children: "Todos os vendedores" }),
            data.users.filter((u) => u.role === "vendedor" || u.role === "gestor").map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: u.id, children: u.name }, u.id))
          ] })
        ] }),
        (searchEmpresa || filterMaterial || filterVendedor || filterCidade) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            onClick: () => {
              setSearchEmpresa("");
              setFilterMaterial("");
              setFilterVendedor("");
              setFilterCidade("");
            },
            className: "flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg border border-border hover:bg-muted",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-3 h-3" }),
              " Limpar filtros"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "bg-muted/40 rounded-lg px-4 py-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between mb-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1.5 text-xs text-muted-foreground", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ShieldCheck, { className: "w-3.5 h-3.5 text-emerald-500" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
              "Meta mensal de qualificados",
              progressUserName ? ` \u2014 ${progressUserName}` : isAdmin && !filterVendedor ? " \u2014 Escrit\xF3rio" : ""
            ] }),
            isAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                onClick: () => {
                  setNovaMetaSemanal(metaQualificadosSemana);
                  setEditMetaSemanalOpen(true);
                },
                className: "ml-1 p-0.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground",
                title: "Editar meta mensal",
                children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Settings2, { className: "w-3 h-3" })
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: cn(
            "text-xs font-semibold",
            progressPct >= 100 ? "text-emerald-600" : progressPct >= 60 ? "text-primary" : "text-muted-foreground"
          ), children: [
            qualificadosMes,
            " / ",
            metaQualificadosSemana,
            progressPct >= 100 && " \u2713"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, { value: progressPct, className: "h-2" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground mt-1.5", children: progressPct >= 100 ? "Meta mensal de qualificados atingida! Parab\xE9ns!" : `Faltam ${metaQualificadosSemana - qualificadosMes} qualificado${metaQualificadosSemana - qualificadosMes !== 1 ? "s" : ""} para bater a meta deste m\xEAs` })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex-1 overflow-x-auto overflow-y-auto", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex gap-3 p-4", style: { minWidth: `${COLUMNS.length * 240}px`, minHeight: "100%" }, children: [
      COLUMNS.map((col) => {
        const colLeads = myLeads.filter((l) => l.status === col.id && !l.marcadoX).sort((a, b) => {
          const aVenda = empresasComVendaMes.has(a.empresa.trim().toLowerCase()) ? 1 : 0;
          const bVenda = empresasComVendaMes.has(b.empresa.trim().toLowerCase()) ? 1 : 0;
          return bVenda - aVenda;
        });
        const totalKgColuna = colLeads.reduce((s, l) => s + (l.volumeEstimado || 0), 0);
        const totalToneladas = (totalKgColuna / 1e3).toFixed(1);
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "div",
          {
            className: "flex flex-col w-56 shrink-0",
            onDragOver: (e) => e.preventDefault(),
            onDrop: () => handleDrop(col.id),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: cn("px-3 py-2 rounded-t-lg", col.color), children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1.5 min-w-0", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs font-semibold text-foreground truncate", children: col.label }),
                    totalKgColuna > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "text-xs text-primary font-bold shrink-0", children: [
                      totalToneladas,
                      "t"
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs bg-background/60 rounded-full px-1.5 py-0.5 font-bold shrink-0 ml-1", children: colLeads.length })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground mt-0.5 leading-tight", children: col.desc })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("flex-1 rounded-b-lg p-2 space-y-2 min-h-24", col.bodyColor), children: colLeads.map((lead) => {
                const followUpAtrasado = lead.dataRetorno ? /* @__PURE__ */ new Date(lead.dataRetorno + "T00:00:00") < new Date((/* @__PURE__ */ new Date()).toDateString()) : false;
                const isNegociacao = col.id === "negociacao";
                const isVendaFechada = empresasComVendaMes.has(lead.empresa.trim().toLowerCase());
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "div",
                  {
                    draggable: !transferMode && !lead.marcadoX,
                    onDragStart: () => handleDragStart(lead.id),
                    className: cn(
                      "group rounded-lg p-3 cursor-pointer hover:shadow-md transition-all border select-none relative",
                      lead.marcadoX ? "bg-red-500 dark:bg-red-700 border-red-700 dark:border-red-800" : isVendaFechada ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-400 dark:border-emerald-600" : followUpAtrasado ? "bg-card border-amber-400 dark:border-amber-500" : "bg-card border-border",
                      transferMode && selectedLeadIds.has(lead.id) && "ring-2 ring-primary border-primary"
                    ),
                    onClick: () => {
                      if (transferMode) {
                        toggleSelectLead(lead.id);
                        return;
                      }
                      if (lead.marcadoX) {
                        setLeadMarcacao(lead);
                        setVisualizarMarcacaoOpen(true);
                        return;
                      }
                      setSelectedLead(lead);
                      setDetailOpen(true);
                    },
                    children: [
                      transferMode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                        "button",
                        {
                          onClick: (e) => {
                            e.stopPropagation();
                            toggleSelectLead(lead.id);
                          },
                          className: cn(
                            "absolute top-2 left-2 z-10 rounded transition-colors",
                            selectedLeadIds.has(lead.id) ? "text-primary" : "text-muted-foreground/60 hover:text-foreground"
                          ),
                          title: selectedLeadIds.has(lead.id) ? "Selecionado" : "Selecionar",
                          children: selectedLeadIds.has(lead.id) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckSquare, { className: "w-5 h-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Square, { className: "w-5 h-5" })
                        }
                      ),
                      isVendaFechada && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                        "span",
                        {
                          className: "absolute top-2 right-2 text-base leading-none select-none pointer-events-none",
                          title: "Venda fechada!",
                          children: "\u{1F3C6}"
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: cn("flex items-start justify-between gap-1", transferMode && "pl-7"), children: [
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: cn(
                          "text-xs font-semibold truncate",
                          lead.marcadoX ? "text-white pr-5" : isVendaFechada ? "text-emerald-700 dark:text-emerald-300 pr-5" : "text-foreground"
                        ), children: lead.empresa }),
                        !lead.marcadoX && !isVendaFechada && followUpAtrasado && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertTriangle, { className: "w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" })
                      ] }),
                      lead.comprador && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: cn(
                        "text-xs mt-0.5 flex items-center gap-1",
                        lead.marcadoX ? "text-red-50" : "text-muted-foreground"
                      ), children: [
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.User, { className: "w-3 h-3" }),
                        lead.comprador
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: cn(
                        "text-xs flex items-center gap-1 mt-0.5",
                        lead.marcadoX ? "text-red-50" : "text-muted-foreground"
                      ), children: [
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { className: "w-3 h-3" }),
                        lead.cidade,
                        "/",
                        lead.estado
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-1 mt-1.5", children: [
                        lead.materiais.slice(0, 2).map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn(
                          "text-xs px-1.5 py-0.5 rounded",
                          lead.marcadoX ? "bg-red-700/60 text-white" : "bg-primary/10 text-primary"
                        ), children: m }, m)),
                        lead.materiais.length > 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: cn("text-xs", lead.marcadoX ? "text-red-50" : "text-muted-foreground"), children: [
                          "+",
                          lead.materiais.length - 2
                        ] })
                      ] }),
                      lead.qualificado && lead.status !== "qualificado" && !lead.marcadoX && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-1.5", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-medium", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ShieldCheck, { className: "w-3 h-3" }),
                        " Qualificado"
                      ] }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between mt-2", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: cn("text-xs", lead.marcadoX ? "text-red-50" : "text-muted-foreground"), children: lead.atualizadoEm }),
                        lead.volumeEstimado > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: cn("text-xs font-medium", lead.marcadoX ? "text-white" : "text-primary"), children: [
                          (lead.volumeEstimado / 1e3).toFixed(1),
                          "t"
                        ] })
                      ] }),
                      !transferMode && (!isNegociacao || lead.marcadoX) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                        "button",
                        {
                          onClick: (e) => {
                            e.stopPropagation();
                            if (lead.marcadoX) {
                              setLeadMarcacao(lead);
                              setVisualizarMarcacaoOpen(true);
                            } else {
                              abrirMarcacao(lead);
                            }
                          },
                          className: cn(
                            "w-full flex items-center justify-center gap-1 mt-2 py-1.5 rounded-lg border text-xs font-medium transition-all",
                            lead.marcadoX ? "border-white/40 bg-white/15 text-white hover:bg-white/25" : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground opacity-0 group-hover:opacity-100 focus:opacity-100"
                          ),
                          title: lead.marcadoX ? "Ver motivo da marca\xE7\xE3o" : "Marcar com X",
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-3.5 h-3.5" }),
                            lead.marcadoX ? "Ver motivo" : "Marcar com X"
                          ]
                        }
                      ),
                      isNegociacao && !transferMode && !lead.marcadoX && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex gap-2 mt-2", onClick: (e) => e.stopPropagation(), children: [
                        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                          "button",
                          {
                            className: "flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors",
                            title: "Negocia\xE7\xE3o perdida",
                            onClick: () => {
                              setLeadPerda(lead);
                              setTextoMotivo("");
                              setMotivoPerdaOpen(true);
                            },
                            children: [
                              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.XCircle, { className: "w-3.5 h-3.5" }),
                              "Perdemos"
                            ]
                          }
                        ),
                        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                          "button",
                          {
                            className: "flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors",
                            title: "Venda fechada \u2014 registrar",
                            onClick: () => {
                              navigate("/vendas", {
                                state: { openForm: true, leadId: lead.id, empresa: lead.empresa, condicaoPagamento: lead.condicaoPagamento }
                              });
                            },
                            children: [
                              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckCircle2, { className: "w-3.5 h-3.5" }),
                              "Fechamos!"
                            ]
                          }
                        )
                      ] }),
                      col.id === "negociacao_perdida" && lead.atualizadoEm && (() => {
                        const partes = lead.atualizadoEm.split("T")[0].split("-").map(Number);
                        const atualizadoEm = new Date(partes[0], partes[1] - 1, partes[2]);
                        const hoje = /* @__PURE__ */ new Date();
                        hoje.setHours(0, 0, 0, 0);
                        const dias = Math.floor((hoje.getTime() - atualizadoEm.getTime()) / (1e3 * 60 * 60 * 24));
                        const restam = Math.max(0, 3 - dias);
                        return restam > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mt-1.5 text-xs text-red-600 dark:text-red-400 font-medium", children: [
                          "Volta para Qualificado em ",
                          restam,
                          " dia",
                          restam !== 1 ? "s" : ""
                        ] }) : null;
                      })()
                    ]
                  },
                  lead.id
                );
              }) })
            ]
          },
          col.id
        );
      }),
      painelXOculto ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-col shrink-0 w-12", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          onClick: () => setPainelXOculto(false),
          title: "Mostrar painel de marcados com X",
          className: "flex flex-col items-center justify-center gap-2 w-12 h-full rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors text-red-600 dark:text-red-300 py-3",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ChevronRight, { className: "w-4 h-4 rotate-180" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-4 h-4" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs font-bold bg-red-500 text-white rounded-full px-1.5 py-0.5", children: leadsMarcadosX.length })
          ]
        }
      ) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col w-60 shrink-0", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "px-3 py-2 rounded-t-lg bg-red-50 dark:bg-red-950/50 border border-b-0 border-red-300 dark:border-red-800", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1.5 min-w-0", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs font-semibold text-red-700 dark:text-red-300 truncate", children: "Marcados com X" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1 shrink-0 ml-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs bg-red-500 text-white rounded-full px-1.5 py-0.5 font-bold", children: leadsMarcadosX.length }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  onClick: () => setPainelXOculto(true),
                  title: "Ocultar painel",
                  className: "flex items-center justify-center w-5 h-5 rounded bg-red-100 dark:bg-red-900/40 hover:bg-red-200 dark:hover:bg-red-800/60 text-red-600 dark:text-red-300 transition-colors",
                  children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.EyeOff, { className: "w-3 h-3" })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-red-600/80 dark:text-red-400/80 mt-0.5 leading-tight", children: "Marcados por todos os vendedores" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex-1 rounded-b-lg p-2 space-y-2 min-h-24 bg-red-50/40 dark:bg-red-950/20 border border-t-0 border-red-300 dark:border-red-800", children: leadsMarcadosX.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col items-center justify-center h-full text-center py-8 px-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-6 h-6 text-red-300 dark:text-red-800 mb-2" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Nenhum lead marcado com X ainda." })
        ] }) : leadsMarcadosX.map((lead) => {
          const vendedor = data.users.find((u) => u.id === lead.responsavelId)?.name.split(" ")[0] || "\u2014";
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "div",
            {
              onClick: () => {
                setLeadMarcacao(lead);
                setVisualizarMarcacaoOpen(true);
              },
              className: "group rounded-lg p-3 bg-card border border-red-300 dark:border-red-800/80 cursor-pointer hover:border-red-400 dark:hover:border-red-600 hover:shadow-sm transition-all select-none",
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-start justify-between gap-1.5", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs font-semibold text-foreground truncate", children: lead.empresa }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" })
                ] }),
                lead.comprador && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-muted-foreground mt-0.5 flex items-center gap-1", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.User, { className: "w-3 h-3" }),
                  lead.comprador
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-muted-foreground flex items-center gap-1 mt-0.5", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { className: "w-3 h-3" }),
                  lead.cidade,
                  "/",
                  lead.estado
                ] }),
                lead.materiais.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-1 mt-1.5", children: [
                  lead.materiais.slice(0, 2).map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300", children: m }, m)),
                  lead.materiais.length > 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "text-xs text-red-600 dark:text-red-400", children: [
                    "+",
                    lead.materiais.length - 2
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between mt-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "text-xs text-muted-foreground", children: [
                    "Marcado por ",
                    vendedor
                  ] }),
                  lead.volumeEstimado > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "text-xs text-red-600 dark:text-red-400 font-medium", children: [
                    (lead.volumeEstimado / 1e3).toFixed(1),
                    "t"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "button",
                  {
                    onClick: (e) => {
                      e.stopPropagation();
                      setLeadMarcacao(lead);
                      setVisualizarMarcacaoOpen(true);
                    },
                    className: "w-full flex items-center justify-center gap-1 mt-2 py-1.5 rounded-lg border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60 text-xs font-medium transition-all",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { className: "w-3.5 h-3.5" }),
                      " Ver motivo"
                    ]
                  }
                )
              ]
            },
            lead.id
          );
        }) })
      ] })
    ] }) }),
    transferMode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "shrink-0 border-t border-border bg-card px-4 py-3 flex flex-wrap items-center gap-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 text-sm", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckSquare, { className: "w-4 h-4 text-primary" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "font-medium", children: [
          selectedLeadIds.size,
          " lead",
          selectedLeadIds.size !== 1 ? "s" : "",
          " selecionado",
          selectedLeadIds.size !== 1 ? "s" : ""
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap items-center gap-2 ml-auto", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs text-muted-foreground hidden sm:inline", children: "Transferir para:" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: transferTargetId || "none", onValueChange: (v) => setTransferTargetId(v === "none" ? "" : v), children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { className: "h-9 w-56 text-sm", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Selecionar vendedor" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "none", children: "Selecionar vendedor" }),
            vendedoresTransfer.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: u.id, children: u.name }, u.id))
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { size: "sm", onClick: abrirConfirmTransfer, disabled: selectedLeadIds.size === 0 || !transferTargetId, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowLeftRight, { className: "w-4 h-4 mr-1.5" }),
          " Transferir"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { size: "sm", variant: "outline", onClick: sairTransferMode, children: "Cancelar" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: transferConfirmOpen, onOpenChange: setTransferConfirmOpen, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-sm", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowLeftRight, { className: "w-5 h-5 text-primary" }),
        "Confirmar transfer\xEAncia"
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-2 text-sm", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-muted-foreground", children: [
          "Transferir ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { className: "text-foreground", children: selectedLeadIds.size }),
          " lead",
          selectedLeadIds.size !== 1 ? "s" : "",
          " para",
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { className: "text-foreground", children: destinoTransfer?.name || "\u2014" }),
          "?"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Eles sair\xE3o do seu pipeline e passar\xE3o a aparecer apenas para o vendedor escolhido." })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { className: "gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: () => setTransferConfirmOpen(false), children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { onClick: confirmarTransferencia, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowLeftRight, { className: "w-4 h-4 mr-1.5" }),
          " Confirmar"
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: marcacaoOpen, onOpenChange: (open) => {
      if (!open) setMarcacaoOpen(false);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-sm", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-5 h-5 text-red-500" }),
        "Marcar lead com X"
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-3 py-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-sm text-muted-foreground", children: [
          "Por que voc\xEA est\xE1 marcando ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { className: "text-foreground", children: leadMarcacao?.empresa }),
          " com X? O card ficar\xE1 vermelho e o motivo aparece ao clicar nele."
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Textarea,
          {
            placeholder: "Ex: Cliente parou de responder, sem interesse, dados incorretos, fora do perfil...",
            value: textoMarcacao,
            onChange: (e) => setTextoMarcacao(e.target.value),
            rows: 4,
            className: "resize-none",
            autoFocus: true
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { className: "gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: () => setMarcacaoOpen(false), children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          Button,
          {
            variant: "destructive",
            disabled: !textoMarcacao.trim(),
            onClick: salvarMarcacao,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-4 h-4 mr-1.5" }),
              "Marcar com X"
            ]
          }
        )
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: visualizarMarcacaoOpen, onOpenChange: setVisualizarMarcacaoOpen, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-sm", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertTriangle, { className: "w-5 h-5 text-red-500" }),
        leadMarcacao?.empresa
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-muted-foreground flex items-center gap-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { className: "w-3.5 h-3.5" }),
          " Motivo da marca\xE7\xE3o"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 rounded-lg p-3 whitespace-pre-wrap", children: leadMarcacao?.motivoMarcacaoX || "\u2014" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { className: "gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: () => setVisualizarMarcacaoOpen(false), children: "Fechar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { onClick: () => {
          setVisualizarMarcacaoOpen(false);
          if (leadMarcacao) {
            setSelectedLead(leadMarcacao);
            setDetailOpen(true);
          }
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit, { className: "w-4 h-4 mr-1.5" }),
          " Ver detalhes"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { variant: "destructive", onClick: removerMarcacao, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-4 h-4 mr-1.5" }),
          " Remover marca\xE7\xE3o"
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: detailOpen, onOpenChange: setDetailOpen, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-lg", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building2, { className: "w-5 h-5 text-primary" }),
        selectedLead?.empresa
      ] }) }),
      selectedLead && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, { className: "max-h-[60vh]", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-4 pr-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("inline-flex items-center px-3 py-1 rounded-full text-xs font-medium", statusColor[selectedLead.status]), children: COLUMNS.find((c) => c.id === selectedLead.status)?.label }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid grid-cols-2 gap-3 text-sm", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Comprador" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium", children: selectedLead.comprador || "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Cidade/Estado" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-medium", children: [
              selectedLead.cidade,
              "/",
              selectedLead.estado
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Telefone" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium", children: selectedLead.telefone || "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Email" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium truncate", children: selectedLead.email || "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Pagamento" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium", children: selectedLead.condicaoPagamento || "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Volume Est." }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium", children: selectedLead.volumeEstimado > 0 ? `${selectedLead.volumeEstimado.toLocaleString()} kg/m\xEAs` : "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "An\xE1lise Cr\xE9dito" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium capitalize", children: selectedLead.analiseCredito.replace(/_/g, " ") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Tipo" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium", children: selectedLead.clienteNovo ? "Novo" : "Base" })
          ] })
        ] }),
        selectedLead.materiais.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground mb-1.5", children: "Materiais" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-1.5", children: selectedLead.materiais.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs bg-primary/10 text-primary px-2 py-1 rounded-full", children: m }, m)) })
        ] }),
        selectedLead.motivoPerda && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-muted-foreground mb-1 flex items-center gap-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.XCircle, { className: "w-3.5 h-3.5 text-destructive" }),
            "Motivo da perda"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 rounded-lg p-3", children: selectedLead.motivoPerda })
        ] }),
        selectedLead.observacoes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground mb-1", children: "Observa\xE7\xF5es" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm bg-muted rounded-lg p-3", children: selectedLead.observacoes })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid grid-cols-2 gap-3 text-sm", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "\xDAltimo contato" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium", children: selectedLead.ultimoContato || "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Pr\xF3xima a\xE7\xE3o" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium", children: selectedLead.proximaAcao || "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Data retorno" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium", children: selectedLead.dataRetorno || "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Respons\xE1vel" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-medium", children: data.users.find((u) => u.id === selectedLead.responsavelId)?.name.split(" ")[0] || "\u2014" })
          ] })
        ] })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { className: "gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { variant: "outline", size: "sm", className: "gap-1.5", onClick: () => selectedLead && deleteLead(selectedLead.id), children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { className: "w-4 h-4" }),
          " Excluir"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { size: "sm", className: "gap-1.5", onClick: () => selectedLead && openEdit(selectedLead), children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit, { className: "w-4 h-4" }),
          " Editar Lead"
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: bloqueioOpen, onOpenChange: setBloqueioOpen, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-sm", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertTriangle, { className: "w-5 h-5 text-amber-500" }),
        tituloBloqueio
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-sm text-muted-foreground", children: [
          "O lead ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { className: "text-foreground", children: leadBloqueado?.empresa }),
          " precisa das seguintes informa\xE7\xF5es:"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-3 space-y-1.5", children: camposFaltando.map((campo) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-3.5 h-3.5 shrink-0" }),
          campo
        ] }, campo)) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Edite o lead, preencha os campos acima e tente novamente." })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: () => setBloqueioOpen(false), children: "Fechar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { onClick: () => {
          setBloqueioOpen(false);
          if (leadBloqueado) openEdit(leadBloqueado);
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit, { className: "w-4 h-4 mr-1.5" }),
          " Editar Lead"
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: motivoPerdaOpen, onOpenChange: (open) => {
      if (!open) setMotivoPerdaOpen(false);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-sm", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.XCircle, { className: "w-5 h-5 text-destructive" }),
        "Por que perdemos essa negocia\xE7\xE3o?"
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-3 py-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-sm text-muted-foreground", children: [
          "Conta o que aconteceu com ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { className: "text-foreground", children: leadPerda?.empresa }),
          ". Isso ajuda a melhorar nas pr\xF3ximas negocia\xE7\xF5es."
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Textarea,
          {
            placeholder: "Ex: Pre\xE7o acima do concorrente, prazo de entrega, cliente escolheu outro fornecedor...",
            value: textoMotivo,
            onChange: (e) => setTextoMotivo(e.target.value),
            rows: 4,
            className: "resize-none",
            autoFocus: true
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { className: "gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: () => setMotivoPerdaOpen(false), children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          Button,
          {
            variant: "destructive",
            disabled: !textoMotivo.trim(),
            onClick: () => {
              if (!leadPerda) return;
              updateLead(leadPerda.id, { status: "negociacao_perdida", motivoPerda: textoMotivo.trim() });
              setMotivoPerdaOpen(false);
              setLeadPerda(null);
              setTextoMotivo("");
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.XCircle, { className: "w-4 h-4 mr-1.5" }),
              "Confirmar perda"
            ]
          }
        )
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: editMetaSemanalOpen, onOpenChange: setEditMetaSemanalOpen, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-sm", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Settings2, { className: "w-5 h-5 text-emerald-500" }),
        "Meta Mensal de Qualificados"
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-4 py-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm text-muted-foreground", children: "Defina quantos leads qualificados o escrit\xF3rio precisa atingir por m\xEAs." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { htmlFor: "meta-semanal", children: "N\xFAmero de qualificados por m\xEAs" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Input,
            {
              id: "meta-semanal",
              type: "number",
              min: 1,
              max: 999,
              value: novaMetaSemanal,
              onChange: (e) => setNovaMetaSemanal(Math.max(1, Number(e.target.value)))
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: () => setEditMetaSemanalOpen(false), children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { onClick: () => {
          updateMetaQualificadosSemana(novaMetaSemanal);
          setEditMetaSemanalOpen(false);
        }, children: "Salvar" })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: formOpen, onOpenChange: (open) => {
      if (open) setFormOpen(true);
      else cancelarForm();
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-2xl", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: isEditing ? "Editar Lead" : "Novo Lead" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, { className: "max-h-[70vh]", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid grid-cols-2 gap-4 pr-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1 col-span-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, { className: "text-xs flex items-center gap-1.5", children: [
            "Empresa *",
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "flex items-center gap-1 text-[10px] font-medium text-primary/80 bg-primary/10 px-1.5 py-0.5 rounded-full", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Sparkles, { className: "w-3 h-3" }),
              " Anti-dumping IA"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Input,
            {
              value: form.empresa,
              onChange: (e) => setForm((f) => ({ ...f, empresa: e.target.value })),
              className: cn(
                dumpStatus === "bloqueado" && "border-red-500 focus-visible:ring-red-500",
                dumpStatus === "checking" && "border-amber-400 focus-visible:ring-amber-400",
                dumpStatus === "livre" && "border-emerald-400 focus-visible:ring-emerald-400"
              )
            }
          ),
          dumpStatus === "checking" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 mt-1.5 px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-lg", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Loader2, { className: "w-3.5 h-3.5 text-amber-500 shrink-0 animate-spin" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-amber-700 dark:text-amber-400", children: "Verificando com IA se essa empresa j\xE1 foi registrada por algu\xE9m\u2026" })
          ] }),
          dumpStatus === "livre" && !isEditing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 mt-1.5 px-3 py-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 rounded-lg", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CheckCircle2, { className: "w-3.5 h-3.5 text-emerald-500 shrink-0" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-emerald-700 dark:text-emerald-400", children: "Nenhuma empresa duplicada encontrada. Liberada para registro." })
          ] }),
          dumpStatus === "bloqueado" && dumpEmpresa && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-start gap-2 mt-1.5 px-3 py-2.5 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-700 rounded-lg", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ShieldBan, { className: "w-4 h-4 text-red-500 shrink-0 mt-0.5" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "text-xs text-red-700 dark:text-red-400 space-y-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "font-semibold", children: [
                "Empresa j\xE1 registrada \u2014 bloqueada pelo anti-dumping",
                dumpMetodo === "ia" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "ml-1 inline-flex items-center gap-0.5 font-medium text-red-500/80", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Sparkles, { className: "w-3 h-3" }),
                  " identificado pela IA"
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
                "Encontrada como ",
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-semibold", children: origemLabel(dumpEmpresa.origem) }),
                ":",
                " ",
                "\u201C",
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-semibold", children: dumpEmpresa.nome }),
                "\u201D"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
                "Registrada por ",
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-semibold", children: nomeUsuario(dumpEmpresa.registradoPorId) }),
                dumpEmpresa.criadoEm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                  " em ",
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-semibold", children: formatarDataRegistro(dumpEmpresa.criadoEm) })
                ] }),
                "."
              ] })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Comprador" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, { value: form.comprador, onChange: (e) => setForm((f) => ({ ...f, comprador: e.target.value })) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Telefone" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, { value: form.telefone, onChange: (e) => setForm((f) => ({ ...f, telefone: e.target.value })) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Email" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, { type: "email", value: form.email, onChange: (e) => setForm((f) => ({ ...f, email: e.target.value })) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Cidade" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, { value: form.cidade, onChange: (e) => setForm((f) => ({ ...f, cidade: e.target.value })) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Estado" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: form.estado, onValueChange: (v) => setForm((f) => ({ ...f, estado: v })), children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {}) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: ESTADOS.map((e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: e, children: e }, e)) })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Condi\xE7\xE3o de Pagamento" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Input,
            {
              placeholder: "Ex: 30/60/90, 28 DDL, \xC0 vista...",
              value: form.condicaoPagamento,
              onChange: (e) => setForm((f) => ({ ...f, condicaoPagamento: e.target.value }))
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Volume Estimado (kg/m\xEAs)" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, { type: "number", value: form.volumeEstimado || "", onChange: (e) => setForm((f) => ({ ...f, volumeEstimado: Number(e.target.value) })) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "An\xE1lise de Cr\xE9dito" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: form.analiseCredito, onValueChange: (v) => setForm((f) => ({ ...f, analiseCredito: v })), children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {}) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "sim", children: "Aprovada" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "nao", children: "N\xE3o solicitada" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "em_andamento", children: "Em andamento" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "informacoes_solicitadas", children: "Informa\xE7\xF5es solicitadas" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "reprovada", children: "Reprovada" })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Status" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: form.status, onValueChange: (v) => setForm((f) => ({ ...f, status: v })), children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {}) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: COLUMNS.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: c.id, children: c.label }, c.id)) })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "\xDAltimo Contato" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, { type: "date", value: form.ultimoContato, onChange: (e) => setForm((f) => ({ ...f, ultimoContato: e.target.value })) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Data de Retorno" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, { type: "date", value: form.dataRetorno, onChange: (e) => setForm((f) => ({ ...f, dataRetorno: e.target.value })) })
        ] }),
        isAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1 col-span-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Respons\xE1vel" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: form.responsavelId, onValueChange: (v) => setForm((f) => ({ ...f, responsavelId: v })), children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Selecionar vendedor" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectContent, { children: data.users.filter((u) => u.role === "vendedor" || u.role === "gestor").map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: u.id, children: u.name }, u.id)) })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "col-span-2 space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Materiais de Interesse" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-2", children: MATERIAIS.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              onClick: () => toggleMaterial(m),
              className: cn(
                "text-xs px-3 py-1.5 rounded-full border transition-all",
                form.materiais.includes(m) ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary"
              ),
              children: m
            },
            m
          )) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Pr\xF3xima A\xE7\xE3o" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, { value: form.proximaAcao, onChange: (e) => setForm((f) => ({ ...f, proximaAcao: e.target.value })) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Tipo" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: form.clienteNovo ? "novo" : "base", onValueChange: (v) => setForm((f) => ({ ...f, clienteNovo: v === "novo" })), children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, {}) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "novo", children: "Cliente Novo" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "base", children: "Base" })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "col-span-2 space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs", children: "Observa\xE7\xF5es" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, { rows: 3, value: form.observacoes, onChange: (e) => setForm((f) => ({ ...f, observacoes: e.target.value })) })
        ] })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: cancelarForm, children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Button,
          {
            onClick: handleSave,
            disabled: dumpBloqueado,
            title: dumpBloqueado && dumpStatus === "bloqueado" ? "Empresa duplicada bloqueada pelo anti-dumping" : void 0,
            children: isEditing ? "Salvar Altera\xE7\xF5es" : dumpStatus === "checking" ? "Verificando com IA\u2026" : "Criar Lead"
          }
        )
      ] })
    ] }) })
  ] });
}
export {
  Leads as default
};
