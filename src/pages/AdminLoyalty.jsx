import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Plus,
  Pencil,
  Trash2,
  Gift,
  Trophy,
  Star,
  Loader2,
  Settings,
  Users,
  TrendingUp,
  Percent,
  Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { toast } from "sonner";

const rewardTypes = [
  { value: "discount", label: "Desconto", icon: "💸" },
  { value: "service", label: "Serviço Grátis", icon: "✂️" },
  { value: "gift", label: "Brinde", icon: "🎁" }
];

const emptyReward = {
  name: "",
  description: "",
  points_required: 100,
  type: "discount",
  discount_percentage: 10,
  icon: "🎁",
  is_active: true
};

export default function AdminLoyalty() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingReward, setEditingReward] = useState(null);
  const [deletingReward, setDeletingReward] = useState(null);
  const [formData, setFormData] = useState(emptyReward);
  const [programSettings, setProgramSettings] = useState({
    enabled: false,
    program_name: "Programa de Fidelidade",
    points_per_service: 10,
    points_per_real: 1,
    welcome_bonus: 0
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !currentUser) {
        window.location.href = '/login';
        return;
      }

n      const { data: userData, error: userDataError } = await supabase
        .from('users')
        .select('*')
        .eq('id', currentUser.id)
        .single();

n      if (userDataError) throw userDataError;
      setUser(userData);

n      const { data: shops, error: shopsError } = await supabase
        .from('barbershops')
        .select('*')
        .eq('owner_id', currentUser.id)
        .eq('is_active', true);

n      if (shopsError) throw shopsError;
      if (shops && shops.length > 0) setBarbershop(shops[0]);
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      toast.error('Erro ao carregar dados');
      window.location.href = '/login';
    }
  }; 

  const { data: loyaltyProgram, isLoading: loadingProgram } = useQuery({
    queryKey: ["loyaltyProgram", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('loyalty_programs')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .limit(1);

n      if (error) throw error;
      if (data && data.length > 0) {
        setProgramSettings(data[0]);
        return data[0];
      }
      return null;
    },
    enabled: !!barbershop?.id,
  });

  const { data: rewards = [], isLoading: loadingRewards } = useQuery({
    queryKey: ["loyaltyRewards", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('loyalty_rewards')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .order('created_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  const { data: customers = [], isLoading: loadingCustomers } = useQuery({
    queryKey: ["loyaltyCustomers", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customer_loyalty')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .order('points', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  const { data: services = [] } = useQuery({
    queryKey: ["services", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  const saveProgramMutation = useMutation({
    mutationFn: async (data) => {
      if (loyaltyProgram) {
        const { data: updated, error } = await supabase
          .from('loyalty_programs')
          .update(data)
          .eq('id', loyaltyProgram.id)
          .select()
          .single();
        if (error) throw error;
        return updated;
      } else {
        const { data: created, error } = await supabase
          .from('loyalty_programs')
          .insert({ ...data, barbershop_id: barbershop.id })
          .select()
          .single();
        if (error) throw error;
        return created;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["loyaltyProgram"] });
      toast.success("Configurações salvas!");
    },
    onError: () => toast.error("Erro ao salvar configurações"),
  });

  const createRewardMutation = useMutation({
    mutationFn: async (data) => {
      const payload = { 
        ...data,
        barbershop_id: barbershop.id,
        points_required: parseInt(data.points_required)
      };
      const { data: created, error } = await supabase
        .from('loyalty_rewards')
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["loyaltyRewards"] });
      toast.success("Recompensa adicionada!");
      closeDialog();
    },
    onError: () => toast.error("Erro ao adicionar recompensa"),
  });

  const updateRewardMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const payload = {
        ...data,
        points_required: parseInt(data.points_required)
      };
      const { data: updated, error } = await supabase
        .from('loyalty_rewards')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["loyaltyRewards"] });
      toast.success("Recompensa atualizada!");
      closeDialog();
    },
    onError: () => toast.error("Erro ao atualizar recompensa"),
  });

  const deleteRewardMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('loyalty_rewards')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["loyaltyRewards"] });
      toast.success("Recompensa removida!");
      setDeletingReward(null);
    },
    onError: () => toast.error("Erro ao remover recompensa"),
  });

  const handleSaveProgram = () => {
    saveProgramMutation.mutate(programSettings);
  };

  const openDialog = (reward = null) => {
    if (reward) {
      setEditingReward(reward);
      setFormData({
        name: reward.name || "",
        description: reward.description || "",
        points_required: reward.points_required || 100,
        type: reward.type || "discount",
        discount_percentage: reward.discount_percentage || 10,
        service_id: reward.service_id || "",
        icon: reward.icon || "🎁",
        is_active: reward.is_active !== false
      });
    } else {
      setEditingReward(null);
      setFormData(emptyReward);
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingReward(null);
    setFormData(emptyReward);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.points_required) {
      toast.error("Nome e pontos são obrigatórios");
      return;
    }

    if (editingReward) {
      updateRewardMutation.mutate({ id: editingReward.id, data: formData });
    } else {
      createRewardMutation.mutate(formData);
    }
  };

  const tierColors = {
    bronze: "bg-orange-100 text-orange-800",
    silver: "bg-gray-100 text-gray-800",
    gold: "bg-yellow-100 text-yellow-800",
    platinum: "bg-purple-100 text-purple-800"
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
          <Star className="w-16 h-16 text-gray-300 mx-auto mb-4" />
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
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Programa de Fidelidade</h1>
              <p className="text-gray-500 mt-1">Recompense seus clientes mais fiéis</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">
                {programSettings.enabled ? "Ativo" : "Desativado"}
              </span>
              <Switch
                checked={programSettings.enabled}
                onCheckedChange={(checked) => {
                  const newSettings = { ...programSettings, enabled: checked };
                  setProgramSettings(newSettings);
                  saveProgramMutation.mutate(newSettings);
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Clientes Ativos</p>
                <p className="text-2xl font-bold">{customers.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Recompensas</p>
                <p className="text-2xl font-bold">{rewards.filter(r => r.is_active).length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#C9A227]/20 flex items-center justify-center">
                <Star className="w-6 h-6 text-[#C9A227]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Pontos em Circulação</p>
                <p className="text-2xl font-bold">
                  {customers.reduce((sum, c) => sum + (c.points_balance || 0), 0).toLocaleString()}
                </p>
              </div>
            </div>
          </Card>
        </div>

        <Tabs defaultValue="settings" className="w-full">
          <TabsList className="w-full justify-start bg-transparent border-b rounded-none p-0 h-auto mb-6">
            <TabsTrigger value="settings" className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#C9A227] data-[state=active]:text-[#C9A227] px-6 py-3">
              <Settings className="w-4 h-4 mr-2" />
              Configurações
            </TabsTrigger>
            <TabsTrigger value="rewards" className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#C9A227] data-[state=active]:text-[#C9A227] px-6 py-3">
              <Gift className="w-4 h-4 mr-2" />
              Recompensas
            </TabsTrigger>
            <TabsTrigger value="customers" className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#C9A227] data-[state=active]:text-[#C9A227] px-6 py-3">
              <Users className="w-4 h-4 mr-2" />
              Clientes
            </TabsTrigger>
          </TabsList>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <Card className="p-6 border-0 shadow-sm">
              <div className="space-y-6">
                <div>
                  <Label htmlFor="program_name">Nome do Programa</Label>
                  <Input
                    id="program_name"
                    value={programSettings.program_name}
                    onChange={(e) => setProgramSettings(prev => ({ ...prev, program_name: e.target.value }))}
                    className="mt-1"
                  />
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="points_per_service">Pontos por Serviço</Label>
                    <div className="relative mt-1">
                      <Star className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        id="points_per_service"
                        type="number"
                        min="1"
                        value={programSettings.points_per_service}
                        onChange={(e) => setProgramSettings(prev => ({ ...prev, points_per_service: parseInt(e.target.value) }))}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="points_per_real">Pontos por Real Gasto</Label>
                    <div className="relative mt-1">
                      <TrendingUp className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        id="points_per_real"
                        type="number"
                        min="0"
                        step="0.1"
                        value={programSettings.points_per_real}
                        onChange={(e) => setProgramSettings(prev => ({ ...prev, points_per_real: parseFloat(e.target.value) }))}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="welcome_bonus">Bônus de Boas-Vindas</Label>
                    <div className="relative mt-1">
                      <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        id="welcome_bonus"
                        type="number"
                        min="0"
                        value={programSettings.welcome_bonus}
                        onChange={(e) => setProgramSettings(prev => ({ ...prev, welcome_bonus: parseInt(e.target.value) }))}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleSaveProgram}
                  disabled={saveProgramMutation.isPending}
                  className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
                >
                  {saveProgramMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  Salvar Configurações
                </Button>
              </div>
            </Card>
          </TabsContent>

          {/* Rewards Tab */}
          <TabsContent value="rewards">
            <div className="flex justify-between items-center mb-6">
              <p className="text-sm text-gray-500">
                {rewards.length} recompensas cadastradas
              </p>
              <Button onClick={() => openDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
                <Plus className="w-4 h-4 mr-2" />
                Nova Recompensa
              </Button>
            </div>

            {loadingRewards ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="h-48 animate-pulse bg-gray-100" />
                ))}
              </div>
            ) : rewards.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {rewards.map((reward) => (
                  <Card key={reward.id} className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center text-2xl">
                        {reward.icon}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDialog(reward)}
                          className="h-8 w-8"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingReward(reward)}
                          className="h-8 w-8 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">{reward.name}</h3>
                        <Badge variant={reward.is_active ? "default" : "secondary"}>
                          {reward.is_active ? "Ativo" : "Inativo"}
                        </Badge>
                      </div>

                      {reward.description && (
                        <p className="text-sm text-gray-500 line-clamp-2">{reward.description}</p>
                      )}

                      <div className="pt-3 border-t">
                        <p className="text-2xl font-bold text-[#C9A227]">
                          {reward.points_required} pontos
                        </p>
                        <Badge variant="secondary" className="mt-2">
                          {rewardTypes.find(t => t.value === reward.type)?.icon} {rewardTypes.find(t => t.value === reward.type)?.label}
                        </Badge>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Gift className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600">
                  Nenhuma recompensa cadastrada
                </h3>
                <p className="text-gray-500 mt-2 mb-4">
                  Adicione recompensas para engajar seus clientes
                </p>
                <Button onClick={() => openDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Recompensa
                </Button>
              </div>
            )}
          </TabsContent>

          {/* Customers Tab */}
          <TabsContent value="customers">
            {loadingCustomers ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="h-24 animate-pulse bg-gray-100" />
                ))}
              </div>
            ) : customers.length > 0 ? (
              <div className="space-y-4">
                {customers.map((customer) => (
                  <Card key={customer.id} className="p-4 border-0 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center text-white font-bold">
                          {customer.client_name?.charAt(0) || "C"}
                        </div>
                        <div>
                          <h3 className="font-semibold">{customer.client_name}</h3>
                          <p className="text-sm text-gray-500">{customer.appointments_count || 0} agendamentos</p>
                        </div>
                      </div>
                      <div className="text-right flex items-center gap-4">
                        <Badge className={tierColors[customer.tier || "bronze"]}>
                          {(customer.tier || "bronze").toUpperCase()}
                        </Badge>
                        <div>
                          <p className="text-2xl font-bold text-[#C9A227]">
                            {customer.points_balance || 0}
                          </p>
                          <p className="text-sm text-gray-500">pontos</p>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600">
                  Nenhum cliente no programa ainda
                </h3>
                <p className="text-gray-500 mt-2">
                  Os clientes serão adicionados automaticamente ao completar agendamentos
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Reward Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingReward ? "Editar Recompensa" : "Nova Recompensa"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Nome da Recompensa *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: 10% de Desconto"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descreva a recompensa..."
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="type">Tipo</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {rewardTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.icon} {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="points_required">Pontos Necessários *</Label>
                  <Input
                    id="points_required"
                    type="number"
                    min="1"
                    value={formData.points_required}
                    onChange={(e) => setFormData(prev => ({ ...prev, points_required: e.target.value }))}
                    className="mt-1"
                  />
                </div>
              </div>

              {formData.type === "discount" && (
                <div>
                  <Label htmlFor="discount_percentage">Porcentagem de Desconto (%)</Label>
                  <div className="relative mt-1">
                    <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="discount_percentage"
                      type="number"
                      min="1"
                      max="100"
                      value={formData.discount_percentage}
                      onChange={(e) => setFormData(prev => ({ ...prev, discount_percentage: parseInt(e.target.value) }))}
                      className="pl-10"
                    />
                  </div>
                </div>
              )}

              {formData.type === "service" && (
                <div>
                  <Label htmlFor="service_id">Serviço Gratuito</Label>
                  <Select
                    value={formData.service_id}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, service_id: value }))}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione um serviço" />
                    </SelectTrigger>
                    <SelectContent>
                      {services.map((service) => (
                        <SelectItem key={service.id} value={service.id}>
                          {service.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label htmlFor="icon">Ícone (Emoji)</Label>
                <Input
                  id="icon"
                  value={formData.icon}
                  onChange={(e) => setFormData(prev => ({ ...prev, icon: e.target.value }))}
                  placeholder="🎁"
                  maxLength={2}
                  className="mt-1"
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="is_active">Recompensa ativa</Label>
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
                disabled={createRewardMutation.isPending || updateRewardMutation.isPending}
                className="flex-1 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
              >
                {(createRewardMutation.isPending || updateRewardMutation.isPending) && (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                )}
                {editingReward ? "Salvar" : "Adicionar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingReward} onOpenChange={() => setDeletingReward(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Recompensa</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover "{deletingReward?.name}"? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteRewardMutation.mutate(deletingReward?.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteRewardMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}