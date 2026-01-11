import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Users,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  UserCircle,
  Mail,
  Phone as PhoneIcon,
  Shield
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { goToLogin } from '@/lib/goToLogin';
import PhoneInput from "@/components/utils/PhoneInput";

const roleLabels = {
  barber: "Barbeiro",
  receptionist: "Recepcionista",
  manager: "Gerente"
};

const roleColors = {
  barber: "bg-blue-100 text-blue-800",
  receptionist: "bg-green-100 text-green-800",
  manager: "bg-purple-100 text-purple-800"
};

const emptyStaff = {
  name: "",
  email: "",
  phone: "",
  role: "receptionist",
  barber_id: "",
  permissions: {
    view_appointments: true,
    manage_appointments: false,
    view_reports: false,
    manage_services: false
  }
};

export default function AdminStaff() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [deletingStaff, setDeletingStaff] = useState(null);
  const [formData, setFormData] = useState(emptyStaff);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !currentUser) {
        goToLogin();
        return;
      }
      setUser(currentUser);
      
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
      goToLogin();
    }
  }; 

  const { data: staff = [], isLoading } = useQuery({
    queryKey: ["staff", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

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

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const payload = { ...data, barbershop_id: barbershop.id };
      const { data: created, error } = await supabase
        .from('staff')
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["staff"]);
      toast.success("Funcionário cadastrado com sucesso!");
      setDialogOpen(false);
      setFormData(emptyStaff);
    },
    onError: (error) => {
      toast.error("Erro ao cadastrar funcionário: " + (error.message || "Tente novamente"));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { data: updated, error } = await supabase
        .from('staff')
        .update(data)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["staff"]);
      toast.success("Funcionário atualizado com sucesso!");
      setDialogOpen(false);
      setEditingStaff(null);
      setFormData(emptyStaff);
    },
    onError: (error) => {
      toast.error("Erro ao atualizar: " + (error.message || "Tente novamente"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { data: deleted, error } = await supabase
        .from('staff')
        .delete()
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return deleted;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["staff"]);
      toast.success("Funcionário removido com sucesso!");
      setDeletingStaff(null);
    },
    onError: (error) => {
      toast.error("Erro ao remover: " + (error.message || "Tente novamente"));
    },
  });

  const handleOpenDialog = (staffMember = null) => {
    if (staffMember) {
      setEditingStaff(staffMember);
      setFormData(staffMember);
    } else {
      setEditingStaff(null);
      setFormData(emptyStaff);
    }
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.email || !formData.role) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    if (editingStaff) {
      updateMutation.mutate({ id: editingStaff.id, data: formData });
    } else {
      createMutation.mutate(formData);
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
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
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
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Equipe</h1>
              <p className="text-gray-500 mt-1">Gerencie os funcionários da barbearia</p>
            </div>
            <Button
              onClick={() => handleOpenDialog()}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Funcionário
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-48 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : staff.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {staff.map((member) => (
              <Card key={member.id} className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-full bg-[#C9A227]/10 flex items-center justify-center">
                    <UserCircle className="w-6 h-6 text-[#C9A227]" />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleOpenDialog(member)}
                      className="h-8 w-8"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setDeletingStaff(member)}
                      className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <h3 className="font-semibold text-lg mb-1">{member.name}</h3>
                <Badge className={`${roleColors[member.role]} mb-3`}>
                  {roleLabels[member.role]}
                </Badge>

                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    {member.email}
                  </div>
                  {member.phone && (
                    <div className="flex items-center gap-2">
                      <PhoneIcon className="w-4 h-4" />
                      {member.phone}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Status</span>
                    <Badge variant={member.is_active ? "default" : "secondary"}>
                      {member.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600">
              Nenhum funcionário cadastrado
            </h3>
            <p className="text-gray-500 mt-2 mb-6">
              Adicione membros à sua equipe para gerenciar a barbearia
            </p>
            <Button
              onClick={() => handleOpenDialog()}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Primeiro Funcionário
            </Button>
          </div>
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingStaff ? "Editar Funcionário" : "Novo Funcionário"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="name">Nome *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Nome completo"
                className="mt-1"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="email@exemplo.com"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="phone">Telefone</Label>
                <PhoneInput
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="role">Função *</Label>
              <Select
                value={formData.role}
                onValueChange={(value) => setFormData({ ...formData, role: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="receptionist">Recepcionista</SelectItem>
                  <SelectItem value="manager">Gerente</SelectItem>
                  <SelectItem value="barber">Barbeiro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.role === "barber" && (
              <div>
                <Label htmlFor="barber">Vincular Barbeiro</Label>
                <Select
                  value={formData.barber_id}
                  onValueChange={(value) => setFormData({ ...formData, barber_id: value })}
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
              </div>
            )}

            <div className="pt-4 border-t">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-5 h-5 text-[#C9A227]" />
                <Label className="text-base font-semibold">Permissões</Label>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="view_appointments" className="font-normal">
                    Visualizar agendamentos
                  </Label>
                  <Switch
                    id="view_appointments"
                    checked={formData.permissions.view_appointments}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, view_appointments: checked }
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="manage_appointments" className="font-normal">
                    Gerenciar agendamentos
                  </Label>
                  <Switch
                    id="manage_appointments"
                    checked={formData.permissions.manage_appointments}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, manage_appointments: checked }
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="view_reports" className="font-normal">
                    Ver relatórios
                  </Label>
                  <Switch
                    id="view_reports"
                    checked={formData.permissions.view_reports}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, view_reports: checked }
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="manage_services" className="font-normal">
                    Gerenciar serviços
                  </Label>
                  <Switch
                    id="manage_services"
                    checked={formData.permissions.manage_services}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        permissions: { ...formData.permissions, manage_services: checked }
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <Label htmlFor="is_active">Status Ativo</Label>
              <Switch
                id="is_active"
                checked={formData.is_active ?? true}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending || updateMutation.isPending}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              {(createMutation.isPending || updateMutation.isPending) && (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              )}
              {editingStaff ? "Salvar Alterações" : "Adicionar Funcionário"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingStaff} onOpenChange={() => setDeletingStaff(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Funcionário?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover {deletingStaff?.name}? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deletingStaff.id)}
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