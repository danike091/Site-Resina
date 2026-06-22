import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { Loader2, Paperclip, X } from 'lucide-react';

interface GastosModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
}

const TIPOS_GASTO = [
  'Gasolina',
  'Almoço / Refeição',
  'Hospedagem',
  'Pedágio',
  'Estacionamento',
  'Material de escritório',
  'Transporte / Uber / Taxi',
  'Outros',
];

export default function GastosModal({ open, onClose, userId, userName }: GastosModalProps) {
  const hoje = new Date().toISOString().split('T')[0];
  const [data, setData] = useState(hoje);
  const [tipoGasto, setTipoGasto] = useState('');
  const [valor, setValor] = useState('');
  const [observacao, setObservacao] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [salvando, setSalvando] = useState(false);

  const handleArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Arquivo muito grande. Máximo 10MB.');
        return;
      }
      setArquivo(file);
    }
  };

  const resetForm = () => {
    setData(hoje);
    setTipoGasto('');
    setValor('');
    setObservacao('');
    setArquivo(null);
  };

  const handleSalvar = async () => {
    if (!data || !tipoGasto || !valor) {
      toast.error('Preencha data, tipo de gasto e valor.');
      return;
    }

    const valorNum = parseFloat(valor.replace(',', '.'));
    if (isNaN(valorNum) || valorNum <= 0) {
      toast.error('Informe um valor válido.');
      return;
    }

    setSalvando(true);
    try {
      let comprovanteUrl: string | null = null;
      let comprovanteNome: string | null = null;

      if (arquivo) {
        const ext = arquivo.name.split('.').pop();
        const nomeArquivo = `${userId}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('comprovantes-gastos')
          .upload(nomeArquivo, arquivo, { upsert: false });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('comprovantes-gastos')
          .getPublicUrl(nomeArquivo);

        comprovanteUrl = urlData.publicUrl;
        comprovanteNome = arquivo.name;
      }

      const { error } = await supabase.from('gastos_vendedor').insert({
        user_id: userId,
        user_name: userName,
        data,
        tipo_gasto: tipoGasto,
        valor: valorNum,
        observacao: observacao || null,
        comprovante_url: comprovanteUrl,
        comprovante_nome: comprovanteNome,
      });

      if (error) throw error;

      toast.success('Gasto registrado com sucesso!');
      resetForm();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar gasto.';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar Gasto</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {/* Data */}
          <div className="space-y-1.5">
            <Label htmlFor="data-gasto">Data do gasto</Label>
            <Input
              id="data-gasto"
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
            />
          </div>

          {/* Tipo de gasto */}
          <div className="space-y-1.5">
            <Label>Tipo de gasto</Label>
            <Select value={tipoGasto} onValueChange={setTipoGasto}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo..." />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_GASTO.map((tipo) => (
                  <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Valor */}
          <div className="space-y-1.5">
            <Label htmlFor="valor-gasto">Valor gasto (R$)</Label>
            <Input
              id="valor-gasto"
              type="number"
              min="0"
              step="0.01"
              placeholder="0,00"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
            />
          </div>

          {/* Observação */}
          <div className="space-y-1.5">
            <Label htmlFor="obs-gasto">Observação / Motivo</Label>
            <Textarea
              id="obs-gasto"
              placeholder="Descreva o motivo ou detalhes do gasto..."
              rows={3}
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
            />
          </div>

          {/* Comprovante */}
          <div className="space-y-1.5">
            <Label>Anexar comprovante</Label>
            {arquivo ? (
              <div className="flex items-center gap-2 p-2.5 border rounded-lg bg-muted/50">
                <Paperclip className="w-4 h-4 text-muted-foreground shrink-0" />
                <span className="text-sm truncate flex-1">{arquivo.name}</span>
                <button
                  type="button"
                  onClick={() => setArquivo(null)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex items-center gap-2 p-2.5 border border-dashed rounded-lg cursor-pointer hover:bg-muted/30 transition-colors">
                <Paperclip className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Clique para anexar (foto, PDF...)</span>
                <input
                  type="file"
                  className="hidden"
                  accept="image/*,.pdf"
                  onChange={handleArquivo}
                />
              </label>
            )}
            <p className="text-xs text-muted-foreground">Aceita imagens e PDF. Máximo 10MB.</p>
          </div>

          {/* Botões */}
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1" onClick={() => { resetForm(); onClose(); }} disabled={salvando}>
              Cancelar
            </Button>
            <Button className="flex-1" onClick={handleSalvar} disabled={salvando}>
              {salvando ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Salvando...</> : 'Salvar gasto'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
