import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  Calendar,
  Clock,
  User,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const emptyBlock = {
  reason: "",
  barber_id: "",
  start_time: null,
  end_time: null,
};

export default function AdminBlockedTimes() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState(null);
  const [deletingBlock, setDeletingBlock] = useState(null);
  const [formData, setFormData] = useState(emptyBlock);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      // Busca usuário autenticado
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !currentUser) {
        window.location.href = '/login';
        return;
      }

      // Busca dados do usuário
      const { data: userData, error: userDataError } = await supabase
        .from('users')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      if (userDataError) throw userDataError;
      setUser(userData);

      // Busca barbearias do usuário
      const { data: shops, error: shopsError } = await supabase
        .from('barbershops')
        .select('*')
        .eq('owner_id', currentUser.id)
        .eq('is_active', true);

      if (shopsError) throw shopsError;

      if (shops && shops.length > 0) {
        setBarbershop(shops[0]);
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      toast.error('Erro ao carregar dados');
      window.location.href = '/login';
    }
  };

  // Query para buscar horários bloqueados
  const { data: blockedTimes = [], isLoading } = useQuery({
    queryKey: ["blockedTimes", barbershop?.id],
    queryFn: async () => {
      // Busca blocked_times com informações do barbeiro
      const { data, error } = await supabase
        .from('blocked_times')
        .select(`
          *,
          barber:barbers(
            id,
            name
          )
        `)
        .eq('barbershop_id', barbershop.id)
        .order('start_time', { ascending: false });

      if (error) throw error;

      // Supabase returns nested selects as arrays; normalize barber to an object for easier use in UI
      const normalized = (data || []).map(item => ({
        ...item,
        barber: Array.isArray(item.barber) && item.barber.length ? item.barber[0] : null
      }));

      return normalized;
    },
    enabled: !!barbershop?.id,
  });

  // Query para buscar barbeiros
  const { data: barbers = [] } = useQuery({
    queryKey: ["barbers", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('barbers')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  // Mutation para criar bloqueio
  const createMutation = useMutation({
    mutationFn: async (data) => {
      // Converte datas para TIMESTAMPTZ
      const startDateTime = data.start_time ? new Date(data.start_time).toISOString() : null;
      const endDateTime = data.end_time ? new Date(data.end_time).toISOString() : null;

      const { data: result, error } = await supabase
        .from('blocked_times')
        .insert({
          barber_id: data.barber_id || null,
          reason: data.reason,
          start_time: startDateTime,
          end_time: endDateTime,
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blockedTimes"] });
      toast.success("Bloqueio adicionado!");
      closeDialog();
    },
    onError: (error) => {
      console.error('Erro ao criar bloqueio:', error);
      toast.error("Erro ao adicionar bloqueio");
    },
  });

  // Mutation para deletar bloqueio
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('blocked_times')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blockedTimes"] });
      toast.success("Bloqueio removido!");
      setDeletingBlock(null);
    },
    onError: (error) => {
      console.error('Erro ao deletar bloqueio:', error);
      toast.error("Erro ao remover bloqueio");
    },
  });

  const openDialog = (block = null) => {
    if (block) {
      setEditingBlock(block);
      setFormData({
        reason: block.reason || "",
        barber_id: block.barber_id || "",
        start_time: block.start_time ? parseISO(block.start_time) : null,
        end_time: block.end_time ? parseISO(block.end_time) : null,
      });
    } else {
      setEditingBlock(null);
      setFormData(emptyBlock);
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingBlock(null);
    setFormData(emptyBlock);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.reason || !formData.start_time) {
      toast.error("Motivo e data/hora inicial são obrigatórios");
      return;
    }

    if (!formData.end_time) {
      toast.error("Data/hora final é obrigatória");
      return;
    }

    if (new Date(formData.start_time) >= new Date(formData.end_time)) {
      toast.error("Data/hora final deve ser posterior à inicial");
      return;
    }

    createMutation.mutate(formData);
  };

  const getBarberName = (id) => {
    if (!id) return "Toda a barbearia";
    const barber = barbers.find(b => b.id === id);
    return barber?.name || "Barbeiro";
  };

  const formatDateTimeRange = (start, end) => {
    const startDate = parseISO(start);
    const endDate = parseISO(end);
    
    const isSameDay = format(startDate, 'yyyy-MM-dd') === format(endDate, 'yyyy-MM-dd');
    
    if (isSameDay) {
      return `${format(startDate, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })} - ${format(endDate, "HH:mm", { locale: ptBR })}`;
    } else {
      return `${format(startDate, "dd/MM/yyyy HH:mm", { locale: ptBR })} - ${format(endDate, "dd/MM/yyyy HH:mm", { locale: ptBR })}`;
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  if (!barbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
        <Card className="max-w-md p-8 text-center">
          <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Nenhuma Barbearia Encontrada</h2>
          <p className="text-gray-500 mb-6">Você precisa ter uma barbearia cadastrada.</p>
          <Link to={createPageUrl("CreateBarbershop")}>
            <Button className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
              Cadastrar Barbearia
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Bloqueios de Horário</h1>
              <p className="text-gray-500 mt-1">Férias, folgas e horários indisponíveis</p>
            </div>
            <Button onClick={() => openDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
              <Plus className="w-4 h-4 mr-2" />
              Novo Bloqueio
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-24 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : blockedTimes.length > 0 ? (
          <div className="space-y-4">
            {blockedTimes.map((block) => (
              <Card key={block.id} className="p-4 border-0 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{block.reason}</h3>
                      <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>{formatDateTimeRange(block.start_time, block.end_time)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          <span>{block.barber?.name ?? getBarberName(block.barber_id)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingBlock(block)}
                      className="h-8 w-8 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600">
              Nenhum bloqueio cadastrado
            </h3>
            <p className="text-gray-500 mt-2 mb-4">
              Bloqueie horários para férias, folgas e eventos
            </p>
            <Button onClick={() => openDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Bloqueio
            </Button>
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Novo Bloqueio</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="reason">Motivo *</Label>
                <Input
                  id="reason"
                  value={formData.reason}
                  onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
                  placeholder="Ex: Férias, Folga, Reunião"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="barber">Barbeiro</Label>
                <Select
                  value={formData.barber_id}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, barber_id: value }))}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Selecione um barbeiro" />
                  </SelectTrigger>
                  <SelectContent>
                    {barbers.map((barber) => (
                      <SelectItem key={barber.id} value={barber.id}>
                        {barber.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 mt-1">
                  Deixe em branco para bloquear toda a barbearia
                </p>
              </div>

              <div>
                <Label htmlFor="start_time">Data e Hora Início *</Label>
                <Input
                  id="start_time"
                  type="datetime-local"
                  value={formData.start_time ? format(formData.start_time, "yyyy-MM-dd'T'HH:mm") : ''}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    start_time: e.target.value ? new Date(e.target.value) : null 
                  }))}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="end_time">Data e Hora Fim *</Label>
                <Input
                  id="end_time"
                  type="datetime-local"
                  value={formData.end_time ? format(formData.end_time, "yyyy-MM-dd'T'HH:mm") : ''}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    end_time: e.target.value ? new Date(e.target.value) : null 
                  }))}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={closeDialog} className="flex-1">
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="flex-1 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
              >
                {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Adicionar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingBlock} onOpenChange={() => setDeletingBlock(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Bloqueio</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover "{deletingBlock?.reason}"? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deletingBlock?.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}