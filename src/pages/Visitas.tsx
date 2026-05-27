import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { MapPin, Calendar, Building2, User, Clock, Trash2, Plus } from 'lucide-react';
import { Visita } from '@/types';
import { toast } from 'sonner';

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const DIAS_SEMANA = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

const ESTADOS_BR = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

interface NovaVisitaForm {
  empresa: string;
  cidade: string;
  estado: string;
  data: string;
  horario: string;
}

const formVazio: NovaVisitaForm = {
  empresa: '',
  cidade: '',
  estado: '',
  data: '',
  horario: '',
};

export default function Visitas() {
  const { data, currentUser, deleteVisita, updateLead, addVisita } = useApp();
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [confirmDelete, setConfirmDelete] = useState<Visita | null>(null);

  // Modal nova visita
  const [modalAberto, setModalAberto] = useState(false);
  const [form, setForm] = useState<NovaVisitaForm>(formVazio);
  const [salvando, setSalvando] = useState(false);

  const isGestor = currentUser?.role === 'gestor';

  const foiRealizada = (v: Visita): boolean => {
    if (v.realizada) return true;
    const dataVisita = new Date(v.data + 'T23:59:59');
    return dataVisita < today;
  };

  const visitas = (data.visitas || []).filter(v => {
    const d = new Date(v.data + 'T12:00:00');
    return d.getMonth() + 1 === month && d.getFullYear() === year;
  }).sort((a, b) => {
    const dateA = new Date(a.data + 'T' + (a.horario || '00:00')).getTime();
    const dateB = new Date(b.data + 'T' + (b.horario || '00:00')).getTime();
    return dateA - dateB;
  });

  const getUserName = (id: string) => {
    const u = data.users.find(u => u.id === id);
    return u ? u.name : 'Desconhecido';
  };

  const formatDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  };

  const canDelete = (visita: Visita) => {
    if (isGestor) return true;
    return visita.responsavelId === currentUser?.id;
  };

  const handleConfirmDelete = () => {
    if (!confirmDelete) return;
    deleteVisita(confirmDelete.id);
    if (confirmDelete.leadId) {
      updateLead(confirmDelete.leadId, { status: 'cotacao_enviada' });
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
      toast.error('Informe o nome da empresa');
      return;
    }
    if (!form.data) {
      toast.error('Informe a data da visita');
      return;
    }

    setSalvando(true);
    try {
      const dataObj = new Date(form.data + 'T12:00:00');
      const diaSemana = DIAS_SEMANA[dataObj.getDay()];
      const cidadeCompleta = form.estado ? `${form.cidade} - ${form.estado}` : form.cidade;

      await addVisita({
        empresa: form.empresa.trim(),
        diaSemana,
        data: form.data,
        horario: form.horario || '',
        endereco: '',
        cidade: cidadeCompleta,
        contatoRecebimento: '',
        realizada: false,
        responsavelId: currentUser?.id || '',
        leadId: undefined,
      });

      // Ajusta a visualização para o mês da visita criada
      setMonth(dataObj.getMonth() + 1);
      setYear(dataObj.getFullYear());
      setModalAberto(false);
      setForm(formVazio);
    } finally {
      setSalvando(false);
    }
  };

  const years = [2025, 2026, 2027];

  return (
    <div className="p-4 md:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Visitas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Acompanhe todas as visitas agendadas do mês
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={month}
            onChange={e => setMonth(Number(e.target.value))}
            className="text-sm border border-border rounded-md px-3 py-1.5 bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            {MESES.map((m, i) => (
              <option key={i + 1} value={i + 1}>{m}</option>
            ))}
          </select>
          <select
            value={year}
            onChange={e => setYear(Number(e.target.value))}
            className="text-sm border border-border rounded-md px-3 py-1.5 bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            {years.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <Button onClick={handleAbrirModal} size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" />
            Marcar Visita
          </Button>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Total</p>
            <p className="text-2xl font-bold text-foreground mt-1">{visitas.length}</p>
            <p className="text-xs text-muted-foreground">visitas no mês</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Pendentes</p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {visitas.filter(v => !foiRealizada(v)).length}
            </p>
            <p className="text-xs text-muted-foreground">a realizar</p>
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Realizadas</p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {visitas.filter(v => foiRealizada(v)).length}
            </p>
            <p className="text-xs text-muted-foreground">concluídas</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabela */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Visitas de {MESES[month - 1]} {year}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {visitas.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <MapPin className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground font-medium">Nenhuma visita agendada</p>
              <p className="text-sm text-muted-foreground/70 mt-1">
                Não há visitas registradas para {MESES[month - 1]} de {year}.
              </p>
              <Button onClick={handleAbrirModal} variant="outline" size="sm" className="mt-4 gap-1.5">
                <Plus className="w-4 h-4" />
                Marcar primeira visita
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-5 py-3 w-10">
                      Status
                    </th>
                    <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3">
                      Empresa
                    </th>
                    <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3 hidden sm:table-cell">
                      Dia da Semana
                    </th>
                    <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3">
                      Data
                    </th>
                    <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3 hidden md:table-cell">
                      Horário
                    </th>
                    <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3 hidden lg:table-cell">
                      Endereço / Cidade
                    </th>
                    <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3 hidden lg:table-cell">
                      Contato
                    </th>
                    <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide px-3 py-3 hidden md:table-cell">
                      Vendedor
                    </th>
                    <th className="w-10 px-3 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {visitas.map((visita, idx) => (
                    <tr
                      key={visita.id}
                      className={`border-b border-border last:border-0 transition-colors hover:bg-muted/40 ${idx % 2 === 0 ? '' : 'bg-muted/20'}`}
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center">
                          <span
                            className={`w-3 h-3 rounded-full inline-block ${foiRealizada(visita) ? 'bg-purple-500' : 'bg-green-500'}`}
                            title={foiRealizada(visita) ? 'Visita realizada' : 'Visita pendente'}
                          />
                        </div>
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-muted-foreground shrink-0 hidden sm:block" />
                          <span className="text-sm font-medium text-foreground">{visita.empresa}</span>
                        </div>
                      </td>

                      <td className="px-3 py-4 hidden sm:table-cell">
                        <span className="text-sm text-muted-foreground">{visita.diaSemana}</span>
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-foreground">{formatDate(visita.data)}</span>
                          <span className="text-xs text-muted-foreground sm:hidden">{visita.diaSemana}</span>
                        </div>
                      </td>

                      <td className="px-3 py-4 hidden md:table-cell">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">{visita.horario || '—'}</span>
                        </div>
                      </td>

                      <td className="px-3 py-4 hidden lg:table-cell">
                        <div className="flex flex-col">
                          <span className="text-sm text-foreground">{visita.endereco || '—'}</span>
                          <span className="text-xs text-muted-foreground">{visita.cidade || ''}</span>
                        </div>
                      </td>

                      <td className="px-3 py-4 hidden lg:table-cell">
                        <span className="text-sm text-muted-foreground">{visita.contatoRecebimento || '—'}</span>
                      </td>

                      <td className="px-3 py-4 hidden md:table-cell">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">{getUserName(visita.responsavelId)}</span>
                        </div>
                      </td>

                      <td className="px-3 py-4">
                        {canDelete(visita) ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => setConfirmDelete(visita)}
                            title="Cancelar visita"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        ) : (
                          <div className="w-8" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Legenda */}
      <div className="flex items-center gap-5 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-green-500 inline-block" />
          Visita pendente
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-purple-500 inline-block" />
          Visita realizada
        </div>
      </div>

      {/* Modal: Marcar Nova Visita */}
      <Dialog open={modalAberto} onOpenChange={open => { if (!open) handleFecharModal(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Marcar Visita
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Empresa */}
            <div className="space-y-1.5">
              <Label htmlFor="empresa">
                Empresa <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="empresa"
                  placeholder="Nome da empresa"
                  value={form.empresa}
                  onChange={e => setForm(f => ({ ...f, empresa: e.target.value }))}
                  className="pl-9"
                  autoFocus
                />
              </div>
            </div>

            {/* Cidade e Estado */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cidade">Cidade</Label>
                <Input
                  id="cidade"
                  placeholder="Ex: São Paulo"
                  value={form.cidade}
                  onChange={e => setForm(f => ({ ...f, cidade: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="estado">Estado</Label>
                <select
                  id="estado"
                  value={form.estado}
                  onChange={e => setForm(f => ({ ...f, estado: e.target.value }))}
                  className="w-full h-9 text-sm border border-border rounded-md px-3 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">Selecione</option>
                  {ESTADOS_BR.map(uf => (
                    <option key={uf} value={uf}>{uf}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Data e Horário */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="data">
                  Data <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="data"
                    type="date"
                    value={form.data}
                    onChange={e => setForm(f => ({ ...f, data: e.target.value }))}
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="horario">Horário</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="horario"
                    type="time"
                    value={form.horario}
                    onChange={e => setForm(f => ({ ...f, horario: e.target.value }))}
                    className="pl-9"
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handleFecharModal} disabled={salvando}>
              Cancelar
            </Button>
            <Button onClick={handleSalvar} disabled={salvando} className="gap-1.5">
              {salvando ? (
                <>
                  <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Confirmar Visita
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação de exclusão */}
      <AlertDialog open={!!confirmDelete} onOpenChange={open => { if (!open) setConfirmDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar visita?</AlertDialogTitle>
            <AlertDialogDescription>
              A visita com <strong>{confirmDelete?.empresa}</strong> marcada para{' '}
              <strong>{confirmDelete ? formatDate(confirmDelete.data) : ''}</strong> será removida.
              {confirmDelete?.leadId && (
                <span className="block mt-2 text-muted-foreground">
                  O lead voltará para a coluna "Cotação Enviada" no pipeline.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Sim, cancelar visita
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
