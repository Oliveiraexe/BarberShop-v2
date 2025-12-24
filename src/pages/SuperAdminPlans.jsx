import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Star,
  DollarSign,
  Users,
  Calendar,
  Scissors,
  TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { toast } from "sonner";

const emptyPlan = {
  name: "",
  slug: "",
  description: "",
  price_monthly: 0,
  price_yearly: 0,
  features: [],
  limits: {
    max_barbers: 1,
    max_services: 10,
    max_appointments_month: 100
  },
  is_active: true,
  is_featured: false,
  display_order: 0
};

export default function SuperAdminPlans() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [deletingPlan, setDeletingPlan] = useState(null);
  const [formData, setFormData] = useState(emptyPlan);
  const [featureInput, setFeatureInput] = useState("");

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
      if (authError || !authUser) {
        window.location.href = `/login?next=${window.location.pathname}`;
        return;
      }
      const { data: profile, error: profileError } = await supabase.from('users').select('*').eq('id', authUser.id).single();
      if (profileError) throw profileError;
      if (!profile.is_super_admin) {
        toast.error("Acesso negado");
        window.location.href = "/";
        return;
      }
      setUser({ ...authUser, ...profile });
    } catch (error) {
      window.location.href = `/login?next=${window.location.pathname}`;
    }
  };

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ["subscriptionPlans"],
    queryFn: async () => {
      const { data, error } = await supabase.from('subscription_plans').select('*').order('name', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.is_super_admin,
  });

  const { data: barbershops = [] } = useQuery({
    queryKey: ["allBarbershops"],
    queryFn: async () => {
      const { data, error } = await supabase.from('barbershops').select('*');
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.is_super_admin,
  });

  const createMutation = useMutation({
    /** @param {{name: string, price_monthly?: number, monthly_price?: number, price_yearly?: number, is_active?: boolean, slug?: string, description?: string, features?: any[], limits?: any, is_featured?: boolean, display_order?: number}} data */
    mutationFn: async (data) => {
      const payload = {
        name: data.name,
        monthly_price: data.price_monthly || data.monthly_price || 0,
        is_active: data.is_active !== undefined ? data.is_active : true
      };
      const { data: created, error } = await supabase.from('subscription_plans').insert(payload).select().single();
      if (error) throw error;
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptionPlans"] });
      toast.success("Plano criado com sucesso!");
      setDialogOpen(false);
      setFormData(emptyPlan);
    },
    onError: () => toast.error("Erro ao criar plano"),
  });

  const updateMutation = useMutation({
    /** @param {{id: string|number, data: {name: string, price_monthly?: number, monthly_price?: number, price_yearly?: number, is_active?: boolean}}} param */
    mutationFn: async ({ id, data }) => {
      const payload = {
        name: data.name,
        monthly_price: data.price_monthly || data.monthly_price || 0,
        is_active: data.is_active !== undefined ? data.is_active : true
      };
      const { data: updated, error } = await supabase.from('subscription_plans').update(payload).eq('id', id).select().single();
      if (error) throw error;
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptionPlans"] });
      toast.success("Plano atualizado com sucesso!");
      setDialogOpen(false);
      setEditingPlan(null);
      setFormData(emptyPlan);
    },
    onError: () => toast.error("Erro ao atualizar plano"),
  });

  const deleteMutation = useMutation({
    /** @param {string|number} id */
    mutationFn: async (id) => {
      const { error } = await supabase.from('subscription_plans').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptionPlans"] });
      toast.success("Plano removido com sucesso!");
      setDeletingPlan(null);
    },
    onError: () => toast.error("Erro ao remover plano"),
  });

  const handleOpenDialog = (plan = null) => {
    if (plan) {
      setEditingPlan(plan);
      setFormData(plan);
    } else {
      setEditingPlan(null);
      setFormData(emptyPlan);
    }
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.slug) {
      toast.error("Nome e identificador são obrigatórios");
      return;
    }

    if (editingPlan) {
      updateMutation.mutate({ id: editingPlan.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const addFeature = () => {
    if (featureInput.trim()) {
      setFormData({
        ...formData,
        features: [...(formData.features || []), featureInput.trim()]
      });
      setFeatureInput("");
    }
  };

  const removeFeature = (index) => {
    setFormData({
      ...formData,
      features: formData.features.filter((_, i) => i !== index)
    });
  };

  const getPlanStats = (planSlug) => {
    const count = barbershops.filter(b => b.subscription_plan === planSlug).length;
    return count;
  };

  if (!user?.is_super_admin) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-[#0A0A0B] border-b border-[#2A2A2B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">Gerenciar Planos</h1>
              <p className="text-gray-400 mt-1">Administração Geral do Sistema</p>
            </div>
            <Button
              onClick={() => handleOpenDialog()}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              <Plus className="w-4 h-4 mr-2" />
              Novo Plano
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid sm:grid-cols-4 gap-4 mb-8">
          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <Package className="w-8 h-8 text-blue-600" />
              <div>
                <p className="text-sm text-gray-500">Total de Planos</p>
                <p className="text-2xl font-bold">{plans.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <Users className="w-8 h-8 text-green-600" />
              <div>
                <p className="text-sm text-gray-500">Barbearias Ativas</p>
                <p className="text-2xl font-bold">{barbershops.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-8 h-8 text-[#C9A227]" />
              <div>
                <p className="text-sm text-gray-500">Planos Ativos</p>
                <p className="text-2xl font-bold">{plans.filter(p => p.is_active).length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <DollarSign className="w-8 h-8 text-purple-600" />
              <div>
                <p className="text-sm text-gray-500">MRR Estimado</p>
                <p className="text-2xl font-bold">
                  R$ {barbershops.reduce((sum, b) => {
                    const plan = plans.find(p => p.slug === b.subscription_plan);
                    return sum + (plan?.price_monthly || 0);
                  }, 0).toLocaleString()}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="h-96 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan) => (
              <Card
                key={plan.id}
                className={`p-6 border-2 transition-all hover:shadow-lg ${
                  plan.is_featured ? "border-[#C9A227]" : "border-transparent"
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold">{plan.name}</h3>
                    {plan.is_featured && (
                      <Badge className="mt-1 bg-[#C9A227] text-[#0A0A0B]">
                        <Star className="w-3 h-3 mr-1" />
                        Destaque
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleOpenDialog(plan)}
                      className="h-8 w-8"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setDeletingPlan(plan)}
                      className="h-8 w-8 text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-3xl font-bold text-[#C9A227]">
                    R$ {plan.price_monthly?.toFixed(2)}
                    <span className="text-sm text-gray-500 font-normal">/mês</span>
                  </p>
                  {plan.price_yearly > 0 && (
                    <p className="text-sm text-gray-500">
                      ou R$ {plan.price_yearly?.toFixed(2)}/ano
                    </p>
                  )}
                </div>

                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                  {plan.description}
                </p>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="w-4 h-4 text-gray-400" />
                    <span>{plan.limits?.max_barbers || 0} barbeiros</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Scissors className="w-4 h-4 text-gray-400" />
                    <span>{plan.limits?.max_services || 0} serviços</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span>{plan.limits?.max_appointments_month || 0} agendamentos/mês</span>
                  </div>
                </div>

                <div className="pt-4 border-t space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Clientes</span>
                    <Badge variant="secondary">{getPlanStats(plan.slug)}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Status</span>
                    <Badge variant={plan.is_active ? "default" : "secondary"}>
                      {plan.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Plan Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPlan ? "Editar Plano" : "Novo Plano"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Nome do Plano *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Plano Premium"
                />
              </div>
              <div>
                <Label htmlFor="slug">Identificador *</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase() })}
                  placeholder="Ex: premium"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={2}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="price_monthly">Preço Mensal (R$)</Label>
                <Input
                  id="price_monthly"
                  type="number"
                  step="0.01"
                  value={formData.price_monthly}
                  onChange={(e) => setFormData({ ...formData, price_monthly: parseFloat(e.target.value) })}
                />
              </div>
              <div>
                <Label htmlFor="price_yearly">Preço Anual (R$)</Label>
                <Input
                  id="price_yearly"
                  type="number"
                  step="0.01"
                  value={formData.price_yearly}
                  onChange={(e) => setFormData({ ...formData, price_yearly: parseFloat(e.target.value) })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Limites do Plano</Label>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="max_barbers" className="text-xs">Barbeiros</Label>
                  <Input
                    id="max_barbers"
                    type="number"
                    value={formData.limits?.max_barbers || 0}
                    onChange={(e) => setFormData({
                      ...formData,
                      limits: { ...formData.limits, max_barbers: parseInt(e.target.value) }
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="max_services" className="text-xs">Serviços</Label>
                  <Input
                    id="max_services"
                    type="number"
                    value={formData.limits?.max_services || 0}
                    onChange={(e) => setFormData({
                      ...formData,
                      limits: { ...formData.limits, max_services: parseInt(e.target.value) }
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="max_appointments" className="text-xs">Agend./mês</Label>
                  <Input
                    id="max_appointments"
                    type="number"
                    value={formData.limits?.max_appointments_month || 0}
                    onChange={(e) => setFormData({
                      ...formData,
                      limits: { ...formData.limits, max_appointments_month: parseInt(e.target.value) }
                    })}
                  />
                </div>
              </div>
            </div>

            <div>
              <Label>Funcionalidades</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  placeholder="Digite uma funcionalidade"
                  onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addFeature())}
                />
                <Button type="button" onClick={addFeature}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="mt-2 space-y-1">
                {(formData.features || []).map((feature, index) => (
                  <div key={index} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded">
                    <span className="text-sm">{feature}</span>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => removeFeature(index)}
                      className="h-6 w-6"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <Label htmlFor="is_active">Plano Ativo</Label>
              <Switch
                id="is_active"
                checked={formData.is_active ?? true}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="is_featured">Plano em Destaque</Label>
              <Switch
                id="is_featured"
                checked={formData.is_featured ?? false}
                onCheckedChange={(checked) => setFormData({ ...formData, is_featured: checked })}
              />
            </div>

            <div>
              <Label htmlFor="display_order">Ordem de Exibição</Label>
              <Input
                id="display_order"
                type="number"
                value={formData.display_order || 0}
                onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) })}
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
              {editingPlan ? "Salvar" : "Criar Plano"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingPlan} onOpenChange={() => setDeletingPlan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Plano?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover o plano "{deletingPlan?.name}"? 
              Isso pode afetar {getPlanStats(deletingPlan?.slug)} barbearias.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deletingPlan.id)}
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