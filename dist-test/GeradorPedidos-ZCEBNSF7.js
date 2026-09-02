import {
  Badge
} from "./chunk-5CYV2TKQ.js";
import {
  Textarea
} from "./chunk-NJZ6DE5B.js";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "./chunk-PHFODL7F.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-PK23LZUI.js";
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
  cn,
  require_jsx_runtime,
  require_lucide_react,
  require_react,
  toast
} from "./chunk-DRE5VB34.js";
import {
  __toESM
} from "./chunk-IWXS4Z3P.js";

// src/pages/GeradorPedidos.tsx
var import_react = __toESM(require_react(), 1);
var import_lucide_react = __toESM(require_lucide_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
var MATERIAIS_LISTA = [
  "LINEAR",
  "CONVENCIONAL",
  "METALOCENO",
  "INDUSTRIAL",
  "ALTA",
  "CRISTAL",
  "LEITOSO",
  "COLORIDO",
  "EVA",
  "PP",
  "STRETCH",
  "PIGMENTO",
  "CANELA"
];
var MATERIAL_OUTROS = "__OUTROS__";
function materialEfetivo(item) {
  return item.material === MATERIAL_OUTROS ? item.materialOutros.trim() : item.material;
}
var formVazio = () => ({
  nomeEmpresa: "",
  cnpj: "",
  dataEmissao: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
  enderecoEntrega: "",
  itens: [{ id: "1", material: "", materialOutros: "", codigoInterno: "", quantidade: "", valorUnitario: "", ipi: "", icms: "" }],
  tipoFrete: "",
  condicaoPagamento: "",
  dataEntrega: "",
  periodoEntrega: "",
  observacoes: ""
});
function formatCNPJ(v) {
  const d = v.replace(/\D/g, "").slice(0, 14);
  return d.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2");
}
function formatCurrency(v) {
  const d = v.replace(/\D/g, "");
  if (!d) return "";
  return (parseInt(d, 10) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function parseCurrency(v) {
  return parseFloat(v.replace(/\./g, "").replace(",", ".")) || 0;
}
function novoItem() {
  return { id: Date.now().toString(), material: "", materialOutros: "", codigoInterno: "", quantidade: "", valorUnitario: "", ipi: "", icms: "" };
}
function calcItem(item) {
  const kg = parseFloat(item.quantidade) || 0;
  const vUnit = parseCurrency(item.valorUnitario);
  const subtotal = kg * vUnit;
  const ipiPct = (parseFloat(item.ipi) || 0) / 100;
  const icmsPct = (parseFloat(item.icms) || 0) / 100;
  const valorIPI = subtotal * ipiPct;
  const totalComIPI = subtotal + valorIPI;
  const valorICMS = subtotal * icmsPct;
  return { kg, subtotal, valorIPI, totalComIPI, valorICMS };
}
function validar(form) {
  const e = {};
  if (!form.nomeEmpresa.trim()) e.nomeEmpresa = "Informe o nome da empresa";
  if (!form.cnpj.trim() || form.cnpj.replace(/\D/g, "").length < 14) e.cnpj = "CNPJ inv\xE1lido";
  if (!form.dataEmissao) e.dataEmissao = "Informe a data de emiss\xE3o";
  if (!form.enderecoEntrega.trim()) e.enderecoEntrega = "Informe o endere\xE7o de entrega";
  if (!form.tipoFrete) e.tipoFrete = "Selecione o tipo de frete";
  if (!form.condicaoPagamento.trim()) e.condicaoPagamento = "Informe a condi\xE7\xE3o de pagamento";
  if (!form.dataEntrega) e.dataEntrega = "Informe a data de entrega";
  if (!form.periodoEntrega.trim()) e.periodoEntrega = "Informe o per\xEDodo de entrega";
  const validos = form.itens.filter((i) => materialEfetivo(i) && i.quantidade && i.valorUnitario);
  if (validos.length === 0) e.itens = "Adicione ao menos um material com material, quantidade e valor preenchidos";
  return e;
}
function calcTotaisGerais(form) {
  const itensValidos = form.itens.filter((i) => materialEfetivo(i) && i.quantidade && i.valorUnitario);
  const totalKg = itensValidos.reduce((acc, i) => acc + (parseFloat(i.quantidade) || 0), 0);
  const subtotal = itensValidos.reduce((acc, i) => acc + calcItem(i).subtotal, 0);
  const totalIPI = itensValidos.reduce((acc, i) => acc + calcItem(i).valorIPI, 0);
  const totalComIPI = subtotal + totalIPI;
  const totalICMS = itensValidos.reduce((acc, i) => acc + calcItem(i).valorICMS, 0);
  return { totalKg, subtotal, totalIPI, totalComIPI, totalICMS };
}
function fmtR(v) {
  return `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function fmtData(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
async function gerarObservacoesIA(form, obsRaw) {
  const apiKey = "testkey";
  if (!apiKey) throw new Error("Chave da OpenAI n\xE3o configurada.");
  const itensValidos = form.itens.filter((i) => materialEfetivo(i) && i.quantidade && i.valorUnitario);
  const resumoItens = itensValidos.map(
    (i) => `${materialEfetivo(i)}${i.codigoInterno ? ` (c\xF3d. ${i.codigoInterno})` : ""}: ${i.quantidade} kg a R$ ${i.valorUnitario}/kg, IPI ${i.ipi || 0}%${parseFloat(i.icms) > 0 ? `, ICMS ${i.icms}% incluso` : ""}`
  ).join("; ");
  const prompt = `Voc\xEA \xE9 um assistente de vendas comerciais de pol\xEDmeros (pl\xE1sticos).
Formate e melhore o texto de observa\xE7\xF5es para um pedido comercial profissional da empresa LORD Pol\xEDmeros.
Seja objetivo, claro e profissional. M\xE1ximo 3 frases curtas. N\xE3o invente informa\xE7\xF5es.

Dados do pedido:
- Cliente: ${form.nomeEmpresa} (CNPJ: ${form.cnpj})
- Itens: ${resumoItens}
- Entrega: ${fmtData(form.dataEntrega)}, per\xEDodo ${form.periodoEntrega}
- Frete: ${form.tipoFrete}
- Pagamento: ${form.condicaoPagamento}
- Endere\xE7o de entrega: ${form.enderecoEntrega}
- Observa\xE7\xF5es do vendedor: ${obsRaw || "(nenhuma)"}

Retorne APENAS o texto das observa\xE7\xF5es formatadas, sem prefixos ou explica\xE7\xF5es.`;
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 200,
      temperature: 0.3
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Erro OpenAI: ${res.status}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || obsRaw;
}
function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "";
  let curY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineH;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineH;
  }
  return curY;
}
function roundRect(ctx, x, y, w, h, r, fill, stroke, sw = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = sw;
    ctx.stroke();
  }
}
function gerarCanvas(form, obsFormatada) {
  const C = {
    azulEscuro: "#0D2B5E",
    // header / seção headers / tabela header
    azulMedio: "#1a3a6b",
    // gradiente header
    azulClaro: "#2B5EAF",
    // label azul, badge frete azul
    azulLabel: "#3B82F6",
    // texto label (CNPJ, DATA, etc)
    azulLinha: "#6B9FD4",
    // linha separadora header
    azulBg: "#E8F0FB",
    // fundo seção dados cliente
    branco: "#FFFFFF",
    cinzaLeve: "#F5F7FA",
    // fundo alternado linhas
    cinzaBorda: "#D1D9E6",
    // borda suave
    cinzaTexto: "#666E7A",
    // texto label pequeno
    pretoTexto: "#1A1A2E",
    // texto principal
    azulTotal: "#1B4F9B",
    // total c/ IPI na tabela (negrito azul)
    verde: "#1E6B35",
    // texto badge CIF
    verdeBg: "#27AE60",
    // fundo badge CIF (verde sólido)
    verdeBadge: "#FFFFFF",
    // texto dentro badge CIF
    ipiAzul: "#2563EB",
    // texto IPI% (azul)
    icmsGray: "#9CA3AF",
    // ICMS% (cinza)
    resumoBg: "#EBF2FF",
    // fundo resumo financeiro lado esquerdo
    totalBg: "#0D2B5E",
    // fundo total geral
    rodapeBg: "#F0F5FF"
    // fundo rodapé resumo
  };
  const t = calcTotaisGerais(form);
  const itensValidos = form.itens.filter((i) => materialEfetivo(i) && i.quantidade && i.valorUnitario);
  const hasICMS = itensValidos.some((i) => parseFloat(i.icms) > 0);
  const OBS_TEXT = obsFormatada.trim();
  const SCALE = 2;
  const W = 1200;
  const PAD = 40;
  const HEADER_H = 100;
  const INFO_H = 145;
  const SEC_H = 34;
  const TH_H = 36;
  const ROW_H = 42;
  const NOTA_H = 24;
  const GAP = 16;
  const FIN_LINHAS = 3 + (hasICMS ? 1 : 0);
  const FIN_H = Math.max(170, 40 + FIN_LINHAS * 34 + 50);
  const OBS_LINHAS = OBS_TEXT ? Math.ceil(OBS_TEXT.length / 120) + 1 : 0;
  const OBS_BODY_H = OBS_TEXT ? Math.max(70, OBS_LINHAS * 22 + 30) : 0;
  const OBS_TOTAL_H = OBS_TEXT ? SEC_H + OBS_BODY_H + GAP : 0;
  const RODAPE_H = 64;
  const FOOTER_H = 52;
  const H = HEADER_H + SEC_H + INFO_H + SEC_H + TH_H + itensValidos.length * ROW_H + (hasICMS ? NOTA_H : 0) + GAP + FIN_H + GAP + OBS_TOTAL_H + RODAPE_H + FOOTER_H;
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const ctx = canvas.getContext("2d");
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = C.branco;
  ctx.fillRect(0, 0, W, H);
  const hLine = (x1, yy, x2, color, lw = 1) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, yy);
    ctx.lineTo(x2, yy);
    ctx.stroke();
    ctx.restore();
  };
  const vLine = (xx, y1, y2, color, lw = 1) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(xx, y1);
    ctx.lineTo(xx, y2);
    ctx.stroke();
    ctx.restore();
  };
  const grad = ctx.createLinearGradient(0, 0, 0, HEADER_H);
  grad.addColorStop(0, "#0D2B5E");
  grad.addColorStop(1, "#112F68");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HEADER_H);
  ctx.fillStyle = "#4A90D9";
  ctx.fillRect(0, HEADER_H - 3, W, 3);
  ctx.font = 'bold 58px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText("LORD", PAD, 68);
  ctx.font = "13px Arial, sans-serif";
  ctx.fillStyle = "#7EB3E0";
  ctx.letterSpacing = "3px";
  ctx.fillText("POL\xCDMEROS", PAD + 2, 86);
  ctx.letterSpacing = "0px";
  vLine(W / 2, 20, HEADER_H - 20, "rgba(255,255,255,0.25)", 1);
  ctx.font = "bold 28px Arial, sans-serif";
  ctx.fillStyle = C.branco;
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("PEDIDO COMERCIAL", W - PAD, 52);
  ctx.font = "13px Arial, sans-serif";
  ctx.fillStyle = "#A8C8E8";
  ctx.fillText(`Emiss\xE3o: ${fmtData(form.dataEmissao)}`, W - PAD, 72);
  ctx.textAlign = "left";
  let y = HEADER_H;
  ctx.fillStyle = C.azulBg;
  ctx.fillRect(0, y, W, SEC_H);
  hLine(0, y, W, C.cinzaBorda, 1);
  ctx.fillStyle = C.azulClaro;
  ctx.font = "bold 14px Arial";
  ctx.textBaseline = "middle";
  ctx.fillText("\u2022", PAD, y + SEC_H / 2);
  ctx.font = "bold 11px Arial, sans-serif";
  ctx.fillStyle = C.azulEscuro;
  ctx.fillText(" DADOS DO CLIENTE", PAD + 14, y + SEC_H / 2);
  hLine(0, y + SEC_H, W, C.cinzaBorda, 1);
  y += SEC_H;
  ctx.fillStyle = C.branco;
  ctx.fillRect(0, y, W, INFO_H);
  const lbl = (txt, lx, ly) => {
    ctx.font = "bold 9px Arial, sans-serif";
    ctx.fillStyle = C.azulLabel;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText(txt, lx, ly);
  };
  const val = (txt, lx, ly, size = 13, bold = false, color = C.pretoTexto) => {
    ctx.font = `${bold ? "bold " : ""}${size}px Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText(txt, lx, ly);
  };
  const col1x = PAD;
  const col2x = W - PAD - 260;
  const r1y = y + 16;
  const r2y = r1y + 46;
  const r3y = r2y + 44;
  lbl("EMPRESA / CLIENTE", col1x, r1y);
  val(form.nomeEmpresa.toUpperCase(), col1x, r1y + 13, 16, true);
  lbl("CNPJ", col2x, r1y);
  val(form.cnpj, col2x, r1y + 13, 13);
  lbl("ENDERE\xC7O DE ENTREGA", col1x, r2y);
  val(form.enderecoEntrega, col1x, r2y + 13, 13);
  const c3a = col1x;
  const c3b = col1x + 180;
  const c3c = col1x + 380;
  const c3d = W - PAD - 100;
  lbl("DATA DE ENTREGA", c3a, r3y);
  val(fmtData(form.dataEntrega), c3a, r3y + 13, 13);
  lbl("PER\xCDODO", c3b, r3y);
  val(form.periodoEntrega, c3b, r3y + 13, 13);
  lbl("CONDI\xC7\xC3O DE PAGAMENTO", c3c, r3y);
  val(form.condicaoPagamento, c3c, r3y + 13, 13);
  lbl("FRETE", c3d, r3y);
  const freteBg = form.tipoFrete === "CIF" ? C.verdeBg : C.azulClaro;
  roundRect(ctx, c3d, r3y + 11, 52, 22, 4, freteBg);
  ctx.font = "bold 11px Arial, sans-serif";
  ctx.fillStyle = C.branco;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(form.tipoFrete, c3d + 26, r3y + 22);
  ctx.textAlign = "left";
  hLine(0, y + INFO_H, W, C.cinzaBorda, 1);
  y += INFO_H;
  ctx.fillStyle = C.azulBg;
  ctx.fillRect(0, y, W, SEC_H);
  hLine(0, y, W, C.cinzaBorda, 1);
  ctx.fillStyle = C.azulClaro;
  ctx.font = "bold 14px Arial";
  ctx.textBaseline = "middle";
  ctx.fillText("\u2022", PAD, y + SEC_H / 2);
  ctx.font = "bold 11px Arial, sans-serif";
  ctx.fillStyle = C.azulEscuro;
  ctx.fillText(" ITENS DO PEDIDO", PAD + 14, y + SEC_H / 2);
  y += SEC_H;
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(0, y, W, TH_H);
  const TCOLS = [
    { label: "MATERIAL", x: PAD, w: 155 },
    { label: "C\xD3D.", x: PAD + 155, w: 90 },
    { label: "QTD (kg)", x: PAD + 245, w: 95 },
    { label: "VLR UNIT/kg", x: PAD + 340, w: 110 },
    { label: "IPI %", x: PAD + 450, w: 70 },
    { label: "VALOR IPI", x: PAD + 520, w: 130 },
    { label: "ICMS %", x: PAD + 650, w: 80 },
    { label: "TOTAL C/ IPI", x: PAD + 730, w: W - PAD - 730 }
  ];
  ctx.font = "bold 9.5px Arial, sans-serif";
  ctx.fillStyle = C.branco;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  TCOLS.forEach((c) => ctx.fillText(c.label, c.x, y + TH_H / 2));
  y += TH_H;
  itensValidos.forEach((item, idx) => {
    const ci = calcItem(item);
    const bg = idx % 2 === 0 ? C.branco : C.cinzaLeve;
    ctx.fillStyle = bg;
    ctx.fillRect(0, y, W, ROW_H);
    hLine(0, y + ROW_H, W, C.cinzaBorda, 0.5);
    const ry2 = y + ROW_H / 2;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.font = "bold 13px Arial, sans-serif";
    ctx.fillStyle = C.pretoTexto;
    ctx.fillText(materialEfetivo(item), TCOLS[0].x, ry2);
    ctx.font = "12px Arial, sans-serif";
    ctx.fillStyle = C.cinzaTexto;
    ctx.fillText(item.codigoInterno || "\u2014", TCOLS[1].x, ry2);
    const qtd = parseFloat(item.quantidade) || 0;
    ctx.fillStyle = C.pretoTexto;
    ctx.fillText(qtd.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 }), TCOLS[2].x, ry2);
    ctx.fillText(
      `R$ ${parseCurrency(item.valorUnitario).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      TCOLS[3].x,
      ry2
    );
    const ipiNum = parseFloat(item.ipi) || 0;
    ctx.font = "bold 12px Arial, sans-serif";
    ctx.fillStyle = C.ipiAzul;
    ctx.fillText(ipiNum > 0 ? `${ipiNum}%` : "\u2014", TCOLS[4].x, ry2);
    ctx.font = "12px Arial, sans-serif";
    ctx.fillStyle = C.pretoTexto;
    ctx.fillText(fmtR(ci.valorIPI), TCOLS[5].x, ry2);
    const icmsNum = parseFloat(item.icms) || 0;
    ctx.font = "11px Arial, sans-serif";
    ctx.fillStyle = C.icmsGray;
    ctx.fillText(icmsNum > 0 ? `${icmsNum}%*` : "\u2014", TCOLS[6].x, ry2);
    ctx.font = "bold 13px Arial, sans-serif";
    ctx.fillStyle = C.azulTotal;
    ctx.fillText(fmtR(ci.totalComIPI), TCOLS[7].x, ry2);
    y += ROW_H;
  });
  if (hasICMS) {
    ctx.fillStyle = C.cinzaLeve;
    ctx.fillRect(0, y, W, NOTA_H);
    ctx.font = "italic 10px Arial, sans-serif";
    ctx.fillStyle = C.cinzaTexto;
    ctx.textBaseline = "middle";
    ctx.fillText("* ICMS j\xE1 incluso no pre\xE7o unit\xE1rio \u2014 valor apresentado para fins informativos", PAD, y + NOTA_H / 2);
    y += NOTA_H;
  }
  hLine(0, y, W, C.cinzaBorda, 1);
  y += GAP;
  const LEFT_W = 300;
  const RIGHT_W = W - PAD - LEFT_W - GAP - PAD;
  const LEFT_X = PAD;
  const RIGHT_X = PAD + LEFT_W + GAP;
  roundRect(ctx, LEFT_X, y, LEFT_W, FIN_H, 6, C.resumoBg, C.cinzaBorda, 1);
  const KG_PAD = 20;
  ctx.font = "10px Arial, sans-serif";
  ctx.fillStyle = C.azulLabel;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText("TOTAL EM KG", LEFT_X + KG_PAD, y + KG_PAD);
  ctx.font = "bold 34px Arial, sans-serif";
  ctx.fillStyle = C.pretoTexto;
  ctx.fillText(
    `${t.totalKg.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} kg`,
    LEFT_X + KG_PAD,
    y + KG_PAD + 16
  );
  ctx.font = "10px Arial, sans-serif";
  ctx.fillStyle = C.azulLabel;
  ctx.fillText("TIPO DE FRETE", LEFT_X + KG_PAD, y + KG_PAD + 62);
  const freteBg2 = form.tipoFrete === "CIF" ? C.verdeBg : C.azulClaro;
  roundRect(ctx, LEFT_X + KG_PAD, y + KG_PAD + 78, 60, 26, 4, freteBg2);
  ctx.font = "bold 12px Arial, sans-serif";
  ctx.fillStyle = C.branco;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(form.tipoFrete, LEFT_X + KG_PAD + 30, y + KG_PAD + 91);
  ctx.textAlign = "left";
  roundRect(ctx, RIGHT_X, y, RIGHT_W, FIN_H, 6, C.branco, C.cinzaBorda, 1);
  ctx.fillStyle = C.azulEscuro;
  ctx.beginPath();
  ctx.roundRect(RIGHT_X, y, RIGHT_W, 36, [6, 6, 0, 0]);
  ctx.fill();
  ctx.font = "bold 11px Arial, sans-serif";
  ctx.fillStyle = C.branco;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("RESUMO FINANCEIRO", RIGHT_X + 16, y + 18);
  let fy = y + 36 + 10;
  const finRow = (label, valor, negrito = false, cor = C.pretoTexto) => {
    ctx.textBaseline = "top";
    ctx.font = "11px Arial, sans-serif";
    ctx.fillStyle = C.cinzaTexto;
    ctx.textAlign = "left";
    ctx.fillText(label, RIGHT_X + 16, fy);
    ctx.font = negrito ? "bold 13px Arial, sans-serif" : "12px Arial, sans-serif";
    ctx.fillStyle = cor;
    ctx.textAlign = "right";
    ctx.fillText(valor, RIGHT_X + RIGHT_W - 16, fy);
    ctx.textAlign = "left";
    fy += 32;
  };
  finRow("Subtotal de materiais", fmtR(t.subtotal));
  finRow("Total IPI", fmtR(t.totalIPI));
  finRow("Total com IPI", fmtR(t.totalComIPI), true, C.azulTotal);
  if (hasICMS) {
    finRow("ICMS (informativo \u2014 incluso no pre\xE7o)", fmtR(t.totalICMS), false, C.icmsGray);
  }
  hLine(RIGHT_X + 16, fy - 4, RIGHT_X + RIGHT_W - 16, C.cinzaBorda, 1);
  const TG_H = 50;
  roundRect(ctx, RIGHT_X, fy + 4, RIGHT_W, TG_H, [0, 0, 6, 6], C.azulEscuro);
  ctx.font = "bold 11px Arial, sans-serif";
  ctx.fillStyle = "#A8C8E8";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("TOTAL GERAL DO PEDIDO", RIGHT_X + 16, fy + 4 + TG_H / 2);
  ctx.font = "bold 20px Arial, sans-serif";
  ctx.fillStyle = C.branco;
  ctx.textAlign = "right";
  ctx.fillText(fmtR(t.totalComIPI), RIGHT_X + RIGHT_W - 16, fy + 4 + TG_H / 2);
  ctx.textAlign = "left";
  y += FIN_H + GAP;
  if (OBS_TEXT) {
    ctx.fillStyle = C.azulBg;
    ctx.fillRect(0, y, W, SEC_H);
    hLine(0, y, W, C.cinzaBorda, 1);
    ctx.fillStyle = C.azulClaro;
    ctx.font = "bold 14px Arial";
    ctx.textBaseline = "middle";
    ctx.fillText("\u2022", PAD, y + SEC_H / 2);
    ctx.font = "bold 11px Arial, sans-serif";
    ctx.fillStyle = C.azulEscuro;
    ctx.fillText(" OBSERVA\xC7\xD5ES", PAD + 14, y + SEC_H / 2);
    hLine(0, y + SEC_H, W, C.cinzaBorda, 1);
    y += SEC_H;
    ctx.fillStyle = C.branco;
    ctx.fillRect(0, y, W, OBS_BODY_H);
    ctx.font = "12px Arial, sans-serif";
    ctx.fillStyle = "#333344";
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    wrapText(ctx, OBS_TEXT, PAD, y + 16, W - PAD * 2, 22);
    hLine(0, y + OBS_BODY_H, W, C.cinzaBorda, 1);
    y += OBS_BODY_H + GAP;
  }
  ctx.fillStyle = C.rodapeBg;
  ctx.fillRect(0, y, W, RODAPE_H);
  hLine(0, y, W, C.cinzaBorda, 1);
  hLine(0, y + RODAPE_H, W, C.cinzaBorda, 1);
  const rodCols = [
    { lbl: "PAGAMENTO", val: form.condicaoPagamento },
    { lbl: "FRETE", val: form.tipoFrete },
    { lbl: "ENTREGA", val: `${fmtData(form.dataEntrega)}${form.periodoEntrega ? " \u2014 " + form.periodoEntrega : ""}` },
    { lbl: "ENDERE\xC7O", val: form.enderecoEntrega }
  ];
  const rcW = (W - PAD * 2) / rodCols.length;
  rodCols.forEach((rc, idx) => {
    const rx = PAD + idx * rcW;
    ctx.font = "bold 9px Arial, sans-serif";
    ctx.fillStyle = C.azulLabel;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText(rc.lbl, rx, y + 14);
    ctx.font = "12px Arial, sans-serif";
    ctx.fillStyle = C.pretoTexto;
    const maxW2 = rcW - 10;
    let txt = rc.val;
    while (ctx.measureText(txt).width > maxW2 && txt.length > 0) {
      txt = txt.slice(0, -1);
    }
    if (txt !== rc.val) txt += "\u2026";
    ctx.fillText(txt, rx, y + 27);
    if (idx < rodCols.length - 1) {
      vLine(rx + rcW, y + 10, y + RODAPE_H - 10, C.cinzaBorda, 1);
    }
  });
  y += RODAPE_H;
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(0, y, W, FOOTER_H);
  ctx.font = "bold 13px Arial, sans-serif";
  ctx.fillStyle = C.branco;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("LORD POL\xCDMEROS", PAD, y + FOOTER_H / 2 - 8);
  ctx.font = "11px Arial, sans-serif";
  ctx.fillStyle = "#7EB3E0";
  ctx.fillText("www.lord.com.br", PAD, y + FOOTER_H / 2 + 10);
  const dataGeracao = (/* @__PURE__ */ new Date()).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  ctx.font = "10px Arial, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.textAlign = "center";
  ctx.fillText(`Documento gerado em ${dataGeracao} | BlueResin CRM`, W / 2, y + FOOTER_H / 2);
  ctx.font = "bold 11px Arial, sans-serif";
  ctx.fillStyle = C.branco;
  ctx.textAlign = "right";
  ctx.fillText("Pedido Comercial", W - PAD, y + FOOTER_H / 2 - 8);
  ctx.font = "10px Arial, sans-serif";
  ctx.fillStyle = "#7EB3E0";
  ctx.fillText(`Emiss\xE3o: ${fmtData(form.dataEmissao)}`, W - PAD, y + FOOTER_H / 2 + 10);
  ctx.textAlign = "left";
  return canvas;
}
function GeradorPedidos() {
  const [formularioAberto, setFormularioAberto] = (0, import_react.useState)(false);
  const [form, setForm] = (0, import_react.useState)(formVazio());
  const [erros, setErros] = (0, import_react.useState)({});
  const [gerando, setGerando] = (0, import_react.useState)(false);
  const [etapaGeracao, setEtapaGeracao] = (0, import_react.useState)("");
  const [previewUrl, setPreviewUrl] = (0, import_react.useState)(null);
  const canvasRef = (0, import_react.useRef)(null);
  const abrirFormulario = () => {
    setForm(formVazio());
    setErros({});
    setPreviewUrl(null);
    setFormularioAberto(true);
  };
  const fecharFormulario = () => {
    setFormularioAberto(false);
    setPreviewUrl(null);
    setErros({});
  };
  const atualizar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: void 0 }));
  };
  const atualizarItem = (id, campo, valor) => {
    setForm((f) => ({ ...f, itens: f.itens.map((i) => i.id === id ? { ...i, [campo]: valor } : i) }));
    if (erros.itens) setErros((e) => ({ ...e, itens: void 0 }));
  };
  const adicionarItem = () => setForm((f) => ({ ...f, itens: [...f.itens, novoItem()] }));
  const removerItem = (id) => {
    setForm((f) => ({ ...f, itens: f.itens.length > 1 ? f.itens.filter((i) => i.id !== id) : f.itens }));
  };
  const handleGerar = async () => {
    const novosErros = validar(form);
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      toast.error("Preencha todos os campos obrigat\xF3rios antes de gerar o pedido.");
      return;
    }
    setGerando(true);
    let obsFormatada = form.observacoes;
    try {
      setEtapaGeracao("Processando com IA...");
      try {
        obsFormatada = await gerarObservacoesIA(form, form.observacoes);
      } catch (err) {
        console.warn("IA indispon\xEDvel, usando observa\xE7\xF5es originais:", err);
      }
      setEtapaGeracao("Montando o pedido...");
      await new Promise((r) => setTimeout(r, 60));
      const canvas = gerarCanvas(form, obsFormatada);
      canvasRef.current = canvas;
      setPreviewUrl(canvas.toDataURL("image/png"));
      setFormularioAberto(false);
      toast.success("Pedido gerado com sucesso!");
    } catch {
      toast.error("Erro ao gerar o pedido. Tente novamente.");
    } finally {
      setGerando(false);
      setEtapaGeracao("");
    }
  };
  const baixarPNG = () => {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.download = `pedido-${form.nomeEmpresa.replace(/\s+/g, "-").toLowerCase()}-${form.dataEmissao}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
    toast.success("Imagem PNG baixada!");
  };
  const baixarPDF = async () => {
    if (!canvasRef.current) return;
    try {
      const { jsPDF } = await import("./jspdf.node.min-LOJQAPYN.js");
      const canvas = canvasRef.current;
      const imgData = canvas.toDataURL("image/png");
      const W_MM = 297;
      const H_MM = canvas.height / canvas.width * W_MM;
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: [W_MM, H_MM] });
      pdf.addImage(imgData, "PNG", 0, 0, W_MM, H_MM);
      pdf.save(`pedido-${form.nomeEmpresa.replace(/\s+/g, "-").toLowerCase()}-${form.dataEmissao}.pdf`);
      toast.success("PDF baixado com sucesso!");
    } catch {
      toast.error("Erro ao gerar PDF. Tente novamente.");
    }
  };
  const totais = calcTotaisGerais(form);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "p-6 max-w-5xl mx-auto space-y-6", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { className: "text-2xl font-bold text-foreground", children: "Gerador de Pedidos" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm text-muted-foreground mt-1", children: "Gere pedidos comerciais profissionais no padr\xE3o LORD com IA" })
      ] }),
      !formularioAberto && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { onClick: abrirFormulario, className: "gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { className: "w-4 h-4" }),
        "Gerar Arte"
      ] })
    ] }),
    !formularioAberto && !previewUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { className: "border-dashed", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "flex flex-col items-center justify-center py-16 gap-4", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.FileText, { className: "w-8 h-8 text-primary" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "text-center", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-base font-semibold text-foreground", children: "Nenhum pedido gerado" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm text-muted-foreground mt-1", children: "Preencha os dados e gere seu pedido comercial com IA" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { onClick: abrirFormulario, variant: "outline", className: "gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { className: "w-4 h-4" }),
        "Gerar Arte"
      ] })
    ] }) }),
    formularioAberto && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-5", children: [
      Object.keys(erros).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/30", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "w-5 h-5 text-destructive shrink-0 mt-0.5" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-sm font-semibold text-destructive", children: "Campos obrigat\xF3rios n\xE3o preenchidos" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-destructive/80 mt-0.5", children: "Preencha todos os campos destacados antes de gerar a arte." })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { className: "pb-3", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Building2, { className: "w-4 h-4 text-primary" }) }),
          "Dados do Cliente"
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "grid grid-cols-1 md:grid-cols-2 gap-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, { htmlFor: "nomeEmpresa", children: [
              "Nome da Empresa ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-destructive", children: "*" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              Input,
              {
                id: "nomeEmpresa",
                placeholder: "Ex: Empresa XYZ Ltda",
                value: form.nomeEmpresa,
                onChange: (e) => atualizar("nomeEmpresa", e.target.value),
                className: cn(erros.nomeEmpresa && "border-destructive")
              }
            ),
            erros.nomeEmpresa && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-destructive flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "w-3 h-3" }),
              erros.nomeEmpresa
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, { htmlFor: "cnpj", className: "flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Hash, { className: "w-3.5 h-3.5 text-muted-foreground" }),
              "CNPJ ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-destructive", children: "*" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              Input,
              {
                id: "cnpj",
                placeholder: "00.000.000/0000-00",
                value: form.cnpj,
                onChange: (e) => atualizar("cnpj", formatCNPJ(e.target.value)),
                className: cn(erros.cnpj && "border-destructive")
              }
            ),
            erros.cnpj && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-destructive flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "w-3 h-3" }),
              erros.cnpj
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, { htmlFor: "dataEmissao", className: "flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Calendar, { className: "w-3.5 h-3.5 text-muted-foreground" }),
              "Data de Emiss\xE3o ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-destructive", children: "*" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              Input,
              {
                id: "dataEmissao",
                type: "date",
                value: form.dataEmissao,
                onChange: (e) => atualizar("dataEmissao", e.target.value),
                className: cn(erros.dataEmissao && "border-destructive")
              }
            ),
            erros.dataEmissao && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-destructive flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "w-3 h-3" }),
              erros.dataEmissao
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, { htmlFor: "enderecoEntrega", className: "flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.MapPin, { className: "w-3.5 h-3.5 text-muted-foreground" }),
              "Endere\xE7o de Entrega ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-destructive", children: "*" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              Input,
              {
                id: "enderecoEntrega",
                placeholder: "Rua, n\xFAmero, bairro, cidade - UF",
                value: form.enderecoEntrega,
                onChange: (e) => atualizar("enderecoEntrega", e.target.value),
                className: cn(erros.enderecoEntrega && "border-destructive")
              }
            ),
            erros.enderecoEntrega && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-destructive flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "w-3 h-3" }),
              erros.enderecoEntrega
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, { className: "pb-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, { className: "flex items-center gap-2 text-base", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Package, { className: "w-4 h-4 text-primary" }) }),
              "Materiais do Pedido"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { variant: "outline", size: "sm", onClick: adicionarItem, className: "gap-1.5 h-8 text-xs", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { className: "w-3.5 h-3.5" }),
              "Adicionar Material"
            ] })
          ] }),
          erros.itens && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-destructive flex items-center gap-1 mt-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "w-3 h-3" }),
            erros.itens
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "space-y-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "hidden lg:grid grid-cols-[2fr_1.1fr_0.9fr_1.1fr_0.7fr_0.7fr_auto] gap-2 px-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wide", children: "Material" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wide", children: "C\xF3d. Interno" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wide", children: "Qtd (kg)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wide", children: "Valor/kg (R$)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wide", children: "IPI %" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wide", children: [
              "ICMS % ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "normal-case font-normal", children: "(inf.)" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-8" })
          ] }),
          form.itens.map((item) => {
            const ci = calcItem(item);
            const matEf = materialEfetivo(item);
            const temDados = matEf && item.quantidade && item.valorUnitario;
            const ehOutros = item.material === MATERIAL_OUTROS;
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: cn(
              "rounded-xl border p-3 space-y-3",
              erros.itens && (!matEf || !item.quantidade || !item.valorUnitario) ? "border-destructive/40 bg-destructive/5" : "border-border bg-muted/30"
            ), children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid grid-cols-1 lg:grid-cols-[2fr_1.1fr_0.9fr_1.1fr_0.7fr_0.7fr_auto] gap-2", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "lg:hidden text-xs text-muted-foreground", children: "Material" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: item.material, onValueChange: (v) => atualizarItem(item.id, "material", v), children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { className: cn("h-9", erros.itens && !matEf && "border-destructive"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Selecionar" }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [
                      MATERIAIS_LISTA.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: m, children: m }, m)),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: MATERIAL_OUTROS, children: "OUTROS..." })
                    ] })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "lg:hidden text-xs text-muted-foreground", children: "C\xF3d. Interno" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    Input,
                    {
                      placeholder: "Ex: 001234",
                      value: item.codigoInterno,
                      onChange: (e) => atualizarItem(item.id, "codigoInterno", e.target.value),
                      className: "h-9"
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "lg:hidden text-xs text-muted-foreground", children: "Qtd (kg)" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    Input,
                    {
                      type: "number",
                      placeholder: "0",
                      min: "0",
                      step: "0.01",
                      value: item.quantidade,
                      onChange: (e) => atualizarItem(item.id, "quantidade", e.target.value),
                      className: cn("h-9", erros.itens && !item.quantidade && "border-destructive")
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "lg:hidden text-xs text-muted-foreground", children: "Valor/kg (R$)" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    Input,
                    {
                      placeholder: "0,00",
                      value: item.valorUnitario,
                      onChange: (e) => atualizarItem(item.id, "valorUnitario", formatCurrency(e.target.value)),
                      className: cn("h-9", erros.itens && !item.valorUnitario && "border-destructive")
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "lg:hidden text-xs text-muted-foreground", children: "IPI %" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    Input,
                    {
                      type: "number",
                      placeholder: "0",
                      min: "0",
                      max: "100",
                      step: "0.01",
                      value: item.ipi,
                      onChange: (e) => atualizarItem(item.id, "ipi", e.target.value),
                      className: "h-9"
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "lg:hidden text-xs text-muted-foreground", children: "ICMS % (informativo)" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    Input,
                    {
                      type: "number",
                      placeholder: "0",
                      min: "0",
                      max: "100",
                      step: "0.01",
                      value: item.icms,
                      onChange: (e) => atualizarItem(item.id, "icms", e.target.value),
                      className: "h-9"
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex items-end justify-end lg:justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  Button,
                  {
                    variant: "ghost",
                    size: "icon",
                    className: "h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10",
                    onClick: () => removerItem(item.id),
                    disabled: form.itens.length === 1,
                    children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { className: "w-4 h-4" })
                  }
                ) })
              ] }),
              ehOutros && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label, { className: "text-xs text-muted-foreground", children: "Nome do material (n\xE3o cadastrado)" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  Input,
                  {
                    placeholder: "Digite o nome do material",
                    value: item.materialOutros,
                    onChange: (e) => atualizarItem(item.id, "materialOutros", e.target.value),
                    className: cn("h-9", erros.itens && !matEf && "border-destructive")
                  }
                )
              ] }),
              temDados && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap gap-2 pt-1 border-t border-border/60", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { variant: "secondary", className: "text-xs", children: [
                  "Subtotal: ",
                  fmtR(ci.subtotal)
                ] }),
                (parseFloat(item.ipi) || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { variant: "secondary", className: "text-xs", children: [
                  "+ IPI: ",
                  fmtR(ci.valorIPI)
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { className: "text-xs", children: [
                  "Total c/ IPI: ",
                  fmtR(ci.totalComIPI)
                ] }),
                (parseFloat(item.icms) || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { variant: "outline", className: "text-xs text-muted-foreground", children: [
                  "ICMS ",
                  item.icms,
                  "% \u2014 incluso no pre\xE7o"
                ] })
              ] })
            ] }, item.id);
          }),
          totais.subtotal > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-wrap justify-end gap-3 pt-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { variant: "outline", className: "text-xs gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Package, { className: "w-3 h-3" }),
              totais.totalKg.toLocaleString("pt-BR", { maximumFractionDigits: 2 }),
              " kg"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { variant: "outline", className: "text-xs gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.DollarSign, { className: "w-3 h-3" }),
              "Subtotal: ",
              fmtR(totais.subtotal)
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { className: "text-xs gap-1", children: [
              "Total c/ IPI: ",
              fmtR(totais.totalComIPI)
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { className: "pb-3", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CreditCard, { className: "w-4 h-4 text-primary" }) }),
          "Condi\xE7\xF5es Comerciais"
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, { htmlFor: "condicaoPagamento", className: "flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.CreditCard, { className: "w-3.5 h-3.5 text-muted-foreground" }),
              "Cond. Pagamento ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-destructive", children: "*" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              Input,
              {
                id: "condicaoPagamento",
                placeholder: "Ex: 30/60 dias, 28 DDL...",
                value: form.condicaoPagamento,
                onChange: (e) => atualizar("condicaoPagamento", e.target.value),
                className: cn(erros.condicaoPagamento && "border-destructive")
              }
            ),
            erros.condicaoPagamento && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-destructive flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "w-3 h-3" }),
              erros.condicaoPagamento
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, { className: "flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Truck, { className: "w-3.5 h-3.5 text-muted-foreground" }),
              "Frete ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-destructive", children: "*" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: form.tipoFrete, onValueChange: (v) => atualizar("tipoFrete", v), children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectTrigger, { className: cn(erros.tipoFrete && "border-destructive"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: "Selecionar" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "FOB", children: "FOB \u2014 por conta do comprador" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItem, { value: "CIF", children: "CIF \u2014 por conta do vendedor" })
              ] })
            ] }),
            erros.tipoFrete && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-destructive flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "w-3 h-3" }),
              erros.tipoFrete
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, { htmlFor: "dataEntrega", className: "flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Calendar, { className: "w-3.5 h-3.5 text-muted-foreground" }),
              "Data de Entrega ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-destructive", children: "*" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              Input,
              {
                id: "dataEntrega",
                type: "date",
                value: form.dataEntrega,
                onChange: (e) => atualizar("dataEntrega", e.target.value),
                className: cn(erros.dataEntrega && "border-destructive")
              }
            ),
            erros.dataEntrega && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-destructive flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "w-3 h-3" }),
              erros.dataEntrega
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Label, { htmlFor: "periodoEntrega", className: "flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Calendar, { className: "w-3.5 h-3.5 text-muted-foreground" }),
              "Per\xEDodo de Entrega ",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-destructive", children: "*" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              Input,
              {
                id: "periodoEntrega",
                placeholder: "Ex: Manh\xE3, Tarde, Integral",
                value: form.periodoEntrega,
                onChange: (e) => atualizar("periodoEntrega", e.target.value),
                className: cn(erros.periodoEntrega && "border-destructive")
              }
            ),
            erros.periodoEntrega && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-destructive flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.AlertCircle, { className: "w-3 h-3" }),
              erros.periodoEntrega
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { className: "pb-3", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, { className: "flex items-center gap-2 text-base", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ClipboardList, { className: "w-4 h-4 text-primary" }) }),
          "Observa\xE7\xF5es",
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, { variant: "secondary", className: "text-xs gap-1 ml-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Sparkles, { className: "w-3 h-3" }),
            "Aprimorado pela IA"
          ] })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Textarea,
            {
              placeholder: "Digite suas observa\xE7\xF5es livremente. A IA ir\xE1 format\xE1-las de forma profissional no pedido...",
              value: form.observacoes,
              onChange: (e) => atualizar("observacoes", e.target.value),
              rows: 3,
              className: "resize-none"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-xs text-muted-foreground mt-2 flex items-center gap-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Sparkles, { className: "w-3 h-3" }),
            "A IA ir\xE1 formatar e melhorar o texto das observa\xE7\xF5es automaticamente ao gerar o pedido."
          ] })
        ] })
      ] }),
      totais.subtotal > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { className: "border-primary/20 bg-primary/5", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { className: "pb-2", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, { className: "text-sm font-semibold text-primary", children: "Resumo do Pedido" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1.5 text-sm", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex justify-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-muted-foreground", children: "Subtotal de Materiais" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-medium", children: fmtR(totais.subtotal) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex justify-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-muted-foreground", children: "Total IPI" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-medium", children: fmtR(totais.totalIPI) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex justify-between font-semibold border-t border-primary/20 pt-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-foreground", children: "Total com IPI" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-primary", children: fmtR(totais.totalComIPI) })
          ] }),
          totais.totalICMS > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex justify-between text-xs text-muted-foreground", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "ICMS informativo (j\xE1 incluso no pre\xE7o)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: fmtR(totais.totalICMS) })
          ] }),
          form.tipoFrete && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex justify-between text-xs text-muted-foreground border-t border-primary/10 pt-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Frete" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "font-medium", children: form.tipoFrete })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex justify-between text-xs text-muted-foreground", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total em kg" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
              totais.totalKg.toLocaleString("pt-BR", { maximumFractionDigits: 2 }),
              " kg"
            ] })
          ] })
        ] }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between gap-3 pb-6", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { variant: "outline", onClick: fecharFormulario, className: "gap-2", disabled: gerando, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-4 h-4" }),
          "Cancelar"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { onClick: handleGerar, disabled: gerando, className: "gap-2 min-w-52", children: gerando ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" }),
          etapaGeracao || "Aguarde..."
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Sparkles, { className: "w-4 h-4" }),
          "Gerar Pedido com IA",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ChevronRight, { className: "w-4 h-4" })
        ] }) })
      ] })
    ] }),
    previewUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-4", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { className: "border-primary/30", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { className: "pb-3", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, { className: "flex items-center gap-2 text-base", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { className: "w-4 h-4 text-primary" }) }),
            "Preview do Pedido"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { variant: "outline", size: "sm", onClick: baixarPNG, className: "gap-1.5 h-8 text-xs", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ImageIcon, { className: "w-3.5 h-3.5" }),
              "PNG"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { size: "sm", onClick: baixarPDF, className: "gap-1.5 h-8 text-xs", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Download, { className: "w-3.5 h-3.5" }),
              "PDF"
            ] })
          ] })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, { className: "p-0 overflow-hidden rounded-b-xl", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { src: previewUrl, alt: "Preview do pedido", className: "w-full h-auto block" }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between gap-3 pb-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { variant: "outline", onClick: abrirFormulario, className: "gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { className: "w-4 h-4" }),
          "Novo Pedido"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { variant: "outline", onClick: baixarPNG, className: "gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ImageIcon, { className: "w-4 h-4" }),
            "Baixar PNG"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { onClick: baixarPDF, className: "gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Download, { className: "w-4 h-4" }),
            "Baixar PDF"
          ] })
        ] })
      ] })
    ] })
  ] });
}
export {
  MATERIAL_OUTROS,
  GeradorPedidos as default
};
