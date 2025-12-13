import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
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
  title: "",
  barber_id: "",
  start_date: null,
  end_date: null,
  all_day: true,
  start_time: "09:00",
  end_time: "18:00"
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
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      const barbershops = await base44.entities.Barbershop.filter({ owner_id: currentUser.id });
      if (barbershops.length > 0) {
        setBarbershop(barbershops[0]);
      }
    } catch (error) {
      base44.auth.redirectToLogin();
    }
  };

  const { data: blockedTimes = [], isLoading } = useQuery({
    queryKey: ["blockedTimes", barbershop?.id],
    queryFn: () => base44.entities.BlockedTime.filter({ barbershop_id: barbershop.id }, "-start_date"),
    enabled: !!barbershop?.id,
  });

  const { data: barbers = [] } = useQuery({
    queryKey: ["barbers", barbershop?.id],
    queryFn: () => base44.entities.Barber.filter({ barbershop_id: barbershop.id }),
    enabled: !!barbershop?.id,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.BlockedTime.create({ 
      ...data, 
      barbershop_id: barbershop.id,
      start_date: format(data.start_date, "yyyy-MM-dd"),
      end_date: data.end_date ? format(data.end_date, "yyyy-MM-dd") : format(data.start_date, "yyyy-MM-dd")
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(["blockedTimes"]);
      toast.success("Bloqueio adicionado!");
      closeDialog();
    },
    onError: () => toast.error("Erro ao adicionar bloqueio"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.BlockedTime.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["blockedTimes"]);
      toast.success("Bloqueio removido!");
      setDeletingBlock(null);
    },
    onError: () => toast.error("Erro ao remover bloqueio"),
  });

  const openDialog = (block = null) => {
    if (block) {
      setEditingBlock(block);
      setFormData({
        title: block.title || "",
        barber_id: block.barber_id || "",
        start_date: block.start_date ? parseISO(block.start_date) : null,
        end_date: block.end_date ? parseISO(block.end_date) : null,
        all_day: block.all_day !== false,
        start_time: block.start_time || "09:00",
        end_time: block.end_time || "18:00"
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
    if (!formData.title || !formData.start_date) {
      toast.error("Título e data são obrigatórios");
      return;
    }

    createMutation.mutate(formData);
  };

  const getBarberName = (id) => {
    if (!id) return "Toda a barbearia";
    const barber = barbers.find(b => b.id === id);
    return barber?.name || "Barbeiro";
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
                      <h3 className="font-semibold">{block.title}</h3>
                      <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>
                            {format(parseISO(block.start_date), "dd/MM/yyyy", { locale: ptBR })}
                            {block.end_date && block.end_date !== block.start_date && (
                              <> - {format(parseISO(block.end_date), "dd/MM/yyyy", { locale: ptBR })}</>
                            )}
                          </span>
                        </div>
                        {!block.all_day && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>{block.start_time} - {block.end_time}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          <span>{getBarberName(block.barber_id)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={block.all_day ? "default" : "secondary"}>
                      {block.all_day ? "Dia Inteiro" : "Parcial"}
                    </Badge>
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
                <Label htmlFor="title">Título *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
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
                    <SelectValue placeholder="Toda a barbearia" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Toda a barbearia</SelectItem>
                    {barbers.map((barber) => (
                      <SelectItem key={barber.id} value={barber.id}>
                        {barber.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Data Início *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full mt-1 justify-start">
                        <Calendar className="w-4 h-4 mr-2" />
                        {formData.start_date 
                          ? format(formData.start_date, "dd/MM/yyyy")
                          : "Selecionar"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <CalendarComponent
                        mode="single"
                        selected={formData.start_date}
                        onSelect={(date) => setFormData(prev => ({ ...prev, start_date: date }))}
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <Label>Data Fim</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full mt-1 justify-start">
                        <Calendar className="w-4 h-4 mr-2" />
                        {formData.end_date 
                          ? format(formData.end_date, "dd/MM/yyyy")
                          : "Mesmo dia"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <CalendarComponent
                        mode="single"
                        selected={formData.end_date}
                        onSelect={(date) => setFormData(prev => ({ ...prev, end_date: date }))}
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="all_day">Dia inteiro</Label>
                <Switch
                  id="all_day"
                  checked={formData.all_day}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, all_day: checked }))}
                />
              </div>

              {!formData.all_day && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start_time">Hora Início</Label>
                    <Input
                      id="start_time"
                      type="time"
                      value={formData.start_time}
                      onChange={(e) => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="end_time">Hora Fim</Label>
                    <Input
                      id="end_time"
                      type="time"
                      value={formData.end_time}
                      onChange={(e) => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                      className="mt-1"
                    />
                  </div>
                </div>
              )}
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
              Tem certeza que deseja remover "{deletingBlock?.title}"? Esta ação não pode ser desfeita.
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