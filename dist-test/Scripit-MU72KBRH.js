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

// src/pages/Scripit.tsx
var import_react = __toESM(require_react(), 1);
var import_lucide_react = __toESM(require_lucide_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
var NODE_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
  "#f97316",
  "#6366f1"
];
var EDGE_COLORS = ["#94a3b8", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];
var DEFAULT_NODE = {
  text: "Novo bal\xE3o",
  color: "#3b82f6",
  shape: "rounded",
  fontSize: 14,
  bold: false,
  width: 140,
  height: 44
};
function uid() {
  return Math.random().toString(36).substr(2, 9);
}
function getNodeCenter(n) {
  const h = n.height ?? 44;
  return { x: n.x + n.width / 2, y: n.y + h / 2 };
}
function getNodeRect(n) {
  return { x: n.x, y: n.y, w: n.width, h: n.height ?? 44 };
}
function edgePoint(from, to) {
  const fc = getNodeCenter(from);
  const tc = getNodeCenter(to);
  const dx = tc.x - fc.x;
  const dy = tc.y - fc.y;
  const rect = getNodeRect(from);
  const hw = rect.w / 2;
  const hh = rect.h / 2;
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);
  let t = 1;
  if (absDx > 0) t = Math.min(t, hw / absDx);
  if (absDy > 0) t = Math.min(t, hh / absDy);
  return { x: fc.x + dx * t, y: fc.y + dy * t };
}
function Scripit() {
  const { currentUser } = useApp();
  const isGestor = currentUser?.role === "gestor";
  const [nodes, setNodes] = (0, import_react.useState)([]);
  const [edges, setEdges] = (0, import_react.useState)([]);
  const [publicado, setPublicado] = (0, import_react.useState)(false);
  const [loading, setLoading] = (0, import_react.useState)(true);
  const [saving, setSaving] = (0, import_react.useState)(false);
  const [pan, setPan] = (0, import_react.useState)({ x: 0, y: 0 });
  const [zoom, setZoom] = (0, import_react.useState)(1);
  const canvasRef = (0, import_react.useRef)(null);
  const isPanningRef = (0, import_react.useRef)(false);
  const panStartRef = (0, import_react.useRef)({ x: 0, y: 0, px: 0, py: 0 });
  const [selectedNodeId, setSelectedNodeId] = (0, import_react.useState)(null);
  const [selectedEdgeId, setSelectedEdgeId] = (0, import_react.useState)(null);
  const draggingNodeRef = (0, import_react.useRef)(null);
  const [connectMode, setConnectMode] = (0, import_react.useState)(false);
  const [connectFrom, setConnectFrom] = (0, import_react.useState)(null);
  const [editingNodeId, setEditingNodeId] = (0, import_react.useState)(null);
  const editNode = nodes.find((n) => n.id === editingNodeId) ?? null;
  const [editingEdgeId, setEditingEdgeId] = (0, import_react.useState)(null);
  const editEdge = edges.find((e) => e.id === editingEdgeId) ?? null;
  (0, import_react.useEffect)(() => {
    async function load() {
      setLoading(true);
      const { data, error } = await supabase.from("scripit").select("*").eq("id", "main").maybeSingle();
      if (!error && data) {
        setNodes(data.nodes || []);
        setEdges(data.edges || []);
        setPublicado(data.publicado ?? false);
      }
      setLoading(false);
    }
    load();
  }, []);
  const handleSave = async (publish) => {
    setSaving(true);
    const novoPublicado = publish !== void 0 ? publish : publicado;
    const { error } = await supabase.from("scripit").upsert({
      id: "main",
      nodes,
      edges,
      publicado: novoPublicado,
      atualizado_em: (/* @__PURE__ */ new Date()).toISOString()
    }, { onConflict: "id" });
    if (error) {
      toast.error("Erro ao salvar: " + error.message);
    } else {
      setPublicado(novoPublicado);
      if (publish === true) toast.success("Mapa mental publicado! Os vendedores j\xE1 podem visualizar.");
      else if (publish === false) toast("Publica\xE7\xE3o retirada.");
      else toast.success("Rascunho salvo!");
    }
    setSaving(false);
  };
  const addNode = (0, import_react.useCallback)(() => {
    const cx = (canvasRef.current?.clientWidth ?? 800) / 2;
    const cy = (canvasRef.current?.clientHeight ?? 600) / 2;
    const x = (cx - pan.x) / zoom - DEFAULT_NODE.width / 2 + (Math.random() - 0.5) * 100;
    const y = (cy - pan.y) / zoom - 22 + (Math.random() - 0.5) * 100;
    const node = { ...DEFAULT_NODE, id: uid(), x, y };
    setNodes((ns) => [...ns, node]);
    setSelectedNodeId(node.id);
    setEditingNodeId(node.id);
  }, [pan, zoom]);
  const removeNode = (0, import_react.useCallback)((id) => {
    setNodes((ns) => ns.filter((n) => n.id !== id));
    setEdges((es) => es.filter((e) => e.fromId !== id && e.toId !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
    if (editingNodeId === id) setEditingNodeId(null);
  }, [selectedNodeId, editingNodeId]);
  const removeEdge = (0, import_react.useCallback)((id) => {
    setEdges((es) => es.filter((e) => e.id !== id));
    if (selectedEdgeId === id) setSelectedEdgeId(null);
    if (editingEdgeId === id) setEditingEdgeId(null);
  }, [selectedEdgeId, editingEdgeId]);
  const updateNode = (0, import_react.useCallback)((id, patch) => {
    setNodes((ns) => ns.map((n) => n.id === id ? { ...n, ...patch } : n));
  }, []);
  const updateEdge = (0, import_react.useCallback)((id, patch) => {
    setEdges((es) => es.map((e) => e.id === id ? { ...e, ...patch } : e));
  }, []);
  const onCanvasMouseDown = (0, import_react.useCallback)((e) => {
    if (e.target.closest("[data-node]")) return;
    if (e.target.closest("[data-edge]")) return;
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    if (connectMode) {
      setConnectFrom(null);
      setConnectMode(false);
      return;
    }
    isPanningRef.current = true;
    panStartRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
  }, [pan, connectMode]);
  const onCanvasMouseMove = (0, import_react.useCallback)((e) => {
    if (isPanningRef.current) {
      setPan({
        x: panStartRef.current.px + e.clientX - panStartRef.current.x,
        y: panStartRef.current.py + e.clientY - panStartRef.current.y
      });
      return;
    }
    if (draggingNodeRef.current) {
      const { id, ox, oy } = draggingNodeRef.current;
      const rect = canvasRef.current.getBoundingClientRect();
      const mx = (e.clientX - rect.left - pan.x) / zoom;
      const my = (e.clientY - rect.top - pan.y) / zoom;
      updateNode(id, { x: mx - ox, y: my - oy });
    }
  }, [pan, zoom, updateNode]);
  const onCanvasMouseUp = (0, import_react.useCallback)(() => {
    isPanningRef.current = false;
    draggingNodeRef.current = null;
  }, []);
  const onWheel = (0, import_react.useCallback)((e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom((z) => Math.min(3, Math.max(0.2, z * delta)));
  }, []);
  const onNodeMouseDown = (0, import_react.useCallback)((e, id) => {
    e.stopPropagation();
    if (connectMode) {
      if (!connectFrom) {
        setConnectFrom(id);
        return;
      }
      if (connectFrom !== id) {
        const alreadyExists = edges.some(
          (eg) => eg.fromId === connectFrom && eg.toId === id || eg.fromId === id && eg.toId === connectFrom
        );
        if (!alreadyExists) {
          const newEdge = {
            id: uid(),
            fromId: connectFrom,
            toId: id,
            label: "",
            style: "solid",
            color: "#94a3b8",
            arrow: "end"
          };
          setEdges((es) => [...es, newEdge]);
          setSelectedEdgeId(newEdge.id);
          setEditingEdgeId(newEdge.id);
        }
        setConnectFrom(null);
        setConnectMode(false);
      }
      return;
    }
    setSelectedNodeId(id);
    setSelectedEdgeId(null);
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = (e.clientX - rect.left - pan.x) / zoom;
    const my = (e.clientY - rect.top - pan.y) / zoom;
    const node = nodes.find((n) => n.id === id);
    if (node) {
      draggingNodeRef.current = { id, ox: mx - node.x, oy: my - node.y };
    }
  }, [connectMode, connectFrom, edges, nodes, pan, zoom]);
  const zoomIn = () => setZoom((z) => Math.min(3, z * 1.2));
  const zoomOut = () => setZoom((z) => Math.max(0.2, z / 1.2));
  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };
  function renderEdge(edge) {
    const from = nodes.find((n) => n.id === edge.fromId);
    const to = nodes.find((n) => n.id === edge.toId);
    if (!from || !to) return null;
    const p1 = edgePoint(from, to);
    const p2 = edgePoint(to, from);
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const dashArray = edge.style === "dashed" ? "8,4" : edge.style === "dotted" ? "2,4" : void 0;
    const markerId = `arrow-${edge.id}`;
    const markerIdStart = `arrow-start-${edge.id}`;
    const isSelected = selectedEdgeId === edge.id;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { "data-edge": "1", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("defs", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("marker", { id: markerId, markerWidth: "8", markerHeight: "8", refX: "6", refY: "3", orient: "auto", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M0,0 L0,6 L8,3 z", fill: edge.color }) }),
        edge.arrow === "both" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("marker", { id: markerIdStart, markerWidth: "8", markerHeight: "8", refX: "2", refY: "3", orient: "auto-start-reverse", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M0,0 L0,6 L8,3 z", fill: edge.color }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "line",
        {
          x1: p1.x,
          y1: p1.y,
          x2: p2.x,
          y2: p2.y,
          stroke: "transparent",
          strokeWidth: 16,
          style: { cursor: isGestor ? "pointer" : "default" },
          onClick: isGestor ? () => {
            setSelectedEdgeId(edge.id);
            setSelectedNodeId(null);
            setEditingEdgeId(edge.id);
          } : void 0
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "line",
        {
          x1: p1.x,
          y1: p1.y,
          x2: p2.x,
          y2: p2.y,
          stroke: isSelected ? "#fff" : edge.color,
          strokeWidth: isSelected ? 3 : 2,
          strokeDasharray: dashArray,
          markerEnd: edge.arrow !== "none" ? `url(#${markerId})` : void 0,
          markerStart: edge.arrow === "both" ? `url(#${markerIdStart})` : void 0,
          style: { cursor: isGestor ? "pointer" : "default" },
          onClick: isGestor ? () => {
            setSelectedEdgeId(edge.id);
            setSelectedNodeId(null);
            setEditingEdgeId(edge.id);
          } : void 0
        }
      ),
      edge.label && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "text",
        {
          x: mx,
          y: my - 6,
          textAnchor: "middle",
          fill: edge.color,
          fontSize: 11,
          fontWeight: "500",
          stroke: "var(--color-background)",
          strokeWidth: 3,
          paintOrder: "stroke",
          children: edge.label
        }
      )
    ] }, edge.id);
  }
  function renderNode(node) {
    const isSelected = selectedNodeId === node.id;
    const isConnectSource = connectFrom === node.id;
    const h = node.height ?? 44;
    let shapeClass = "rounded-xl";
    if (node.shape === "circle") shapeClass = "rounded-full";
    if (node.shape === "rect") shapeClass = "rounded-none";
    if (node.shape === "diamond") shapeClass = "rounded-xl";
    const borderStyle = isConnectSource ? "3px solid #fff" : isSelected ? `2px solid ${node.color}` : "2px solid transparent";
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "div",
      {
        "data-node": "1",
        style: {
          position: "absolute",
          left: node.x,
          top: node.y,
          width: node.width,
          height: h,
          background: node.color,
          border: borderStyle,
          boxShadow: isSelected ? `0 0 0 3px ${node.color}40, 0 4px 20px ${node.color}60` : "0 2px 8px rgba(0,0,0,0.3)",
          cursor: connectMode ? "crosshair" : "grab",
          userSelect: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: node.shape === "diamond" ? "rotate(45deg)" : void 0,
          zIndex: isSelected ? 10 : 1
        },
        className: shapeClass,
        onMouseDown: (e) => onNodeMouseDown(e, node.id),
        onDoubleClick: isGestor ? () => setEditingNodeId(node.id) : void 0,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "span",
            {
              style: {
                transform: node.shape === "diamond" ? "rotate(-45deg)" : void 0,
                fontSize: node.fontSize,
                fontWeight: node.bold ? 700 : 500,
                color: "#fff",
                textAlign: "center",
                padding: "0 8px",
                lineHeight: 1.2,
                wordBreak: "break-word",
                maxWidth: node.width - 16,
                display: "block"
              },
              children: node.text
            }
          ),
          isGestor && isSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              "data-node": "1",
              style: {
                position: "absolute",
                top: -10,
                right: -10,
                background: "#ef4444",
                border: "none",
                borderRadius: "50%",
                width: 20,
                height: 20,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                zIndex: 20,
                transform: node.shape === "diamond" ? "rotate(-45deg)" : void 0
              },
              onMouseDown: (e) => e.stopPropagation(),
              onClick: (e) => {
                e.stopPropagation();
                removeNode(node.id);
              },
              children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { style: { width: 10, height: 10, color: "#fff" } })
            }
          )
        ]
      },
      node.id
    );
  }
  if (loading) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex items-center justify-center h-full", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "text-muted-foreground text-sm animate-pulse", children: "Carregando SCRIPIT..." }) });
  }
  if (!isGestor) {
    if (!publicado) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col items-center justify-center h-full gap-4 px-6", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.BookOpen, { className: "w-10 h-10 text-primary" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "text-xl font-bold text-foreground", children: "SCRIPIT" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-muted-foreground text-sm text-center max-w-xs", children: "O mapa mental ainda n\xE3o foi publicado pelo gestor. Aguarde!" })
      ] });
    }
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col h-full", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "px-6 py-4 border-b border-border bg-card shrink-0 flex items-center gap-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.BookOpen, { className: "w-5 h-5 text-primary" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { className: "text-lg font-bold text-foreground", children: "SCRIPIT" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground", children: "Mapa mental do gestor" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ml-auto flex items-center gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: zoomOut, className: "p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ZoomOut, { className: "w-4 h-4" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "text-xs text-muted-foreground w-10 text-center", children: [
            Math.round(zoom * 100),
            "%"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: zoomIn, className: "p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ZoomIn, { className: "w-4 h-4" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: resetView, className: "p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Maximize2, { className: "w-4 h-4" }) })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "div",
        {
          ref: canvasRef,
          className: "flex-1 relative overflow-hidden",
          style: { background: "radial-gradient(circle at 1px 1px, var(--color-border) 1px, transparent 0)", backgroundSize: "32px 32px" },
          onMouseDown: onCanvasMouseDown,
          onMouseMove: onCanvasMouseMove,
          onMouseUp: onCanvasMouseUp,
          onMouseLeave: onCanvasMouseUp,
          onWheel,
          children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: "0 0", position: "absolute", inset: 0 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { style: { position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }, children: edges.map(renderEdge) }),
            nodes.map(renderNode)
          ] })
        }
      )
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col h-full", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "px-4 py-3 border-b border-border bg-card shrink-0 flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2 mr-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.BookOpen, { className: "w-5 h-5 text-primary" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { className: "text-base font-bold text-foreground leading-tight", children: "SCRIPIT" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-xs text-muted-foreground leading-none", children: "Editor de mapa mental" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-px h-6 bg-border mx-1" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { size: "sm", onClick: addNode, className: "gap-1.5", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { className: "w-3.5 h-3.5" }),
        " Bal\xE3o"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        Button,
        {
          size: "sm",
          variant: connectMode ? "default" : "outline",
          onClick: () => {
            setConnectMode((c) => !c);
            setConnectFrom(null);
          },
          className: cn("gap-1.5", connectMode && "ring-2 ring-primary"),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Minus, { className: "w-3.5 h-3.5" }),
            connectMode ? connectFrom ? "Clique no destino\u2026" : "Clique na origem\u2026" : "Conectar"
          ]
        }
      ),
      connectMode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => {
        setConnectMode(false);
        setConnectFrom(null);
      }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-3.5 h-3.5" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-px h-6 bg-border mx-1" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: zoomOut, className: "p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ZoomOut, { className: "w-4 h-4" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "text-xs text-muted-foreground w-10 text-center", children: [
          Math.round(zoom * 100),
          "%"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: zoomIn, className: "p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.ZoomIn, { className: "w-4 h-4" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: resetView, className: "p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.RotateCcw, { className: "w-4 h-4" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: () => {
          setZoom(1);
          setPan({ x: 0, y: 0 });
        }, className: "p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Maximize2, { className: "w-4 h-4" }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex-1" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2", children: [
        publicado && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "flex items-center gap-1 text-xs text-green-600 bg-green-500/10 px-2 py-1 rounded-full font-medium", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, { className: "w-3 h-3" }),
          " Publicado"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { size: "sm", variant: "outline", onClick: () => handleSave(), disabled: saving, className: "gap-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Save, { className: "w-3.5 h-3.5" }),
          " Salvar rascunho"
        ] }),
        publicado ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { size: "sm", variant: "outline", onClick: () => handleSave(false), disabled: saving, className: "gap-1.5 text-destructive border-destructive hover:bg-destructive/10", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Eye, { className: "w-3.5 h-3.5" }),
          " Despublicar"
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, { size: "sm", onClick: () => handleSave(true), disabled: saving, className: "gap-1.5 bg-green-600 hover:bg-green-700 text-white", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Globe, { className: "w-3.5 h-3.5" }),
          " Publicar para equipe"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-1 overflow-hidden", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "div",
        {
          ref: canvasRef,
          className: "flex-1 relative overflow-hidden select-none",
          style: {
            background: "radial-gradient(circle at 1px 1px, var(--color-border) 1px, transparent 0)",
            backgroundSize: "32px 32px",
            cursor: connectMode ? "crosshair" : isPanningRef.current ? "grabbing" : "grab"
          },
          onMouseDown: onCanvasMouseDown,
          onMouseMove: onCanvasMouseMove,
          onMouseUp: onCanvasMouseUp,
          onMouseLeave: onCanvasMouseUp,
          onWheel,
          children: [
            nodes.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-3", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-16 h-16 rounded-full bg-muted flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Plus, { className: "w-8 h-8 text-muted-foreground" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-muted-foreground text-sm font-medium", children: 'Clique em "Bal\xE3o" para come\xE7ar' }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "text-muted-foreground/60 text-xs", children: "Use scroll para zoom \xB7 arraste para mover o canvas" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: "0 0", position: "absolute", inset: 0 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { style: { position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }, children: edges.map(renderEdge) }),
              nodes.map(renderNode)
            ] })
          ]
        }
      ),
      (editingNodeId || editingEdgeId) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "w-64 border-l border-border bg-card overflow-y-auto shrink-0", children: [
        editNode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "p-4 space-y-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-sm font-semibold text-foreground flex items-center gap-1.5", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Edit3, { className: "w-4 h-4 text-primary" }),
              " Editar bal\xE3o"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: () => setEditingNodeId(null), className: "text-muted-foreground hover:text-foreground", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-4 h-4" }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "text-xs text-muted-foreground", children: "Texto" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "textarea",
              {
                className: "w-full bg-muted rounded-lg px-3 py-2 text-sm text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none",
                rows: 3,
                value: editNode.text,
                onChange: (e) => updateNode(editNode.id, { text: e.target.value })
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "text-xs text-muted-foreground flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Palette, { className: "w-3 h-3" }),
              " Cor"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-1.5", children: NODE_COLORS.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                onClick: () => updateNode(editNode.id, { color: c }),
                style: { background: c, width: 24, height: 24, borderRadius: 6, border: editNode.color === c ? "3px solid #fff" : "2px solid transparent", boxShadow: editNode.color === c ? `0 0 0 2px ${c}` : void 0 }
              },
              c
            )) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "text-xs text-muted-foreground", children: "Forma" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "grid grid-cols-4 gap-1", children: ["rounded", "rect", "circle", "diamond"].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                onClick: () => updateNode(editNode.id, { shape: s }),
                className: cn(
                  "py-1.5 text-xs rounded border transition-colors",
                  editNode.shape === s ? "border-primary bg-primary/10 text-primary font-medium" : "border-border text-muted-foreground hover:bg-muted"
                ),
                children: s === "rounded" ? "\u2B1C" : s === "rect" ? "\u25AD" : s === "circle" ? "\u2B24" : "\u25C7"
              },
              s
            )) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "text-xs text-muted-foreground", children: "Tamanho do texto" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "range",
                  min: 10,
                  max: 24,
                  step: 1,
                  value: editNode.fontSize,
                  onChange: (e) => updateNode(editNode.id, { fontSize: Number(e.target.value) }),
                  className: "flex-1 accent-primary"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs text-muted-foreground w-6", children: editNode.fontSize })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-3", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "text-xs text-muted-foreground", children: "Largura" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    type: "range",
                    min: 80,
                    max: 400,
                    step: 10,
                    value: editNode.width,
                    onChange: (e) => updateNode(editNode.id, { width: Number(e.target.value) }),
                    className: "flex-1 accent-primary"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs text-muted-foreground w-8", children: editNode.width })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "text-xs text-muted-foreground", children: "Altura" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    type: "range",
                    min: 32,
                    max: 200,
                    step: 4,
                    value: editNode.height ?? 44,
                    onChange: (e) => updateNode(editNode.id, { height: Number(e.target.value) }),
                    className: "flex-1 accent-primary"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "text-xs text-muted-foreground w-8", children: editNode.height ?? 44 })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "text-xs text-muted-foreground", children: "Negrito" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                onClick: () => updateNode(editNode.id, { bold: !editNode.bold }),
                className: cn(
                  "px-3 py-1 rounded text-xs font-bold border transition-colors",
                  editNode.bold ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"
                ),
                children: "B"
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            Button,
            {
              variant: "destructive",
              size: "sm",
              className: "w-full gap-1.5",
              onClick: () => removeNode(editNode.id),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { className: "w-3.5 h-3.5" }),
                " Excluir bal\xE3o"
              ]
            }
          )
        ] }),
        editEdge && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "p-4 space-y-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "text-sm font-semibold text-foreground flex items-center gap-1.5", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Minus, { className: "w-4 h-4 text-primary" }),
              " Editar seta"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: () => setEditingEdgeId(null), className: "text-muted-foreground hover:text-foreground", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.X, { className: "w-4 h-4" }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "text-xs text-muted-foreground", children: "R\xF3tulo (opcional)" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              Input,
              {
                value: editEdge.label,
                onChange: (e) => updateEdge(editEdge.id, { label: e.target.value }),
                placeholder: "Ex: leva a...",
                className: "text-sm"
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "text-xs text-muted-foreground", children: "Estilo da linha" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "grid grid-cols-3 gap-1", children: ["solid", "dashed", "dotted"].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                onClick: () => updateEdge(editEdge.id, { style: s }),
                className: cn(
                  "py-1.5 text-xs rounded border transition-colors",
                  editEdge.style === s ? "border-primary bg-primary/10 text-primary font-medium" : "border-border text-muted-foreground hover:bg-muted"
                ),
                children: s === "solid" ? "\u2014" : s === "dashed" ? "- -" : "\xB7\xB7\xB7"
              },
              s
            )) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "text-xs text-muted-foreground", children: "Dire\xE7\xE3o da seta" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "grid grid-cols-3 gap-1", children: ["end", "both", "none"].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                onClick: () => updateEdge(editEdge.id, { arrow: s }),
                className: cn(
                  "py-1.5 text-xs rounded border transition-colors",
                  editEdge.arrow === s ? "border-primary bg-primary/10 text-primary font-medium" : "border-border text-muted-foreground hover:bg-muted"
                ),
                children: s === "end" ? "\u2192" : s === "both" ? "\u2194" : "\u2014"
              },
              s
            )) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "space-y-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "text-xs text-muted-foreground flex items-center gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Palette, { className: "w-3 h-3" }),
              " Cor"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex flex-wrap gap-1.5", children: EDGE_COLORS.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                onClick: () => updateEdge(editEdge.id, { color: c }),
                style: { background: c, width: 22, height: 22, borderRadius: 5, border: editEdge.color === c ? "3px solid #fff" : "2px solid transparent", boxShadow: editEdge.color === c ? `0 0 0 2px ${c}` : void 0 }
              },
              c
            )) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            Button,
            {
              variant: "destructive",
              size: "sm",
              className: "w-full gap-1.5",
              onClick: () => removeEdge(editEdge.id),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_lucide_react.Trash2, { className: "w-3.5 h-3.5" }),
                " Excluir seta"
              ]
            }
          )
        ] })
      ] })
    ] })
  ] });
}
export {
  Scripit as default
};
