import { useState, useRef, useCallback, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import {
  Plus, Trash2, Save, Globe, Eye, Edit3, ZoomIn, ZoomOut,
  Maximize2, BookOpen, X, Check, Move, Minus, RotateCcw,
  Palette, AlignLeft, AlignCenter
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface MindNode {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  shape: 'rounded' | 'circle' | 'diamond' | 'rect';
  fontSize: number;
  bold: boolean;
  width: number;
  height: number;
}

interface MindEdge {
  id: string;
  fromId: string;
  toId: string;
  label: string;
  style: 'solid' | 'dashed' | 'dotted';
  color: string;
  arrow: 'end' | 'both' | 'none';
}

interface ScripitData {
  nodes: MindNode[];
  edges: MindEdge[];
  publicado: boolean;
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const NODE_COLORS = [
  '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444',
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
];

const EDGE_COLORS = ['#94a3b8', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const DEFAULT_NODE: Omit<MindNode, 'id' | 'x' | 'y'> = {
  text: 'Novo balão',
  color: '#3b82f6',
  shape: 'rounded',
  fontSize: 14,
  bold: false,
  width: 140,
  height: 44,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function uid() {
  return Math.random().toString(36).substr(2, 9);
}

function getNodeCenter(n: MindNode) {
  const h = n.height ?? 44;
  return { x: n.x + n.width / 2, y: n.y + h / 2 };
}

function getNodeRect(n: MindNode) {
  return { x: n.x, y: n.y, w: n.width, h: n.height ?? 44 };
}

// Ponto de interseção da aresta com a borda do nó
function edgePoint(from: MindNode, to: MindNode): { x: number; y: number } {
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

// ─── Componente Principal ────────────────────────────────────────────────────

export default function Scripit() {
  const { currentUser } = useApp();
  const isGestor = currentUser?.role === 'gestor';

  const [nodes, setNodes] = useState<MindNode[]>([]);
  const [edges, setEdges] = useState<MindEdge[]>([]);
  const [publicado, setPublicado] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Canvas pan/zoom
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLDivElement>(null);
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0, px: 0, py: 0 });

  // Seleção
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Drag de nó
  const draggingNodeRef = useRef<{ id: string; ox: number; oy: number } | null>(null);

  // Modo conexão: clica em um nó, depois em outro para criar aresta
  const [connectMode, setConnectMode] = useState(false);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);

  // Painel de edição do nó
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const editNode = nodes.find(n => n.id === editingNodeId) ?? null;

  // Painel de edição de aresta
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null);
  const editEdge = edges.find(e => e.id === editingEdgeId) ?? null;

  // ── Carrega do banco ────────────────────────────────────────────────────────
  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error } = await supabase
        .from('scripit')
        .select('*')
        .eq('id', 'main')
        .maybeSingle();
      if (!error && data) {
        setNodes((data.nodes as MindNode[]) || []);
        setEdges((data.edges as MindEdge[]) || []);
        setPublicado(data.publicado ?? false);
      }
      setLoading(false);
    }
    load();
  }, []);

  // ── Salvar (só gestor) ──────────────────────────────────────────────────────
  const handleSave = async (publish?: boolean) => {
    setSaving(true);
    const novoPublicado = publish !== undefined ? publish : publicado;
    const { error } = await supabase
      .from('scripit')
      .upsert({
        id: 'main',
        nodes,
        edges,
        publicado: novoPublicado,
        atualizado_em: new Date().toISOString(),
      }, { onConflict: 'id' });

    if (error) {
      toast.error('Erro ao salvar: ' + error.message);
    } else {
      setPublicado(novoPublicado);
      if (publish === true) toast.success('Mapa mental publicado! Os vendedores já podem visualizar.');
      else if (publish === false) toast('Publicação retirada.');
      else toast.success('Rascunho salvo!');
    }
    setSaving(false);
  };

  // ── Adicionar nó ────────────────────────────────────────────────────────────
  const addNode = useCallback(() => {
    const cx = (canvasRef.current?.clientWidth ?? 800) / 2;
    const cy = (canvasRef.current?.clientHeight ?? 600) / 2;
    const x = (cx - pan.x) / zoom - DEFAULT_NODE.width / 2 + (Math.random() - 0.5) * 100;
    const y = (cy - pan.y) / zoom - 22 + (Math.random() - 0.5) * 100;
    const node: MindNode = { ...DEFAULT_NODE, id: uid(), x, y };
    setNodes(ns => [...ns, node]);
    setSelectedNodeId(node.id);
    setEditingNodeId(node.id);
  }, [pan, zoom]);

  // ── Remover nó ──────────────────────────────────────────────────────────────
  const removeNode = useCallback((id: string) => {
    setNodes(ns => ns.filter(n => n.id !== id));
    setEdges(es => es.filter(e => e.fromId !== id && e.toId !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
    if (editingNodeId === id) setEditingNodeId(null);
  }, [selectedNodeId, editingNodeId]);

  // ── Remover aresta ──────────────────────────────────────────────────────────
  const removeEdge = useCallback((id: string) => {
    setEdges(es => es.filter(e => e.id !== id));
    if (selectedEdgeId === id) setSelectedEdgeId(null);
    if (editingEdgeId === id) setEditingEdgeId(null);
  }, [selectedEdgeId, editingEdgeId]);

  // ── Atualizar nó ────────────────────────────────────────────────────────────
  const updateNode = useCallback((id: string, patch: Partial<MindNode>) => {
    setNodes(ns => ns.map(n => n.id === id ? { ...n, ...patch } : n));
  }, []);

  // ── Atualizar aresta ────────────────────────────────────────────────────────
  const updateEdge = useCallback((id: string, patch: Partial<MindEdge>) => {
    setEdges(es => es.map(e => e.id === id ? { ...e, ...patch } : e));
  }, []);

  // ── Eventos do canvas (pan) ─────────────────────────────────────────────────
  const onCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-node]')) return;
    if ((e.target as HTMLElement).closest('[data-edge]')) return;
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    if (connectMode) { setConnectFrom(null); setConnectMode(false); return; }
    isPanningRef.current = true;
    panStartRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
  }, [pan, connectMode]);

  const onCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanningRef.current) {
      setPan({
        x: panStartRef.current.px + e.clientX - panStartRef.current.x,
        y: panStartRef.current.py + e.clientY - panStartRef.current.y,
      });
      return;
    }
    if (draggingNodeRef.current) {
      const { id, ox, oy } = draggingNodeRef.current;
      const rect = canvasRef.current!.getBoundingClientRect();
      const mx = (e.clientX - rect.left - pan.x) / zoom;
      const my = (e.clientY - rect.top - pan.y) / zoom;
      updateNode(id, { x: mx - ox, y: my - oy });
    }
  }, [pan, zoom, updateNode]);

  const onCanvasMouseUp = useCallback(() => {
    isPanningRef.current = false;
    draggingNodeRef.current = null;
  }, []);

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(z => Math.min(3, Math.max(0.2, z * delta)));
  }, []);

  // ── Evento de nó: mouse down ────────────────────────────────────────────────
  const onNodeMouseDown = useCallback((e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (connectMode) {
      if (!connectFrom) {
        setConnectFrom(id);
        return;
      }
      if (connectFrom !== id) {
        const alreadyExists = edges.some(
          eg => (eg.fromId === connectFrom && eg.toId === id) ||
                (eg.fromId === id && eg.toId === connectFrom)
        );
        if (!alreadyExists) {
          const newEdge: MindEdge = {
            id: uid(), fromId: connectFrom, toId: id,
            label: '', style: 'solid', color: '#94a3b8', arrow: 'end',
          };
          setEdges(es => [...es, newEdge]);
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

    const rect = canvasRef.current!.getBoundingClientRect();
    const mx = (e.clientX - rect.left - pan.x) / zoom;
    const my = (e.clientY - rect.top - pan.y) / zoom;
    const node = nodes.find(n => n.id === id);
    if (node) {
      draggingNodeRef.current = { id, ox: mx - node.x, oy: my - node.y };
    }
  }, [connectMode, connectFrom, edges, nodes, pan, zoom]);

  // ── Zoom controls ───────────────────────────────────────────────────────────
  const zoomIn = () => setZoom(z => Math.min(3, z * 1.2));
  const zoomOut = () => setZoom(z => Math.max(0.2, z / 1.2));
  const resetView = () => { setZoom(1); setPan({ x: 0, y: 0 }); };

  // ── Renderizar aresta no SVG ─────────────────────────────────────────────────
  function renderEdge(edge: MindEdge) {
    const from = nodes.find(n => n.id === edge.fromId);
    const to = nodes.find(n => n.id === edge.toId);
    if (!from || !to) return null;

    const p1 = edgePoint(from, to);
    const p2 = edgePoint(to, from);
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const dashArray = edge.style === 'dashed' ? '8,4' : edge.style === 'dotted' ? '2,4' : undefined;
    const markerId = `arrow-${edge.id}`;
    const markerIdStart = `arrow-start-${edge.id}`;
    const isSelected = selectedEdgeId === edge.id;

    return (
      <g key={edge.id} data-edge="1">
        <defs>
          <marker id={markerId} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L8,3 z" fill={edge.color} />
          </marker>
          {edge.arrow === 'both' && (
            <marker id={markerIdStart} markerWidth="8" markerHeight="8" refX="2" refY="3" orient="auto-start-reverse">
              <path d="M0,0 L0,6 L8,3 z" fill={edge.color} />
            </marker>
          )}
        </defs>
        {/* Linha invisível mais larga para facilitar o clique */}
        <line
          x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
          stroke="transparent" strokeWidth={16}
          style={{ cursor: isGestor ? 'pointer' : 'default' }}
          onClick={isGestor ? () => { setSelectedEdgeId(edge.id); setSelectedNodeId(null); setEditingEdgeId(edge.id); } : undefined}
        />
        <line
          x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
          stroke={isSelected ? '#fff' : edge.color}
          strokeWidth={isSelected ? 3 : 2}
          strokeDasharray={dashArray}
          markerEnd={edge.arrow !== 'none' ? `url(#${markerId})` : undefined}
          markerStart={edge.arrow === 'both' ? `url(#${markerIdStart})` : undefined}
          style={{ cursor: isGestor ? 'pointer' : 'default' }}
          onClick={isGestor ? () => { setSelectedEdgeId(edge.id); setSelectedNodeId(null); setEditingEdgeId(edge.id); } : undefined}
        />
        {edge.label && (
          <text
            x={mx} y={my - 6}
            textAnchor="middle"
            fill={edge.color}
            fontSize={11}
            fontWeight="500"
            stroke="var(--color-background)"
            strokeWidth={3}
            paintOrder="stroke"
          >
            {edge.label}
          </text>
        )}
      </g>
    );
  }

  // ── Renderizar nó ────────────────────────────────────────────────────────────
  function renderNode(node: MindNode) {
    const isSelected = selectedNodeId === node.id;
    const isConnectSource = connectFrom === node.id;
    const h = node.height ?? 44;

    let shapeClass = 'rounded-xl';
    if (node.shape === 'circle') shapeClass = 'rounded-full';
    if (node.shape === 'rect') shapeClass = 'rounded-none';
    if (node.shape === 'diamond') shapeClass = 'rounded-xl';

    const borderStyle = isConnectSource
      ? '3px solid #fff'
      : isSelected
      ? `2px solid ${node.color}`
      : '2px solid transparent';

    return (
      <div
        key={node.id}
        data-node="1"
        style={{
          position: 'absolute',
          left: node.x,
          top: node.y,
          width: node.width,
          height: h,
          background: node.color,
          border: borderStyle,
          boxShadow: isSelected
            ? `0 0 0 3px ${node.color}40, 0 4px 20px ${node.color}60`
            : '0 2px 8px rgba(0,0,0,0.3)',
          cursor: connectMode ? 'crosshair' : 'grab',
          userSelect: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: node.shape === 'diamond' ? 'rotate(45deg)' : undefined,
          zIndex: isSelected ? 10 : 1,
        }}
        className={shapeClass}
        onMouseDown={e => onNodeMouseDown(e, node.id)}
        onDoubleClick={isGestor ? () => setEditingNodeId(node.id) : undefined}
      >
        <span
          style={{
            transform: node.shape === 'diamond' ? 'rotate(-45deg)' : undefined,
            fontSize: node.fontSize,
            fontWeight: node.bold ? 700 : 500,
            color: '#fff',
            textAlign: 'center',
            padding: '0 8px',
            lineHeight: 1.2,
            wordBreak: 'break-word',
            maxWidth: node.width - 16,
            display: 'block',
          }}
        >
          {node.text}
        </span>
        {isGestor && isSelected && (
          <button
            data-node="1"
            style={{
              position: 'absolute',
              top: -10,
              right: -10,
              background: '#ef4444',
              border: 'none',
              borderRadius: '50%',
              width: 20,
              height: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 20,
              transform: node.shape === 'diamond' ? 'rotate(-45deg)' : undefined,
            }}
            onMouseDown={e => e.stopPropagation()}
            onClick={e => { e.stopPropagation(); removeNode(node.id); }}
          >
            <X style={{ width: 10, height: 10, color: '#fff' }} />
          </button>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground text-sm animate-pulse">Carregando SCRIPIT...</div>
      </div>
    );
  }

  // ── Modo visualização (vendedor ou mapa não publicado) ──────────────────────
  if (!isGestor) {
    if (!publicado) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-4 px-6">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
            <BookOpen className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-xl font-bold text-foreground">SCRIPIT</h2>
          <p className="text-muted-foreground text-sm text-center max-w-xs">
            O mapa mental ainda não foi publicado pelo gestor. Aguarde!
          </p>
        </div>
      );
    }

    // Vendedor vê o mapa somente leitura
    return (
      <div className="flex flex-col h-full">
        <div className="px-6 py-4 border-b border-border bg-card shrink-0 flex items-center gap-3">
          <BookOpen className="w-5 h-5 text-primary" />
          <div>
            <h1 className="text-lg font-bold text-foreground">SCRIPIT</h1>
            <p className="text-xs text-muted-foreground">Mapa mental do gestor</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={zoomOut} className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground"><ZoomOut className="w-4 h-4" /></button>
            <span className="text-xs text-muted-foreground w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={zoomIn} className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground"><ZoomIn className="w-4 h-4" /></button>
            <button onClick={resetView} className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground"><Maximize2 className="w-4 h-4" /></button>
          </div>
        </div>
        <div
          ref={canvasRef}
          className="flex-1 relative overflow-hidden"
          style={{ background: 'radial-gradient(circle at 1px 1px, var(--color-border) 1px, transparent 0)', backgroundSize: '32px 32px' }}
          onMouseDown={onCanvasMouseDown}
          onMouseMove={onCanvasMouseMove}
          onMouseUp={onCanvasMouseUp}
          onMouseLeave={onCanvasMouseUp}
          onWheel={onWheel}
        >
          <div style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: '0 0', position: 'absolute', inset: 0 }}>
            <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
              {edges.map(renderEdge)}
            </svg>
            {nodes.map(renderNode)}
          </div>
        </div>
      </div>
    );
  }

  // ── Modo edição (gestor) ─────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-border bg-card shrink-0 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 mr-2">
          <BookOpen className="w-5 h-5 text-primary" />
          <div>
            <h1 className="text-base font-bold text-foreground leading-tight">SCRIPIT</h1>
            <p className="text-xs text-muted-foreground leading-none">Editor de mapa mental</p>
          </div>
        </div>

        <div className="w-px h-6 bg-border mx-1" />

        <Button size="sm" onClick={addNode} className="gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Balão
        </Button>

        <Button
          size="sm"
          variant={connectMode ? 'default' : 'outline'}
          onClick={() => { setConnectMode(c => !c); setConnectFrom(null); }}
          className={cn("gap-1.5", connectMode && "ring-2 ring-primary")}
        >
          <Minus className="w-3.5 h-3.5" />
          {connectMode ? (connectFrom ? 'Clique no destino…' : 'Clique na origem…') : 'Conectar'}
        </Button>

        {connectMode && (
          <Button size="sm" variant="ghost" onClick={() => { setConnectMode(false); setConnectFrom(null); }}>
            <X className="w-3.5 h-3.5" />
          </Button>
        )}

        <div className="w-px h-6 bg-border mx-1" />

        <div className="flex items-center gap-1">
          <button onClick={zoomOut} className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground"><ZoomOut className="w-4 h-4" /></button>
          <span className="text-xs text-muted-foreground w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={zoomIn} className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground"><ZoomIn className="w-4 h-4" /></button>
          <button onClick={resetView} className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground"><RotateCcw className="w-4 h-4" /></button>
          <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground"><Maximize2 className="w-4 h-4" /></button>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-2">
          {publicado && (
            <span className="flex items-center gap-1 text-xs text-green-600 bg-green-500/10 px-2 py-1 rounded-full font-medium">
              <Globe className="w-3 h-3" /> Publicado
            </span>
          )}
          <Button size="sm" variant="outline" onClick={() => handleSave()} disabled={saving} className="gap-1.5">
            <Save className="w-3.5 h-3.5" /> Salvar rascunho
          </Button>
          {publicado ? (
            <Button size="sm" variant="outline" onClick={() => handleSave(false)} disabled={saving} className="gap-1.5 text-destructive border-destructive hover:bg-destructive/10">
              <Eye className="w-3.5 h-3.5" /> Despublicar
            </Button>
          ) : (
            <Button size="sm" onClick={() => handleSave(true)} disabled={saving} className="gap-1.5 bg-green-600 hover:bg-green-700 text-white">
              <Globe className="w-3.5 h-3.5" /> Publicar para equipe
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Canvas */}
        <div
          ref={canvasRef}
          className="flex-1 relative overflow-hidden select-none"
          style={{
            background: 'radial-gradient(circle at 1px 1px, var(--color-border) 1px, transparent 0)',
            backgroundSize: '32px 32px',
            cursor: connectMode ? 'crosshair' : isPanningRef.current ? 'grabbing' : 'grab',
          }}
          onMouseDown={onCanvasMouseDown}
          onMouseMove={onCanvasMouseMove}
          onMouseUp={onCanvasMouseUp}
          onMouseLeave={onCanvasMouseUp}
          onWheel={onWheel}
        >
          {/* Dica vazia */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-3">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                <Plus className="w-8 h-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm font-medium">Clique em "Balão" para começar</p>
              <p className="text-muted-foreground/60 text-xs">Use scroll para zoom · arraste para mover o canvas</p>
            </div>
          )}

          <div style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: '0 0', position: 'absolute', inset: 0 }}>
            {/* SVG das arestas */}
            <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
              {edges.map(renderEdge)}
            </svg>
            {/* Nós */}
            {nodes.map(renderNode)}
          </div>
        </div>

        {/* Painel lateral de edição */}
        {(editingNodeId || editingEdgeId) && (
          <div className="w-64 border-l border-border bg-card overflow-y-auto shrink-0">
            {editNode && (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <Edit3 className="w-4 h-4 text-primary" /> Editar balão
                  </p>
                  <button onClick={() => setEditingNodeId(null)} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Texto */}
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Texto</label>
                  <textarea
                    className="w-full bg-muted rounded-lg px-3 py-2 text-sm text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                    rows={3}
                    value={editNode.text}
                    onChange={e => updateNode(editNode.id, { text: e.target.value })}
                  />
                </div>

                {/* Cor */}
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground flex items-center gap-1"><Palette className="w-3 h-3" /> Cor</label>
                  <div className="flex flex-wrap gap-1.5">
                    {NODE_COLORS.map(c => (
                      <button
                        key={c}
                        onClick={() => updateNode(editNode.id, { color: c })}
                        style={{ background: c, width: 24, height: 24, borderRadius: 6, border: editNode.color === c ? '3px solid #fff' : '2px solid transparent', boxShadow: editNode.color === c ? `0 0 0 2px ${c}` : undefined }}
                      />
                    ))}
                  </div>
                </div>

                {/* Forma */}
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Forma</label>
                  <div className="grid grid-cols-4 gap-1">
                    {(['rounded', 'rect', 'circle', 'diamond'] as const).map(s => (
                      <button
                        key={s}
                        onClick={() => updateNode(editNode.id, { shape: s })}
                        className={cn(
                          "py-1.5 text-xs rounded border transition-colors",
                          editNode.shape === s ? "border-primary bg-primary/10 text-primary font-medium" : "border-border text-muted-foreground hover:bg-muted"
                        )}
                      >
                        {s === 'rounded' ? '⬜' : s === 'rect' ? '▭' : s === 'circle' ? '⬤' : '◇'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tamanho da fonte */}
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Tamanho do texto</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="range" min={10} max={24} step={1}
                      value={editNode.fontSize}
                      onChange={e => updateNode(editNode.id, { fontSize: Number(e.target.value) })}
                      className="flex-1 accent-primary"
                    />
                    <span className="text-xs text-muted-foreground w-6">{editNode.fontSize}</span>
                  </div>
                </div>

                {/* Largura e Altura */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Largura</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="range" min={80} max={400} step={10}
                        value={editNode.width}
                        onChange={e => updateNode(editNode.id, { width: Number(e.target.value) })}
                        className="flex-1 accent-primary"
                      />
                      <span className="text-xs text-muted-foreground w-8">{editNode.width}</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Altura</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="range" min={32} max={200} step={4}
                        value={editNode.height ?? 44}
                        onChange={e => updateNode(editNode.id, { height: Number(e.target.value) })}
                        className="flex-1 accent-primary"
                      />
                      <span className="text-xs text-muted-foreground w-8">{editNode.height ?? 44}</span>
                    </div>
                  </div>
                </div>

                {/* Negrito */}
                <div className="flex items-center justify-between">
                  <label className="text-xs text-muted-foreground">Negrito</label>
                  <button
                    onClick={() => updateNode(editNode.id, { bold: !editNode.bold })}
                    className={cn(
                      "px-3 py-1 rounded text-xs font-bold border transition-colors",
                      editNode.bold ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"
                    )}
                  >
                    B
                  </button>
                </div>

                <Button
                  variant="destructive"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={() => removeNode(editNode.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir balão
                </Button>
              </div>
            )}

            {editEdge && (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <Minus className="w-4 h-4 text-primary" /> Editar seta
                  </p>
                  <button onClick={() => setEditingEdgeId(null)} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Rótulo */}
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Rótulo (opcional)</label>
                  <Input
                    value={editEdge.label}
                    onChange={e => updateEdge(editEdge.id, { label: e.target.value })}
                    placeholder="Ex: leva a..."
                    className="text-sm"
                  />
                </div>

                {/* Estilo da linha */}
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Estilo da linha</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(['solid', 'dashed', 'dotted'] as const).map(s => (
                      <button
                        key={s}
                        onClick={() => updateEdge(editEdge.id, { style: s })}
                        className={cn(
                          "py-1.5 text-xs rounded border transition-colors",
                          editEdge.style === s ? "border-primary bg-primary/10 text-primary font-medium" : "border-border text-muted-foreground hover:bg-muted"
                        )}
                      >
                        {s === 'solid' ? '—' : s === 'dashed' ? '- -' : '···'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Seta */}
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Direção da seta</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(['end', 'both', 'none'] as const).map(s => (
                      <button
                        key={s}
                        onClick={() => updateEdge(editEdge.id, { arrow: s })}
                        className={cn(
                          "py-1.5 text-xs rounded border transition-colors",
                          editEdge.arrow === s ? "border-primary bg-primary/10 text-primary font-medium" : "border-border text-muted-foreground hover:bg-muted"
                        )}
                      >
                        {s === 'end' ? '→' : s === 'both' ? '↔' : '—'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cor */}
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground flex items-center gap-1"><Palette className="w-3 h-3" /> Cor</label>
                  <div className="flex flex-wrap gap-1.5">
                    {EDGE_COLORS.map(c => (
                      <button
                        key={c}
                        onClick={() => updateEdge(editEdge.id, { color: c })}
                        style={{ background: c, width: 22, height: 22, borderRadius: 5, border: editEdge.color === c ? '3px solid #fff' : '2px solid transparent', boxShadow: editEdge.color === c ? `0 0 0 2px ${c}` : undefined }}
                      />
                    ))}
                  </div>
                </div>

                <Button
                  variant="destructive"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={() => removeEdge(editEdge.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir seta
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
