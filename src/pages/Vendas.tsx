import { useState, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Material, Venda } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import {
  Plus, Search, ShoppingCart, Building2, Trash2, X, Filter,
  Paperclip, FileText, Image, Eye, ExternalLink
} from 'lucide-react';

const MATERIAIS: Material[] = ['LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA', 'CRISTAL', 'LEITOSO', 'COLORIDO'];

function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

function isImage(url: string) {
  return /\.(jpg|jpeg|png|webp|gif)$/i.test(url);
}

function FilePreviewIcon({ url }: { url: string }) {
  if (isImage(url)) return <Image className="w-3.5 h-3.5" />;
  return <FileText className="w-3.5 h-3.5" />;
}

export default function Vendas() {
  const { currentUser, data, addVenda, deleteVenda } = useApp();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filterVendedor, setFilterVendedor] = useState('');
  const [previewVenda, setPreviewVenda] = useState<Venda | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    clienteId: '',
    clienteNome: '',
    valorTotal: 0,
    dataEmissao: new Date().toISOString().split('T')[0],
    dataEntrega: '',
    prazoPagamento: '30 DDL',
    materiais: [] as { material: Material; quantidade: number }[],
    totalKg: 0,
    observacoes: '',
    vendedorId: currentUser?.id || '',
  });

  const isAdmin = currentUser?.role === 'gestor';

  const vendas = isAdmin
    ? data.vendas.filter(v => filterVendedor ? v.vendedorId === filterVendedor : true)
    : data.vendas.filter(v => v.vendedorId === currentUser?.id);

  const filteredVendas = vendas.filter(v => {
    const q = search.toLowerCase();
    return !search || v.clienteNome.toLowerCase().includes(q);
  });

  const totalReais = filteredVendas.reduce((s, v) => s + v.valorTotal, 0);
  const totalKg = filteredVendas.reduce((s, v) => s + v.totalKg, 0);

  const addMaterial = () => {
    setForm(f => ({
      ...f,
      materiais: [...f.materiais, { material: 'LINEAR', quantidade: 0 }],
    }));
  };

  const removeMaterial = (idx: number) => {
    setForm(f => {
      const mats = f.materiais.filter((_, i) => i !== idx);
      return { ...f, materiais: mats, totalKg: mats.reduce((s, m) => s + m.quantidade, 0) };
    });
  };

  const updateMaterial = (idx: number, field: 'material' | 'quantidade', value: string | number) => {
    setForm(f => {
      const mats = f.materiais.map((m, i) =>
        i === idx ? { ...m, [field]: field === 'quantidade' ? Number(value) : value } : m
      );
      return { ...f, materiais: mats, totalKg: mats.reduce((s, m) => s + m.quantidade, 0) };
    });
  };

  const handleClienteChange = (clienteId: string) => {
    const c = data.clientes.find(c => c.id === clienteId);
    setForm(f => ({ ...f, clienteId, clienteNome: c?.empresa || '', prazoPagamento: c?.condicaoPagamento || f.prazoPagamento }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      alert('Apenas PDF e imagens (JPG, PNG, WEBP, GIF) são permitidos.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      alert('O arquivo deve ter no máximo 20 MB.');
      return;
    }
    setSelectedFile(file);
  };

  const handleSave = async () => {
    if (!form.clienteId) return;
    setUploading(true);
    await addVenda(
      { ...form, vendedorId: isAdmin ? (form.vendedorId || currentUser?.id || '') : (currentUser?.id || '') },
      selectedFile || undefined
    );
    setUploading(false);
    setFormOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setForm({
      clienteId: '', clienteNome: '', valorTotal: 0,
      dataEmissao: new Date().toISOString().split('T')[0],
      dataEntrega: '', prazoPagamento: '30 DDL',
      materiais: [], totalKg: 0, observacoes: '', vendedorId: currentUser?.id || '',
    });
  };

  const getVendedorName = (id: string) => data.users.find(u => u.id === id)?.name.split(' ')[0] || id;

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Vendas</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{filteredVendas.length} pedidos registrados</p>
        </div>
        <Button onClick={() => { resetForm(); setFormOpen(true); }}>
          <Plus className="w-4 h-4 mr-1.5" /> Registrar Venda
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Faturamento</p>
            <p className="text-xl font-bold text-foreground mt-1">{formatCurrency(totalReais)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total KG</p>
            <p className="text-xl font-bold text-foreground mt-1">{(totalKg / 1000).toFixed(1)}t</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Pedidos</p>
            <p className="text-xl font-bold text-foreground mt-1">{filteredVendas.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Ticket Médio</p>
            <p className="text-xl font-bold text-foreground mt-1">
              {filteredVendas.length ? formatCurrency(totalReais / filteredVendas.length) : 'R$ 0'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por empresa..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        {isAdmin && (
          <Select value={filterVendedor || 'all'} onValueChange={v => setFilterVendedor(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-44">
              <Filter className="w-3.5 h-3.5 mr-1" />
              <SelectValue placeholder="Todos vendedores" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {data.users.filter(u => u.role === 'vendedor').map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Empresa</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Materiais</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Total KG</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Valor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Emissão</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Entrega</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Pagamento</th>
                {isAdmin && <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Vendedor</th>}
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Arquivo</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredVendas.map(v => (
                <tr key={v.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                        <Building2 className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <span className="font-medium text-foreground">{v.clienteNome}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {v.materiais.map((m, i) => (
                        <span key={i} className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">{m.material}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground">{(v.totalKg / 1000).toFixed(1)}t</td>
                  <td className="px-4 py-3 font-bold text-foreground">{formatCurrency(v.valorTotal)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{v.dataEmissao}</td>
                  <td className="px-4 py-3 text-muted-foreground">{v.dataEntrega || '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{v.prazoPagamento}</td>
                  {isAdmin && <td className="px-4 py-3 text-muted-foreground">{getVendedorName(v.vendedorId)}</td>}
                  <td className="px-4 py-3">
                    {v.arquivo ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 gap-1.5 text-primary hover:text-primary hover:bg-primary/10"
                        onClick={() => setPreviewVenda(v)}
                      >
                        <FilePreviewIcon url={v.arquivo} />
                        <Eye className="w-3 h-3" />
                      </Button>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setConfirmDeleteId(v.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
              {filteredVendas.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 10 : 9} className="px-4 py-12 text-center text-muted-foreground">
                    <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    Nenhuma venda registrada
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Delete Dialog */}
      <Dialog open={!!confirmDeleteId} onOpenChange={() => setConfirmDeleteId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Excluir venda</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Tem certeza que deseja excluir esta venda? Esta ação não pode ser desfeita.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>Cancelar</Button>
            <Button
              variant="destructive"
              onClick={() => { if (confirmDeleteId) deleteVenda(confirmDeleteId); setConfirmDeleteId(null); }}
            >
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* File Preview Dialog */}
      <Dialog open={!!previewVenda} onOpenChange={() => setPreviewVenda(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Paperclip className="w-4 h-4" />
              Arquivo do Pedido — {previewVenda?.clienteNome}
            </DialogTitle>
          </DialogHeader>
          {previewVenda?.arquivo && (
            <div className="space-y-3">
              {isImage(previewVenda.arquivo) ? (
                <div className="rounded-lg overflow-hidden border border-border bg-muted/20 flex items-center justify-center max-h-[60vh]">
                  <img
                    src={previewVenda.arquivo}
                    alt="Arquivo do pedido"
                    className="max-w-full max-h-[60vh] object-contain"
                  />
                </div>
              ) : (
                <div className="rounded-lg border border-border overflow-hidden" style={{ height: '60vh' }}>
                  <iframe
                    src={previewVenda.arquivo}
                    className="w-full h-full"
                    title="PDF do pedido"
                  />
                </div>
              )}
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(previewVenda.arquivo, '_blank')}
                >
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                  Abrir em nova aba
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Form Dialog */}
      <Dialog open={formOpen} onOpenChange={v => { if (!v) resetForm(); setFormOpen(v); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Registrar Venda</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh]">
            <div className="space-y-4 pr-4">
              <div className="space-y-1">
                <Label className="text-xs">Empresa *</Label>
                <Select value={form.clienteId} onValueChange={handleClienteChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar cliente..." />
                  </SelectTrigger>
                  <SelectContent>
                    {data.clientes
                      .filter(c => isAdmin ? true : c.responsavelId === currentUser?.id)
                      .map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.empresa}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Valor Total (R$) *</Label>
                  <Input
                    type="number"
                    value={form.valorTotal || ''}
                    onChange={e => setForm(f => ({ ...f, valorTotal: Number(e.target.value) }))}
                    placeholder="0,00"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Prazo de Pagamento</Label>
                  <Input
                    placeholder="Ex: 30/60/90, 28 DDL, À vista..."
                    value={form.prazoPagamento}
                    onChange={e => setForm(f => ({ ...f, prazoPagamento: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Data de Emissão</Label>
                  <Input type="date" value={form.dataEmissao} onChange={e => setForm(f => ({ ...f, dataEmissao: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Data de Entrega</Label>
                  <Input type="date" value={form.dataEntrega} onChange={e => setForm(f => ({ ...f, dataEntrega: e.target.value }))} />
                </div>
              </div>

              {isAdmin && (
                <div className="space-y-1">
                  <Label className="text-xs">Vendedor</Label>
                  <Select value={form.vendedorId} onValueChange={v => setForm(f => ({ ...f, vendedorId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                    <SelectContent>
                      {data.users.filter(u => u.role === 'vendedor').map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Materiais */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Materiais e Quantidades</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addMaterial}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar
                  </Button>
                </div>
                {form.materiais.map((m, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <Select value={m.material} onValueChange={v => updateMaterial(idx, 'material', v)}>
                      <SelectTrigger className="flex-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MATERIAIS.map(mat => <SelectItem key={mat} value={mat}>{mat}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      placeholder="KG"
                      className="w-32"
                      value={m.quantidade || ''}
                      onChange={e => updateMaterial(idx, 'quantidade', e.target.value)}
                    />
                    <span className="text-xs text-muted-foreground shrink-0">kg</span>
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => removeMaterial(idx)}>
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
                {form.materiais.length > 0 && (
                  <div className="bg-muted rounded-lg px-3 py-2 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Total KG:</span>
                    <span className="text-sm font-bold text-foreground">{form.totalKg.toLocaleString()} kg</span>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Observações</Label>
                <Textarea rows={3} value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} />
              </div>

              {/* Upload de arquivo */}
              <div className="space-y-1">
                <Label className="text-xs">Arquivo do Pedido (PDF ou imagem)</Label>
                <div
                  className="border border-dashed border-border rounded-lg p-4 flex flex-col items-center gap-2 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip className="w-5 h-5 text-muted-foreground" />
                  {selectedFile ? (
                    <div className="flex items-center gap-2">
                      {selectedFile.type === 'application/pdf'
                        ? <FileText className="w-4 h-4 text-primary" />
                        : <Image className="w-4 h-4 text-primary" />
                      }
                      <span className="text-sm text-foreground font-medium truncate max-w-xs">{selectedFile.name}</span>
                      <button
                        type="button"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={e => { e.stopPropagation(); setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">Clique para selecionar PDF ou imagem (máx. 20 MB)</span>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => { resetForm(); setFormOpen(false); }}>Cancelar</Button>
            <Button onClick={handleSave} disabled={!form.clienteId || !form.valorTotal || uploading}>
              {uploading ? 'Enviando...' : 'Registrar Venda'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
