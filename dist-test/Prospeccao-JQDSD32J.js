import {
  Badge
} from "./chunk-5CYV2TKQ.js";
import {
  empresasIguais
} from "./chunk-POQ3BZNV.js";
import {
  Textarea
} from "./chunk-NJZ6DE5B.js";
import {
  require_dist
} from "./chunk-UPDDN5RL.js";
import {
  Card,
  CardContent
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
import {
  require_jspdf_node_min
} from "./chunk-N4P3GZ6L.js";
import {
  __toESM
} from "./chunk-IWXS4Z3P.js";

// src/pages/Prospeccao.tsx
var import_react = __toESM(require_react(), 1);
var import_react_router_dom = __toESM(require_dist(), 1);
var import_lucide_react = __toESM(require_lucide_react(), 1);
var import_jspdf = __toESM(require_jspdf_node_min(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function dbToApp(row) {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    nomeEmpresa: row.nome_empresa,
    cnpj: row.cnpj || "",
    site: row.site || "",
    telefone: row.telefone || "",
    ligou: Boolean(row.ligou),
    naoAtendeu: Boolean(row.nao_atendeu),
    tentativas: Number(row.tentativas) || 0,
    status: row.status || "solta",
    criadoEm: row.criado_em ? row.criado_em.split("T")[0] : ""
  };
}
var emptyForm = { nomeEmpresa: "", cnpj: "", site: "", telefone: "" };
var labelStatusProspecacao = (s) => {
  const mapa = {
    solta: "Empresas Soltas",
    sem_cadastro: "Sem Cadastro",
    inativa: "Inativas",
    ativa: "Ativas"
  };
  return mapa[s || "solta"] || "Empresas Soltas";
};
var labelStatusLead = (s) => {
  const mapa = {
    novo_lead: "Novo Lead",
    identificacao: "Identifica\xE7\xE3o",
    qualificado: "Qualificado",
    negociacao: "Negocia\xE7\xE3o",
    negociacao_perdida: "Negocia\xE7\xE3o Perdida"
  };
  return mapa[s] || s;
};
var labelStatusCliente = (s) => {
  const mapa = {
    ativo: "Cliente ativo",
    inativo: "Cliente inativo",
    em_risco: "Cliente em risco"
  };
  return mapa[s] || s;
};
var labelOrigem = (o) => {
  const mapa = {
    prospeccao: "Prospec\xE7\xE3o",
    lead: "Leads",
    cliente: "Clientes"
  };
  return mapa[o];
};
var formatarDataIso = (iso) => {
  if (!iso) return "\u2014";
  try {
    const apenasData = iso.split("T")[0];
    const [y, m, d] = apenasData.split("-").map(Number);
    if (y && m && d) {
      return new Date(y, m - 1, d).toLocaleDateString("pt-BR");
    }
    return new Date(iso).toLocaleDateString("pt-BR");
  } catch {
    return iso;
  }
};
var DIVISOES = [
  {
    id: "sem_cadastro",
    label: "Sem Cadastro",
    desc: "Consultadas e sem cadastro",
    headerColor: "bg-blue-200 dark:bg-blue-900",
    bodyColor: "bg-blue-50 dark:bg-blue-950",
    icon: import_lucide_react.Inbox,
    accent: "text-blue-600 dark:text-blue-300"
  },
  {
    id: "inativa",
    label: "Inativas",
    desc: "Consultadas e inativas",
    headerColor: "bg-amber-200 dark:bg-amber-900",
    bodyColor: "bg-amber-50 dark:bg-amber-950",
    icon: import_lucide_react.UserMinus,
    accent: "text-amber-600 dark:text-amber-300"
  },
  {
    id: "ativa",
    label: "Ativas",
    desc: "Consultadas e ativas (global)",
    headerColor: "bg-emerald-200 dark:bg-emerald-900",
    bodyColor: "bg-emerald-50 dark:bg-emerald-950",
    icon: import_lucide_react.UserCheck,
    accent: "text-emerald-600 dark:text-emerald-300"
  }
];
function Prospeccao() {
  const { currentUser, data } = useApp();
  const navigate = (0, import_react_router_dom.useNavigate)();
  const [empresas, setEmpresas] = (0, import_react.useState)([]);
  const [loading, setLoading] = (0, import_react.useState)(true);
  const [formOpen, setFormOpen] = (0, import_react.useState)(false);
  const [isEditing, setIsEditing] = (0, import_react.useState)(false);
  const [editId, setEditId] = (0, import_react.useState)(null);
  const [form, setForm] = (0, import_react.useState)(emptyForm);
  const [search, setSearch] = (0, import_react.useState)("");
  const [duplicidade, setDuplicidade] = (0, import_react.useState)(null);
  const [checando, setChecando] = (0, import_react.useState)(false);
  const [importOpen, setImportOpen] = (0, import_react.useState)(false);
  const [importText, setImportText] = (0, import_react.useState)("");
  const [importProcessing, setImportProcessing] = (0, import_react.useState)(false);
  const [excluirOpen, setExcluirOpen] = (0, import_react.useState)(false);
  const [excluirAlvo, setExcluirAlvo] = (0, import_react.useState)(null);
  const nomeVendedor = (id) => data.users.find((u) => u.id === id)?.name || "Outro vendedor";
  const carregar = (0, import_react.useCallback)(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const [mineRes, ativasRes] = await Promise.all([
        supabase.from("prospeccao_empresas").select("*").eq("usuario_id", currentUser.id).order("criado_em", { ascending: false }),
        supabase.from("prospeccao_empresas").select("*").eq("status", "ativa").order("criado_em", { ascending: false })
      ]);
      if (mineRes.error) {
        toast.error("Erro ao carregar empresas: " + mineRes.error.message);
        return;
      }
      if (ativasRes.error) {
        toast.error("Erro ao carregar ativas: " + ativasRes.error.message);
        return;
      }
      const map = /* @__PURE__ */ new Map();
      (ativasRes.data || []).forEach((r) => map.set(r.id, r));
      (mineRes.data || []).forEach((r) => map.set(r.id, r));
      setEmpresas(Array.from(map.values()).map((r) => dbToApp(r)));
    } catch (err) {
      toast.error("Erro ao carregar empresas");
    } finally {
      setLoading(false);
    }
  }, [currentUser]);
  (0, import_react.useEffect)(() => {
    carregar();
  }, [carregar]);
  (0, import_react.useEffect)(() => {
    if (!formOpen) return;
    const temAlgo = form.nomeEmpresa.trim() || soDigitos(form.cnpj) || limparSite(form.site);
    if (!temAlgo) {
      setDuplicidade(null);
      setChecando(false);
      return;
    }
    setDuplicidade(null);
    setChecando(true);
    let cancelado = false;
    const timer = setTimeout(async () => {
      const res = await checarDuplicidade();
      if (!cancelado) {
        setDuplicidade(res);
        setChecando(false);
      }
    }, 500);
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [form.nomeEmpresa, form.cnpj, form.site, formOpen]);
  const filtradas = empresas.filter(
    (e) => !search.trim() || e.nomeEmpresa.toLowerCase().includes(search.toLowerCase()) || e.cnpj.includes(search) || e.telefone.includes(search)
  );
  const porStatus = (status) => filtradas.filter((e) => (e.status || "solta") === status);
  const soltas = porStatus("solta");
  const totalConsultadas = porStatus("sem_cadastro").length + porStatus("inativa").length + porStatus("ativa").length;
  const totalAtivas = porStatus("ativa").length;
  const abrirNovo = () => {
    setForm(emptyForm);
    setIsEditing(false);
    setEditId(null);
    setDuplicidade(null);
    setFormOpen(true);
  };
  const abrirEditar = (e) => {
    setForm({ nomeEmpresa: e.nomeEmpresa, cnpj: e.cnpj, site: e.site, telefone: e.telefone });
    setIsEditing(true);
    setEditId(e.id);
    setDuplicidade(null);
    setFormOpen(true);
  };
  const normalizar = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  const soDigitos = (s) => s.replace(/[^0-9A-Za-z]/g, "");
  const limparSite = (s) => normalizar(s).replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
  async function checarDuplicidade() {
    if (!currentUser) return null;
    const nome = form.nomeEmpresa.trim();
    const cnpj = soDigitos(form.cnpj);
    const site = limparSite(form.site);
    if (!nome && !cnpj && !site) return null;
    const matches = [];
    const nomeNorm = normalizar(nome);
    const cnpjNorm = cnpj;
    const siteNorm = site;
    const orCond = [];
    if (nome) orCond.push(`nome_empresa.ilike.%${nome.replace(/%/g, "\\%")}%`);
    if (cnpj) orCond.push(`cnpj.ilike.%${cnpj}%`);
    if (site) orCond.push(`site.ilike.%${site.replace(/%/g, "\\%")}%`);
    const { data: prosRows, error } = await supabase.from("prospeccao_empresas").select("id, nome_empresa, cnpj, site, usuario_id, status, criado_em").or(orCond.join(","));
    if (!error) {
      for (const r of (prosRows || []).filter((r2) => r2.id !== editId)) {
        let campo = "";
        if (nomeNorm && nomeNorm.length >= 3 && empresasIguais(r.nome_empresa, nome)) campo = "nome";
        else if (cnpjNorm && soDigitos(r.cnpj || "") === cnpjNorm) campo = "CNPJ";
        else if (siteNorm && limparSite(r.site || "") === siteNorm) campo = "site";
        if (!campo) continue;
        matches.push({
          origem: "prospeccao",
          nomeEmpresa: r.nome_empresa,
          responsavelId: r.usuario_id,
          data: r.criado_em ? new Date(r.criado_em).toLocaleDateString("pt-BR") : "\u2014",
          situacao: labelStatusProspecacao(r.status),
          campo
        });
      }
    } else {
      console.error("Erro ao checar duplicidade (prospec\xE7\xE3o):", error);
    }
    if (nomeNorm && nomeNorm.length >= 3) {
      for (const l of data.leads) {
        if (empresasIguais(l.empresa, nome)) {
          matches.push({
            origem: "lead",
            nomeEmpresa: l.empresa,
            responsavelId: l.responsavelId,
            data: formatarDataIso(l.criadoEm),
            situacao: labelStatusLead(l.status),
            campo: "nome"
          });
        }
      }
    }
    if (nomeNorm && nomeNorm.length >= 3) {
      for (const c of data.clientes) {
        if (empresasIguais(c.empresa, nome)) {
          matches.push({
            origem: "cliente",
            nomeEmpresa: c.empresa,
            responsavelId: c.responsavelId,
            data: formatarDataIso(c.criadoEm),
            situacao: labelStatusCliente(c.status),
            campo: "nome"
          });
        }
      }
    }
    return matches.length > 0 ? matches : null;
  }
  const salvar = async () => {
    if (!currentUser) return;
    if (!form.nomeEmpresa.trim()) {
      toast.error("Informe o nome da empresa.");
      return;
    }
    const matches = await checarDuplicidade();
    if (matches) {
      setDuplicidade(matches);
      toast.error("Empresa j\xE1 registrada \u2014 bloqueada pelo anti-dumping", {
        description: matches.map((m) => `${labelOrigem(m.origem)}: "${m.nomeEmpresa}" \u2014 ${m.situacao} (por ${nomeVendedor(m.responsavelId)} em ${m.data})`).join("\n")
      });
      return;
    }
    try {
      if (isEditing && editId) {
        const { error } = await supabase.from("prospeccao_empresas").update({
          nome_empresa: form.nomeEmpresa.trim(),
          cnpj: form.cnpj.trim() || null,
          site: form.site.trim() || null,
          telefone: form.telefone.trim() || null
        }).eq("id", editId);
        if (error) throw error;
        setEmpresas((prev) => prev.map((e) => e.id === editId ? {
          ...e,
          nomeEmpresa: form.nomeEmpresa.trim(),
          cnpj: form.cnpj.trim(),
          site: form.site.trim(),
          telefone: form.telefone.trim()
        } : e));
        toast.success("Empresa atualizada!");
      } else {
        const { data: data2, error } = await supabase.from("prospeccao_empresas").insert({
          usuario_id: currentUser.id,
          nome_empresa: form.nomeEmpresa.trim(),
          cnpj: form.cnpj.trim() || null,
          site: form.site.trim() || null,
          telefone: form.telefone.trim() || null,
          status: "solta"
        }).select().single();
        if (error) throw error;
        setEmpresas((prev) => [dbToApp(data2), ...prev]);
        toast.success('Empresa adicionada \xE0s "Empresas Soltas"!');
      }
      setFormOpen(false);
      setDuplicidade(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao salvar";
      toast.error("Erro ao salvar: " + msg);
    }
  };
  const excluir = async (e) => {
    try {
      const { error } = await supabase.from("prospeccao_empresas").delete().eq("id", e.id);
      if (error) throw error;
      setEmpresas((prev) => prev.filter((x) => x.id !== e.id));
      toast.success("Empresa removida.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao excluir";
      toast.error("Erro ao excluir: " + msg);
    }
  };
  const pedirExclusao = (e) => {
    setExcluirAlvo(e);
    setExcluirOpen(true);
  };
  const confirmarExclusao = async () => {
    if (!excluirAlvo) return;
    await excluir(excluirAlvo);
    setExcluirOpen(false);
    setExcluirAlvo(null);
  };
  const progredir = (e) => {
    navigate("/leads", {
      state: {
        prospeccao: {
          id: e.id,
          nomeEmpresa: e.nomeEmpresa,
          cnpj: e.cnpj,
          site: e.site,
          telefone: e.telefone
        }
      }
    });
  };
  const marcarNaoAtendeu = async (e) => {
    const novasTentativas = e.tentativas + 1;
    setEmpresas((prev) => prev.map(
      (x) => x.id === e.id ? { ...x, naoAtendeu: true, tentativas: novasTentativas, ligou: false } : x
    ));
    try {
      const { error } = await supabase.from("prospeccao_empresas").update({ nao_atendeu: true, tentativas: novasTentativas, ligou: false }).eq("id", e.id);
      if (error) throw error;
      toast(`N\xE3o atendeu \u2014 tentativa ${novasTentativas} registrada.`, {
        description: "A empresa continua no quadro para voc\xEA tentar de novo depois."
      });
    } catch (err) {
      setEmpresas((prev) => prev.map(
        (x) => x.id === e.id ? { ...x, naoAtendeu: e.naoAtendeu, tentativas: e.tentativas, ligou: e.ligou } : x
      ));
      const msg = err instanceof Error ? err.message : "Erro ao atualizar";
      toast.error("Erro ao registrar: " + msg);
    }
  };
  const detectarStatus = (s) => {
    if (/sem\s*cadastro/i.test(s)) return "sem_cadastro";
    if (/inativa|inativo/i.test(s)) return "inativa";
    if (/ativa|ativo/i.test(s)) return "ativa";
    return null;
  };
  const parseImport = (text) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((line) => {
    const m = line.match(/^(.*?)\s*[-–—:]\s*([^-–—]+)$/);
    if (m) {
      const s2 = detectarStatus(m[2]);
      if (s2 && m[1].trim()) return { raw: line, nome: m[1].trim(), status: s2 };
    }
    const s = detectarStatus(line);
    if (s) {
      const nome = line.replace(/sem\s*cadastro/i, "").replace(/inativa|inativo/i, "").replace(/\bativa\b|\bativo\b/i, "").replace(/[-–—:]/g, " ").replace(/\s+/g, " ").trim();
      if (nome) return { raw: line, nome, status: s };
    }
    return { raw: line, nome: line, status: null };
  });
  const parsedImport = parseImport(importText);
  const importValidos = parsedImport.filter((p) => p.nome && p.status);
  const importInvalidos = parsedImport.filter((p) => !p.status);
  const importResumo = {
    ativa: importValidos.filter((p) => p.status === "ativa").length,
    inativa: importValidos.filter((p) => p.status === "inativa").length,
    sem_cadastro: importValidos.filter((p) => p.status === "sem_cadastro").length
  };
  const abrirImport = () => {
    setImportText("");
    setImportOpen(true);
  };
  const confirmarImportacao = async () => {
    if (!currentUser) return;
    const validos = importValidos;
    if (validos.length === 0) {
      toast.error("Nenhuma linha v\xE1lida.", {
        description: "Use o formato: Empresa - Ativa / Inativa / Sem Cadastro"
      });
      return;
    }
    setImportProcessing(true);
    let criadas = 0, atualizadas = 0, ignoradas = 0;
    try {
      for (const p of validos) {
        const minha = empresas.find(
          (e) => e.usuarioId === currentUser.id && empresasIguais(e.nomeEmpresa, p.nome)
        );
        if (minha) {
          if ((minha.status || "solta") === p.status) {
            ignoradas++;
            continue;
          }
          const { error } = await supabase.from("prospeccao_empresas").update({ status: p.status, ligou: true, nao_atendeu: false, resultado_em: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", minha.id);
          if (error) throw error;
          atualizadas++;
        } else {
          if (p.status === "ativa") {
            const { data: existAtiva } = await supabase.from("prospeccao_empresas").select("id, nome_empresa").eq("status", "ativa").ilike("nome_empresa", `%${p.nome.replace(/%/g, "\\%")}%`);
            const jaExiste = (existAtiva || []).some((r) => empresasIguais(r.nome_empresa, p.nome));
            if (jaExiste) {
              ignoradas++;
              continue;
            }
          }
          const { error } = await supabase.from("prospeccao_empresas").insert({
            usuario_id: currentUser.id,
            nome_empresa: p.nome,
            status: p.status,
            ligou: true,
            nao_atendeu: false,
            resultado_em: (/* @__PURE__ */ new Date()).toISOString()
          });
          if (error) throw error;
          criadas++;
        }
      }
      toast.success("Importa\xE7\xE3o conclu\xEDda!", {
        description: `${criadas} adicionada(s) \xB7 ${atualizadas} atualizada(s) \xB7 ${ignoradas} sem altera\xE7\xE3o.`
      });
      setImportOpen(false);
      setImportText("");
      await carregar();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao importar";
      toast.error("Erro ao importar: " + msg);
    } finally {
      setImportProcessing(false);
    }
  };
  const normalizarSite = (site) => {
    if (!site.trim()) return "";
    return site.startsWith("http://") || site.startsWith("https://") ? site.trim() : `https://${site.trim()}`;
  };
  const exportarPDF = () => {
    const soltasExport = empresas.filter((e) => (e.status || "solta") === "solta");
    if (soltasExport.length === 0) {
      toast.error("N\xE3o h\xE1 empresas soltas para exportar.", {
        description: "O PDF exporta apenas as empresas ainda n\xE3o consultadas (Empresas Soltas)."
      });
      return;
    }
    try {
      const doc = new import_jspdf.jsPDF();
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 14;
      let y = 20;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("Empresas Soltas para Prospec\xE7\xE3o", margin, y);
      y += 7;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(110);
      doc.text(
        `Respons\xE1vel: ${currentUser?.name || "\u2014"}  |  Total: ${soltasExport.length} empresa(s)  |  Gerado em: ${(/* @__PURE__ */ new Date()).toLocaleDateString("pt-BR")}`,
        margin,
        y
      );
      y += 4;
      doc.setDrawColor(210);
      doc.line(margin, y, pageW - margin, y);
      y += 8;
      doc.setTextColor(0);
      if (y > pageH - 30) {
        doc.addPage();
        y = 20;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(60);
      doc.text(`Empresas Soltas (${soltasExport.length})`, margin, y);
      doc.setTextColor(0);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      soltasExport.forEach((e, i) => {
        if (y > pageH - 40) {
          doc.addPage();
          y = 20;
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text(`${i + 1}. ${e.nomeEmpresa}`, margin, y);
        y += 5;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        const linhas = [
          { label: "CNPJ", valor: e.cnpj || "\u2014" },
          { label: "Telefone", valor: e.telefone || "\u2014" },
          { label: "Site", valor: e.site || "\u2014" }
        ];
        linhas.forEach((l) => {
          if (y > pageH - 20) {
            doc.addPage();
            y = 20;
          }
          doc.setTextColor(120);
          doc.text(`${l.label}:`, margin + 4, y);
          doc.setTextColor(0);
          const valor = doc.splitTextToSize(l.valor, pageW - margin * 2 - 30)[0];
          doc.text(valor, margin + 30, y);
          y += 5;
        });
        y += 3;
      });
      const roda = `Quadro de Prospec\xE7\xE3o \u2014 ${currentUser?.name || ""}`;
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(roda, pageW / 2, pageH - 8, { align: "center" });
      doc.save(`prospeccao-soltas-${(/* @__PURE__ */ new Date()).toISOString().split("T")[0]}.pdf`);
      toast.success("PDF exportado com sucesso!", {
        description: `${soltasExport.length} empresa(s) solta(s) no arquivo.`
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao gerar PDF";
      toast.error("Erro ao exportar PDF: " + msg);
    }
  };
  const renderCard = (e) => {
    const status = e.status || "solta";
    const naoSolta = status !== "solta";
    const isMine = !!currentUser && e.usuarioId === currentUser.id;
    const isGlobalAtiva = !isMine && status === "ativa";
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      Card,
      {
        className: cn(
          "group relative overflow-hidden transition-all hover:shadow-md cursor-default",
          status === "ativa" && "border-emerald-400 dark:border-emerald-600",
          status === "inativa" && "border-amber-400 dark:border-amber-600",
          status === "sem_cadastro" && "border-blue-400 dark:border-blue-600",
          e.naoAtendeu && !naoSolta && "border-amber-400 dark:border-amber-500"
        ),
        children: [
          naoSolta ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn(
            "absolute top-0 left-0 bottom-0 w-1",
            status === "ativa" ? "bg-emerald-500" : status === "inativa" ? "bg-amber-500" : "bg-blue-500"
          ) }) : e.naoAtendeu ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute top-0 left-0 bottom-0 w-1 bg-amber-500" }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "p-3 pl-4 space-y-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-start justify-between gap-2", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-start gap-2 min-w-0", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn(
                  "w-7 h-7 rounded-lg flex items-center justify-center shrink-0",
                  naoSolta ? status === "ativa" ? "bg-emerald-500/15" : status === "inativa" ? "bg-amber-500/15" : "bg-blue-500/15" : "bg-primary/10"
                ), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building2, { className: cn(
                  "w-3.5 h-3.5",
                  naoSolta ? status === "ativa" ? "text-emerald-600 dark:text-emerald-400" : status === "inativa" ? "text-amber-600 dark:text-amber-400" : "text-blue-600 dark:text-blue-400" : "text-primary"
                ) }) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "font-semibold text-xs text-foreground leading-tight break-words", children: e.nomeEmpresa }),
                  isGlobalAtiva ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Users, { className: "w-2.5 h-2.5" }),
                    " por ",
                    nomeVendedor(e.usuarioId)
                  ] }) : e.criadoEm ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[10px] text-muted-foreground mt-0.5", children: (/* @__PURE__ */ new Date(e.criadoEm + "T00:00:00")).toLocaleDateString("pt-BR") }) : null
                ] })
              ] }),
              isGlobalAtiva ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { className: "bg-emerald-500 text-white hover:bg-emerald-500 shrink-0 text-[10px] px-1.5 gap-0.5", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Users, { className: "w-2.5 h-2.5" }),
                " Global"
              ] }) : !naoSolta && e.naoAtendeu ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { className: "bg-amber-500 text-white hover:bg-amber-500 shrink-0 text-[10px] px-1.5", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneOff, { className: "w-2.5 h-2.5 mr-0.5" }),
                " ",
                e.tentativas,
                "x"
              ] }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1 text-[11px]", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1.5 text-muted-foreground min-w-0", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-medium text-foreground/70 w-12 shrink-0", children: "CNPJ" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "truncate", children: e.cnpj || "\u2014" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1.5 text-muted-foreground", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Phone, { className: "w-2.5 h-2.5 shrink-0" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-medium text-foreground/70 w-8 shrink-0", children: "Tel" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "truncate", children: e.telefone || "\u2014" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1.5 text-muted-foreground min-w-0", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, { className: "w-2.5 h-2.5 shrink-0" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-medium text-foreground/70 w-8 shrink-0", children: "Site" }),
                e.site ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "a",
                  {
                    href: normalizarSite(e.site),
                    target: "_blank",
                    rel: "noopener noreferrer",
                    className: "text-primary hover:underline truncate flex items-center gap-0.5",
                    onClick: (ev) => ev.stopPropagation(),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "truncate", children: e.site }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ExternalLink, { className: "w-2 h-2 shrink-0" })
                    ]
                  }
                ) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u2014" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5 pt-2 border-t border-border", children: [
              naoSolta && isMine && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                "button",
                {
                  onClick: () => progredir(e),
                  title: "Progredir para Leads \u2014 a empresa sai da prospec\xE7\xE3o e passa a existir apenas nos Leads",
                  className: cn(
                    "w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all border",
                    "bg-primary text-primary-foreground border-primary hover:bg-primary/90"
                  ),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ArrowRight, { className: "w-3 h-3" }),
                    "Progredir para Lead"
                  ]
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1.5", children: [
                !naoSolta && isMine && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "button",
                  {
                    onClick: () => marcarNaoAtendeu(e),
                    title: e.naoAtendeu ? `N\xE3o atendeu ${e.tentativas}x \u2014 clique para somar mais uma tentativa` : "Marcar que n\xE3o atendeu",
                    className: cn(
                      "flex items-center justify-center gap-1 flex-1 py-1.5 rounded-lg text-[11px] font-semibold transition-all border",
                      e.naoAtendeu ? "bg-amber-500 text-white border-amber-500 hover:bg-amber-600" : "bg-background text-muted-foreground border-border hover:border-amber-400 hover:text-amber-600"
                    ),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.PhoneOff, { className: "w-3 h-3" }),
                      e.naoAtendeu ? `${e.tentativas}x` : "N\xE3o atendeu"
                    ]
                  }
                ),
                isMine ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    "button",
                    {
                      onClick: () => abrirEditar(e),
                      title: "Editar",
                      className: "w-7 h-7 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors",
                      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit, { className: "w-3 h-3" })
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    "button",
                    {
                      onClick: () => pedirExclusao(e),
                      title: "Excluir",
                      className: "w-7 h-7 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors",
                      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { className: "w-3 h-3" })
                    }
                  )
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "flex-1 text-center text-[10px] text-muted-foreground italic", children: "Ativa global \u2014 vis\xEDvel para todos" })
              ] })
            ] })
          ] })
        ]
      },
      e.id
    );
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col h-full", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "px-6 py-4 border-b border-border bg-card shrink-0 space-y-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", { className: "text-xl font-bold text-foreground flex items-center gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Target, { className: "w-5 h-5 text-primary" }),
            "Prospec\xE7\xE3o Pessoal"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-muted-foreground text-xs mt-0.5", children: [
            empresas.length,
            " empresa",
            empresas.length !== 1 ? "s" : "",
            " no quadro",
            soltas.length > 0 && ` \xB7 ${soltas.length} solta${soltas.length > 1 ? "s" : ""}`,
            totalConsultadas > 0 && ` \xB7 ${totalConsultadas} consultada${totalConsultadas > 1 ? "s" : ""}`,
            totalAtivas > 0 && ` \xB7 ${totalAtivas} ativa${totalAtivas > 1 ? "s" : ""}`
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { variant: "outline", size: "sm", onClick: abrirImport, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ClipboardPaste, { className: "w-4 h-4 mr-1.5" }),
            " Importar Resultado"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { variant: "outline", size: "sm", onClick: exportarPDF, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { className: "w-4 h-4 mr-1.5" }),
            " Exportar PDF"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { size: "sm", onClick: abrirNovo, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { className: "w-4 h-4 mr-1.5" }),
            " Nova empresa"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "relative flex-1 max-w-sm", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Search, { className: "absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Input,
            {
              placeholder: "Buscar por empresa, CNPJ ou telefone...",
              value: search,
              onChange: (e) => setSearch(e.target.value),
              className: "h-8 pl-8 text-xs"
            }
          ),
          search && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              onClick: () => setSearch(""),
              className: "absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground",
              children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-3 h-3" })
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-[11px] text-muted-foreground hidden md:inline", children: "Os cards mudam de divis\xE3o ao importar um resultado" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex-1 overflow-y-auto", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "p-4 sm:p-6 space-y-6", children: loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-7 w-48 bg-muted animate-pulse rounded mb-3" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3", children: [1, 2, 3, 4].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-40 rounded-xl bg-muted animate-pulse" }, i)) })
    ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between mb-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Inbox, { className: "w-4 h-4 text-primary" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "text-sm font-bold text-foreground", children: "Empresas Soltas" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[11px] text-muted-foreground leading-tight", children: "Adicionadas e ainda n\xE3o consultadas" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs bg-primary/10 text-primary rounded-full px-2 py-0.5 font-bold", children: soltas.length })
        ] }),
        soltas.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "rounded-xl border-2 border-dashed border-border p-8 text-center transition-colors", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building2, { className: "w-7 h-7 text-muted-foreground/50 mx-auto mb-2" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: search ? "Nenhuma empresa solta encontrada" : 'Nenhuma empresa solta \u2014 clique em "Nova empresa" para come\xE7ar' })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3", children: soltas.map(renderCard) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-4 items-start", children: DIVISOES.map((div) => {
        const Icon = div.icon;
        const lista = porStatus(div.id);
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "div",
          {
            className: "flex flex-col rounded-xl overflow-hidden border border-border",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: cn("px-3 py-2.5 flex items-center justify-between", div.headerColor), children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1.5 min-w-0", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: cn("w-4 h-4 shrink-0", div.accent) }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs font-semibold text-foreground truncate", children: div.label }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[10px] text-muted-foreground leading-tight", children: div.desc })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs bg-background/60 rounded-full px-1.5 py-0.5 font-bold shrink-0 ml-1", children: lista.length })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn(
                "flex-1 p-2 space-y-2 min-h-32 transition-colors",
                div.bodyColor
              ), children: lista.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col items-center justify-center py-8 text-center", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-5 h-5 text-muted-foreground/40 mb-1.5" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[11px] text-muted-foreground", children: search ? "Nenhuma empresa encontrada" : "Nenhuma empresa nesta divis\xE3o" })
              ] }) : lista.map(renderCard) })
            ]
          },
          div.id
        );
      }) }) }),
      !loading && empresas.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { className: "border-dashed mt-2", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "p-10 text-center", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building2, { className: "w-7 h-7 text-primary" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { className: "text-base font-semibold text-foreground", children: "Seu quadro est\xE1 vazio" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm text-muted-foreground mt-1 max-w-sm mx-auto", children: 'Comece adicionando empresas que voc\xEA quer prospectar. Elas entram em "Empresas Soltas".' }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { size: "sm", className: "mt-4", onClick: abrirNovo, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { className: "w-4 h-4 mr-1.5" }),
          " Adicionar empresa"
        ] })
      ] }) })
    ] }) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: formOpen, onOpenChange: (open) => {
      if (!open) setDuplicidade(null);
      setFormOpen(open);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-md", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building2, { className: "w-5 h-5 text-primary" }),
        isEditing ? "Editar empresa" : "Nova empresa para prospectar"
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { htmlFor: "nome-empresa", className: "text-xs", children: "Nome da empresa *" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Input,
            {
              id: "nome-empresa",
              value: form.nomeEmpresa,
              onChange: (e) => setForm((f) => ({ ...f, nomeEmpresa: e.target.value })),
              placeholder: "Ex: Ind\xFAstria ABC Ltda",
              autoFocus: true
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { htmlFor: "cnpj", className: "text-xs", children: "CNPJ" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Input,
            {
              id: "cnpj",
              value: form.cnpj,
              onChange: (e) => setForm((f) => ({ ...f, cnpj: e.target.value })),
              placeholder: "00.000.000/0000-00"
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { htmlFor: "site", className: "text-xs", children: "Site" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Input,
            {
              id: "site",
              value: form.site,
              onChange: (e) => setForm((f) => ({ ...f, site: e.target.value })),
              placeholder: "www.empresa.com.br"
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { htmlFor: "telefone", className: "text-xs", children: "Telefone" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Input,
            {
              id: "telefone",
              value: form.telefone,
              onChange: (e) => setForm((f) => ({ ...f, telefone: e.target.value })),
              placeholder: "(11) 99999-9999"
            }
          )
        ] }),
        checando ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 text-xs text-muted-foreground px-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "inline-block w-3 h-3 border-2 border-muted-foreground/40 border-t-transparent rounded-full animate-spin" }),
          "Verificando se a empresa j\xE1 foi cadastrada..."
        ] }) : duplicidade ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col gap-2 px-3 py-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-start gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertTriangle, { className: "w-4 h-4 shrink-0 mt-0.5" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs font-semibold leading-relaxed", children: "Empresa j\xE1 registrada \u2014 bloqueada pelo sistema anti-dumping" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-[11px] opacity-90 leading-relaxed pl-6", children: "Esta empresa j\xE1 existe no sistema. Para evitar trabalho duplicado, o cadastro foi bloqueado. Veja onde ela se encontra:" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "space-y-1.5 pl-6", children: duplicidade.map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "text-xs bg-background/70 rounded-md p-2 border border-destructive/20 space-y-0.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-semibold text-foreground truncate", children: m.nomeEmpresa }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, { variant: "outline", className: "text-[10px] shrink-0", children: labelOrigem(m.origem) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-muted-foreground", children: [
              "Situa\xE7\xE3o: ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-medium text-foreground", children: m.situacao })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-muted-foreground", children: [
              "Por ",
              nomeVendedor(m.responsavelId),
              " em ",
              m.data,
              " ",
              "\xB7 bateu pelo ",
              m.campo === "nome" ? "nome" : m.campo === "CNPJ" ? "CNPJ" : "site"
            ] })
          ] }, i)) })
        ] }) : form.nomeEmpresa.trim() || form.cnpj.trim() || form.site.trim() ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 px-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" }),
          "Nenhuma empresa igual encontrada \u2014 pode cadastrar."
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: () => setFormOpen(false), children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { onClick: salvar, disabled: !!duplicidade || checando, children: isEditing ? "Salvar altera\xE7\xF5es" : "Adicionar ao quadro" })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: importOpen, onOpenChange: setImportOpen, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-lg", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ClipboardPaste, { className: "w-5 h-5 text-primary" }),
        "Importar Resultado"
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground leading-relaxed", children: "Cole uma lista com o nome da empresa e o status, separados por tra\xE7o. Exemplo:" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "text-[11px] bg-muted rounded-lg p-2.5 text-muted-foreground overflow-x-auto", children: `Empresa A - Ativa
Empresa B - Inativa
Empresa C - Sem Cadastro` }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Textarea,
          {
            value: importText,
            onChange: (ev) => setImportText(ev.target.value),
            placeholder: "Cole sua lista aqui...",
            rows: 7,
            className: "text-xs",
            autoFocus: true
          }
        ),
        importText.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-1.5 text-[11px]", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { className: "bg-emerald-500 text-white hover:bg-emerald-500", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Users, { className: "w-2.5 h-2.5 mr-0.5" }),
              " ",
              importResumo.ativa,
              " Ativas (global)"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { className: "bg-amber-500 text-white hover:bg-amber-500", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.UserMinus, { className: "w-2.5 h-2.5 mr-0.5" }),
              " ",
              importResumo.inativa,
              " Inativas"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { className: "bg-blue-500 text-white hover:bg-blue-500", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Inbox, { className: "w-2.5 h-2.5 mr-0.5" }),
              " ",
              importResumo.sem_cadastro,
              " Sem Cadastro"
            ] }),
            importInvalidos.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { variant: "destructive", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertTriangle, { className: "w-2.5 h-2.5 mr-0.5" }),
              " ",
              importInvalidos.length,
              " n\xE3o reconhecida(s)"
            ] })
          ] }),
          importInvalidos.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "text-[10px] text-destructive/80 bg-destructive/5 rounded-md p-2", children: [
            "N\xE3o reconheci o status em: ",
            importInvalidos.map((p) => `"${p.raw}"`).join(", ")
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "text-[10px] text-muted-foreground bg-muted/50 rounded-md p-2.5 leading-relaxed", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Como funciona:" }),
          " as ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Ativas" }),
          " viram globais (todos os vendedores veem). As ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Inativas" }),
          " e ",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Sem Cadastro" }),
          " ficam no seu quadro. Empresas que voc\xEA j\xE1 tem s\xE3o atualizadas; nomes repetidos n\xE3o s\xE3o duplicados."
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: () => setImportOpen(false), disabled: importProcessing, children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Button,
          {
            onClick: confirmarImportacao,
            disabled: importProcessing || importValidos.length === 0,
            children: importProcessing ? "Importando..." : `Confirmar e atualizar (${importValidos.length})`
          }
        )
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, { open: excluirOpen, onOpenChange: (open) => {
      if (!open) {
        setExcluirOpen(false);
        setExcluirAlvo(null);
      }
    }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { className: "max-w-sm", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { className: "w-5 h-5 text-destructive" }),
        "Excluir empresa"
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-sm text-muted-foreground leading-relaxed", children: [
        "Tem certeza que deseja excluir ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { className: "text-foreground", children: excluirAlvo?.nomeEmpresa }),
        " do quadro de prospec\xE7\xE3o? Essa a\xE7\xE3o n\xE3o pode ser desfeita."
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogFooter, { className: "gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: () => {
          setExcluirOpen(false);
          setExcluirAlvo(null);
        }, children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { variant: "destructive", onClick: confirmarExclusao, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { className: "w-4 h-4 mr-1.5" }),
          " Excluir"
        ] })
      ] })
    ] }) })
  ] });
}
export {
  Prospeccao as default
};
