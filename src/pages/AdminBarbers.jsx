import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  User,
  Star,
  Phone,
  Mail,
  Camera,
  Loader2,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";

const emptyBarber = {
  name: "",
  photo_url: "",
  bio: "",
  phone: "",
  email: "",
  specialties: [],
  is_active: true
};

export default function AdminBarbers() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBarber, setEditingBarber] = useState(null);
  const [deletingBarber, setDeletingBarber] = useState(null);
  const [formData, setFormData] = useState(emptyBarber);
  const [newSpecialty, setNewSpecialty] = useState("");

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

  const { data: barbers = [], isLoading } = useQuery({
    queryKey: ["adminBarbers", barbershop?.id],
    queryFn: () => base44.entities.Barber.filter({ barbershop_id: barbershop.id }),
    enabled: !!barbershop?.id,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Barber.create({ ...data, barbershop_id: barbershop.id }),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminBarbers"]);
      toast.success("Barbeiro adicionado!");
      closeDialog();
    },
    onError: () => toast.error("Erro ao adicionar barbeiro"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Barber.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminBarbers"]);
      toast.success("Barbeiro atualizado!");
      closeDialog();
    },
    onError: () => toast.error("Erro ao atualizar barbeiro"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Barber.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminBarbers"]);
      toast.success("Barbeiro removido!");
      setDeletingBarber(null);
    },
    onError: () => toast.error("Erro ao remover barbeiro"),
  });

  const openDialog = (barber = null) => {
    if (barber) {
      setEditingBarber(barber);
      setFormData({
        name: barber.name || "",
        photo_url: barber.photo_url || "",
        bio: barber.bio || "",
        phone: barber.phone || "",
        email: barber.email || "",
        specialties: barber.specialties || [],
        is_active: barber.is_active !== false
      });
    } else {
      setEditingBarber(null);
      setFormData(emptyBarber);
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingBarber(null);
    setFormData(emptyBarber);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name) {
      toast.error("O nome é obrigatório");
      return;
    }

    if (editingBarber) {
      updateMutation.mutate({ id: editingBarber.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, photo_url: file_url }));
      toast.success("Imagem carregada!");
    } catch (error) {
      toast.error("Erro ao carregar imagem");
    }
  };

  const addSpecialty = () => {
    if (newSpecialty && !formData.specialties.includes(newSpecialty)) {
      setFormData(prev => ({
        ...prev,
        specialties: [...prev.specialties, newSpecialty]
      }));
      setNewSpecialty("");
    }
  };

  const removeSpecialty = (specialty) => {
    setFormData(prev => ({
      ...prev,
      specialties: prev.specialties.filter(s => s !== specialty)
    }));
  };

  if (!barbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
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
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Barbeiros</h1>
              <p className="text-gray-500 mt-1">Gerencie a equipe da sua barbearia</p>
            </div>
            <Button onClick={() => openDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
              <Plus className="w-4 h-4 mr-2" />
              Novo Barbeiro
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-64 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : barbers.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {barbers.map((barber) => (
              <Card key={barber.id} className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <Avatar className="w-16 h-16 border-2 border-[#C9A227]">
                    <AvatarImage src={barber.photo_url} />
                    <AvatarFallback className="bg-[#0A0A0B] text-[#C9A227] text-xl">
                      {barber.name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openDialog(barber)}
                      className="h-8 w-8"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingBarber(barber)}
                      className="h-8 w-8 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg">{barber.name}</h3>
                    <Badge variant={barber.is_active ? "default" : "secondary"}>
                      {barber.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <Star className="w-4 h-4 text-[#C9A227] fill-[#C9A227]" />
                    <span>{barber.rating?.toFixed(1) || "Novo"}</span>
                    <span>({barber.total_reviews || 0} avaliações)</span>
                  </div>

                  {barber.specialties && barber.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {barber.specialties.map((specialty, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {specialty}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600">
              Nenhum barbeiro cadastrado
            </h3>
            <p className="text-gray-500 mt-2 mb-4">
              Adicione barbeiros para começar a receber agendamentos
            </p>
            <Button onClick={() => openDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Barbeiro
            </Button>
          </div>
        )}
      </div>

      {/* Edit/Create Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingBarber ? "Editar Barbeiro" : "Novo Barbeiro"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Photo */}
            <div className="flex justify-center">
              <div className="relative">
                <Avatar className="w-24 h-24 border-2 border-[#C9A227]">
                  <AvatarImage src={formData.photo_url} />
                  <AvatarFallback className="bg-[#0A0A0B] text-[#C9A227] text-2xl">
                    {formData.name?.charAt(0) || "?"}
                  </AvatarFallback>
                </Avatar>
                <label className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#C9A227] flex items-center justify-center cursor-pointer hover:bg-[#E8D48A]">
                  <Camera className="w-4 h-4 text-[#0A0A0B]" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Nome *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Nome do barbeiro"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="bio">Biografia</Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                  placeholder="Uma breve descrição..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Telefone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(00) 00000-0000"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="email@exemplo.com"
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label>Especialidades</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    value={newSpecialty}
                    onChange={(e) => setNewSpecialty(e.target.value)}
                    placeholder="Ex: Corte Degradê"
                    onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addSpecialty())}
                  />
                  <Button type="button" onClick={addSpecialty} variant="outline">
                    Adicionar
                  </Button>
                </div>
                {formData.specialties.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.specialties.map((specialty, idx) => (
                      <Badge key={idx} variant="secondary" className="pr-1">
                        {specialty}
                        <button
                          type="button"
                          onClick={() => removeSpecialty(specialty)}
                          className="ml-1 hover:text-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="is_active">Barbeiro ativo</Label>
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={closeDialog} className="flex-1">
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="flex-1 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                )}
                {editingBarber ? "Salvar" : "Adicionar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingBarber} onOpenChange={() => setDeletingBarber(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Barbeiro</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover {deletingBarber?.name}? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deletingBarber?.id)}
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