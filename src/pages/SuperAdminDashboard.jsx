import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Loader2,
  Building2,
  Users,
  TrendingUp,
  DollarSign,
  Shield,
  Search,
  Eye,
  Trash2,
  Ban,
  CheckCircle,
  Plus,
  Edit,
  Database,
  Menu,
  Calendar,
  CreditCard,
  RefreshCw,
  FileText,
  Download,
  Package
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import Sidebar from "@/components/admin/Sidebar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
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
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function SuperAdminDashboard() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchUserQuery, setSearchUserQuery] = useState("");
  const [searchBookingQuery, setSearchBookingQuery] = useState("");
  const [deleteDialog, setDeleteDialog] = useState({ open: false, barbershop: null });
  const [deleteUserDialog, setDeleteUserDialog] = useState({ open: false, user: null });
  const [userDialog, setUserDialog] = useState({ open: false, user: null });
  const [subscriptionDialog, setSubscriptionDialog] = useState({ open: false, subscription: null });
  const [receiptDialog, setReceiptDialog] = useState({ open: false, subscription: null });
  const [planDialog, setPlanDialog] = useState({ open: false, plan: null });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("barbershops");
  const [searchSubscriptionQuery, setSearchSubscriptionQuery] = useState("");
  const [searchPlanQuery, setSearchPlanQuery] = useState("");
  const [userForm, setUserForm] = useState({
    email: "",
    full_name: "",
    is_super_admin: false,
    can_create_barbershop: false
  });
  const [subscriptionForm, setSubscriptionForm] = useState({
    plan_slug: "",
    status: "",
    billing_cycle: "monthly"
  });
  const [planForm, setPlanForm] = useState({
    name: "",
    slug: "",
    monthly_price: "",
    yearly_price: "",
    description: "",
    features: [],
    is_active: true,
    max_barbers: "",
    is_popular: false
  });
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
      // Verificar se é super admin
      if (!profile.is_super_admin) {
        toast.error("Acesso negado - área restrita");
        window.location.href = createPageUrl("Home");
        return;
      }
      setUser({ ...authUser, ...profile });
    } catch (error) {
      window.location.href = `/login?next=${window.location.pathname}`;
    }
  }; 

  const { data: barbershops = [], isLoading } = useQuery({
    queryKey: ["allBarbershops"],
    queryFn: async () => {
      const { data, error } = await supabase.from('barbershops').select('*').order('created_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const { data: users = [] } = useQuery({
    queryKey: ["allUsers"],
    queryFn: async () => {
      const { data, error } = await supabase.from('users').select('*');
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["allAppointments"],
    queryFn: async () => {
      const { data, error } = await supabase.from('appointments').select('*').order('created_date', { ascending: false }).limit(500);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ["allSubscriptions"],
    queryFn: async () => {
      const { data, error } = await supabase.from('subscriptions').select('*');
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const { data: plans = [] } = useQuery({
    queryKey: ["subscriptionPlans"],
    queryFn: async () => {
      const { data, error } = await supabase.from('subscription_plans').select('*');
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const { data: allBarbershops = [] } = useQuery({
    queryKey: ["barbershopsForBookings"],
    queryFn: async () => {
      const { data, error } = await supabase.from('barbershops').select('*');
      if (error) throw error;
      return data || [];
    },
    enabled: !!user && activeTab === "bookings",
  });

/** @type {import('@tanstack/react-query').UseMutationResult<void, unknown, {id:any,is_active:any}>} */
  const toggleStatusMutation = useMutation({
    mutationFn: async (vars) => {
      const { id, is_active } = vars || {};
      const { error } = await supabase.from('barbershops').update({ is_active }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allBarbershops"] });
      toast.success("Status atualizado!");
    },
  });

/** @type {import('@tanstack/react-query').UseMutationResult<void, unknown, {id:any}>} */
  const deleteMutation = useMutation({
    mutationFn: async (vars) => {
      const { id } = vars || {};
      const { error } = await supabase.from('barbershops').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allBarbershops"] });
      toast.success("Barbearia excluída!");
      setDeleteDialog({ open: false, barbershop: null });
    },
  });

/** @type {import('@tanstack/react-query').UseMutationResult<void, unknown, {id:any}>} */
  const deleteUserMutation = useMutation({
    mutationFn: async (vars) => {
      const { id } = vars || {};
      const { error } = await supabase.from('users').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allUsers"] });
      toast.success("Usuário excluído!");
      setDeleteUserDialog({ open: false, user: null });
    },
    onError: () => {
      toast.error("Erro ao excluir usuário");
    }
  });

/** @type {import('@tanstack/react-query').UseMutationResult<void, unknown, {id:any,data:any}>} */
  const updateUserMutation = useMutation({
    mutationFn: async (vars) => {
      const { id, data } = vars || {};
      const { error } = await supabase.from('users').update(data).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allUsers"] });
      toast.success("Usuário atualizado!");
      setUserDialog({ open: false, user: null });
    },
  });

/** @type {import('@tanstack/react-query').UseMutationResult<void, unknown, {id:any,data:any}>} */
  const updateSubscriptionMutation = useMutation({
    mutationFn: async (vars) => {
      const { id, data } = vars || {};
      const { error } = await supabase.from('subscriptions').update(data).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allSubscriptions"] });
      toast.success("Assinatura atualizada!");
      setSubscriptionDialog({ open: false, subscription: null });
    },
  });

/** @type {import('@tanstack/react-query').UseMutationResult<void, unknown, {id:any,subscription:any}>} */
  const renewSubscriptionMutation = useMutation({
    mutationFn: async (vars) => {
      const { id, subscription } = vars || {};
      const newEndDate = new Date();
      newEndDate.setMonth(newEndDate.getMonth() + (subscription?.billing_cycle === "yearly" ? 12 : 1));
      const { error } = await supabase.from('subscriptions').update({
        status: "active",
        current_period_start: new Date().toISOString().split('T')[0],
        current_period_end: newEndDate.toISOString().split('T')[0]
      }).eq('id', id);
      if (error) throw error;
      return;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allSubscriptions"] });
      toast.success("Assinatura renovada!");
    },
    onError: () => {
      toast.error("Erro ao renovar assinatura");
    }
  });

/** @type {import('@tanstack/react-query').UseMutationResult<any, unknown, any>} */
  const createPlanMutation = useMutation({
    mutationFn: async (data) => {
      const payload = {
        name: data.name,
        slug: data.slug,
        monthly_price: data.monthly_price || 0,
        yearly_price: data.yearly_price || 0,
        description: data.description || null,
        features: data.features || [],
        is_active: data.is_active !== undefined ? data.is_active : true,
        max_barbers: data.max_barbers || null,
        is_popular: data.is_popular || false
      };
      const { data: created, error } = await supabase.from('subscription_plans').insert(payload).select().single();
      if (error) throw error;
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptionPlans"] });
      toast.success("Plano criado!");
      setPlanDialog({ open: false, plan: null });
    },
    onError: () => toast.error("Erro ao criar plano")
  });

/** @type {import('@tanstack/react-query').UseMutationResult<any, unknown, {id:any,data:any}>} */
  const updatePlanMutation = useMutation({
    mutationFn: async (vars) => {
      const { id, data } = vars || {};
      const payload = {
        name: data?.name,
        slug: data?.slug,
        monthly_price: data?.monthly_price || 0,
        yearly_price: data?.yearly_price || 0,
        description: data?.description || null,
        features: data?.features || [],
        is_active: data?.is_active !== undefined ? data.is_active : true,
        max_barbers: data?.max_barbers || null,
        is_popular: data?.is_popular || false
      };
      const { data: updated, error } = await supabase.from('subscription_plans').update(payload).eq('id', id).select().single();
      if (error) throw error;
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptionPlans"] });
      toast.success("Plano atualizado!");
      setPlanDialog({ open: false, plan: null });
    },
    onError: () => toast.error("Erro ao atualizar plano")
  });

/** @type {import('@tanstack/react-query').UseMutationResult<void, unknown, {id:any}>} */
  const deletePlanMutation = useMutation({
    mutationFn: async (vars) => {
      const { id } = vars || {};
      const { error } = await supabase.from('subscription_plans').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptionPlans"] });
      toast.success("Plano excluído!");
    },
    onError: () => toast.error("Erro ao excluir plano")
  });

  const handleEditUser = (user) => {
    setUserForm({
      email: user.email || "",
      full_name: user.full_name || "",
      is_super_admin: user.is_super_admin || false,
      can_create_barbershop: user.can_create_barbershop || false
    });
    setUserDialog({ open: true, user });
  };

  const handleSaveUser = () => {
    if (!userDialog.user) return;
    updateUserMutation.mutate({
      id: userDialog.user.id,
      data: {
        full_name: userForm.full_name,
        is_super_admin: userForm.is_super_admin,
        can_create_barbershop: userForm.can_create_barbershop
      }
    });
  };

  const handleEditSubscription = (subscription) => {
    setSubscriptionForm({
      plan_slug: subscription.plan_slug || "",
      status: subscription.status || "",
      billing_cycle: subscription.billing_cycle || "monthly"
    });
    setSubscriptionDialog({ open: true, subscription });
  };

  const handleSaveSubscription = () => {
    if (!subscriptionDialog.subscription) return;
    updateSubscriptionMutation.mutate({
      id: subscriptionDialog.subscription.id,
      data: subscriptionForm
    });
  };

  const handleRenewSubscription = (subscription) => {
    renewSubscriptionMutation.mutate({ id: subscription.id, subscription });
  };

  const handleEditPlan = (plan) => {
    setPlanForm({
      name: plan.name || "",
      slug: plan.slug || "",
      monthly_price: plan.monthly_price?.toString() || "",
      yearly_price: plan.yearly_price?.toString() || "",
      description: plan.description || "",
      features: plan.features || [],
      is_active: plan.is_active ?? true,
      max_barbers: plan.max_barbers?.toString() || "",
      is_popular: plan.is_popular || false
    });
    setPlanDialog({ open: true, plan });
  };

  const handleSavePlan = () => {
    const data = {
      name: planForm.name,
      slug: planForm.slug,
      monthly_price: parseFloat(planForm.monthly_price) || 0,
      yearly_price: parseFloat(planForm.yearly_price) || 0,
      description: planForm.description,
      features: planForm.features,
      is_active: planForm.is_active,
      max_barbers: parseInt(planForm.max_barbers) || null,
      is_popular: planForm.is_popular
    };

    if (planDialog.plan) {
      updatePlanMutation.mutate({ id: planDialog.plan.id, data });
    } else {
      createPlanMutation.mutate(data);
    }
  };

  const handleAddFeature = () => {
    if (featureInput.trim()) {
      setPlanForm(prev => ({
        ...prev,
        features: [...prev.features, featureInput.trim()]
      }));
      setFeatureInput("");
    }
  };

  const handleRemoveFeature = (index) => {
    setPlanForm(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  const handleDownloadReceipt = (subscription) => {
    const barbershop = barbershops.find(b => b.id === subscription.barbershop_id);
    const plan = plans.find(p => p.slug === subscription.plan_slug);
    const price = subscription.billing_cycle === "yearly" ? (plan?.yearly_price || 0) : (plan?.monthly_price || 0);
    
    const receiptContent = `
RECIBO DE PAGAMENTO - BARBERPRO
=====================================

Barbearia: ${barbershop?.name || "N/A"}
Plano: ${subscription.plan_slug?.toUpperCase() || "N/A"}
Ciclo: ${subscription.billing_cycle === "yearly" ? "Anual" : "Mensal"}
Status: ${subscription.status?.toUpperCase() || "N/A"}

Período: ${subscription.current_period_start ? format(new Date(subscription.current_period_start), "dd/MM/yyyy", { locale: ptBR }) : "N/A"} até ${subscription.current_period_end ? format(new Date(subscription.current_period_end), "dd/MM/yyyy", { locale: ptBR }) : "N/A"}

Valor: R$ ${price.toFixed(2)}

Data de Emissão: ${format(new Date(), "dd/MM/yyyy HH:mm", { locale: ptBR })}

Obrigado pela preferência!
=====================================
    `;

    const blob = new Blob([receiptContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `recibo_${barbershop?.name || "subscription"}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success("Recibo baixado!");
  };

  const filteredBarbershops = barbershops.filter(b =>
    b.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.city?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredUsers = users.filter(u =>
    u.email?.toLowerCase().includes(searchUserQuery.toLowerCase()) ||
    u.full_name?.toLowerCase().includes(searchUserQuery.toLowerCase())
  );

  const filteredAppointments = appointments.filter(a =>
    a.client_name?.toLowerCase().includes(searchBookingQuery.toLowerCase()) ||
    a.service_name?.toLowerCase().includes(searchBookingQuery.toLowerCase())
  );

  const filteredSubscriptions = subscriptions.filter(s => {
    const barbershop = barbershops.find(b => b.id === s.barbershop_id);
    return barbershop?.name?.toLowerCase().includes(searchSubscriptionQuery.toLowerCase()) ||
           s.plan_slug?.toLowerCase().includes(searchSubscriptionQuery.toLowerCase());
  });

  const filteredPlans = plans.filter(p =>
    p.name?.toLowerCase().includes(searchPlanQuery.toLowerCase()) ||
    p.slug?.toLowerCase().includes(searchPlanQuery.toLowerCase())
  );

  const getBarbershopName = (id) => {
    const shop = allBarbershops.find(b => b.id === id);
    return shop?.name || "N/A";
  };

  // Calcular estatísticas detalhadas
  const activeBarbershops = barbershops.filter(b => b.is_active);
  const barbershopOwners = barbershops.map(b => b.owner_id).filter((v, i, a) => a.indexOf(v) === i).length;
  const activeSubscriptions = subscriptions.filter(s => s.status === "active").length;
  
  // Calcular clientes únicos (somando de todos appointments)
  const uniqueClients = [...new Set(appointments.map(a => a.client_id))].length;
  
  // Calcular receita total de agendamentos completados
  const completedAppointments = appointments.filter(a => a.status === "completed");
  const totalRevenue = completedAppointments.reduce((sum, a) => sum + (a.service_price || 0), 0);
  
  // Receita mensal de assinaturas
  const monthlySubscriptionRevenue = subscriptions
    .filter(s => s.status === "active")
    .reduce((sum, s) => {
      const plans = { basic: 49.90, pro: 99.90 };
      return sum + (plans[s.plan_slug] || 0);
    }, 0);

  const stats = [
    {
      icon: Building2,
      label: "Barbearias Ativas",
      value: activeBarbershops.length,
      subValue: `${barbershops.length} total`,
      color: "text-blue-600",
      bg: "bg-blue-100"
    },
    {
      icon: Users,
      label: "Donos de Barbearias",
      value: barbershopOwners,
      subValue: `${activeSubscriptions} com plano ativo`,
      color: "text-purple-600",
      bg: "bg-purple-100"
    },
    {
      icon: Users,
      label: "Clientes Únicos",
      value: uniqueClients,
      subValue: `${users.length} usuários totais`,
      color: "text-green-600",
      bg: "bg-green-100"
    },
    {
      icon: Calendar,
      label: "Total Agendamentos",
      value: appointments.length,
      subValue: `${completedAppointments.length} finalizados`,
      color: "text-orange-600",
      bg: "bg-orange-100"
    }
  ];

  const revenueStats = [
    {
      icon: DollarSign,
      label: "Receita de Serviços",
      value: `R$ ${totalRevenue.toFixed(2)}`,
      subValue: `${completedAppointments.length} agendamentos`,
      color: "text-emerald-600",
      bg: "bg-emerald-100"
    },
    {
      icon: TrendingUp,
      label: "Receita Mensal (Assinaturas)",
      value: `R$ ${monthlySubscriptionRevenue.toFixed(2)}`,
      subValue: `${activeSubscriptions} planos ativos`,
      color: "text-[#C9A227]",
      bg: "bg-[#C9A227]/10"
    },
    {
      icon: DollarSign,
      label: "Receita Total Estimada",
      value: `R$ ${(totalRevenue + monthlySubscriptionRevenue).toFixed(2)}`,
      subValue: "Serviços + Assinaturas",
      color: "text-blue-600",
      bg: "bg-blue-100"
    },
    {
      icon: TrendingUp,
      label: "Ticket Médio",
      value: `R$ ${completedAppointments.length > 0 ? (totalRevenue / completedAppointments.length).toFixed(2) : "0.00"}`,
      subValue: "Por agendamento",
      color: "text-purple-600",
      bg: "bg-purple-100"
    }
  ];

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] lg:pl-64">
      {/* Sidebar */}
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
        currentTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-6 h-6" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-[#0A0A0B]">
                  {activeTab === "barbershops" && "Barbearias"}
                  {activeTab === "users" && "Usuários"}
                  {activeTab === "bookings" && "Agendamentos"}
                  {activeTab === "subscriptions" && "Assinaturas"}
                  {activeTab === "plans" && "Planos de Assinatura"}
                  {activeTab === "data" && "Gerenciar Dados"}
                </h1>
                <p className="text-sm text-gray-500">Painel de controle super admin</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Gerais */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-3">📊 Visão Geral do Sistema</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, idx) => (
              <Card key={idx} className="p-5 border-0 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center flex-shrink-0`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-2xl font-bold">{stat.value}</p>
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-700">{stat.label}</p>
                {stat.subValue && (
                  <p className="text-xs text-gray-500 mt-1">{stat.subValue}</p>
                )}
              </Card>
            ))}
          </div>
        </div>

        {/* Stats Financeiros */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-700 mb-3">💰 Análise Financeira</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {revenueStats.map((stat, idx) => (
              <Card key={idx} className="p-5 border-0 shadow-sm hover:shadow-md transition-shadow bg-gradient-to-br from-white to-gray-50">
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center flex-shrink-0`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xl font-bold">{stat.value}</p>
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-700">{stat.label}</p>
                {stat.subValue && (
                  <p className="text-xs text-gray-500 mt-1">{stat.subValue}</p>
                )}
              </Card>
            ))}
          </div>
        </div>

        {/* Content based on activeTab */}
        {activeTab === "barbershops" && (
            <Card className="border-0 shadow-sm">
          <div className="p-6 border-b">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Todas as Barbearias</h2>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Buscar barbearia..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cidade</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data Criação</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" />
                    </TableCell>
                  </TableRow>
                ) : filteredBarbershops.length > 0 ? (
                  filteredBarbershops.map((barbershop) => (
                    <TableRow key={barbershop.id}>
                      <TableCell className="font-medium">{barbershop.name}</TableCell>
                      <TableCell>{barbershop.city || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={
                          barbershop.subscription_plan === "pro" ? "default" :
                          barbershop.subscription_plan === "basic" ? "secondary" :
                          "outline"
                        }>
                          {barbershop.subscription_plan || "free"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {barbershop.is_active ? (
                          <Badge className="bg-green-100 text-green-800">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Ativa
                          </Badge>
                        ) : (
                          <Badge className="bg-red-100 text-red-800">
                            <Ban className="w-3 h-3 mr-1" />
                            Inativa
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {format(new Date(barbershop.created_date), "dd/MM/yyyy", { locale: ptBR })}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link to={createPageUrl(`BarbershopDetails?id=${barbershop.id}`)}>
                            <Button variant="ghost" size="icon" className="text-blue-600">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={barbershop.is_active ? "text-orange-600" : "text-green-600"}
                            onClick={() => toggleStatusMutation.mutate({
                              id: barbershop.id,
                              is_active: !barbershop.is_active
                            })}
                          >
                            {barbershop.is_active ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-600"
                            onClick={() => setDeleteDialog({ open: true, barbershop })}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      Nenhuma barbearia encontrada
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
        )}

        {/* Users Tab */}
        {activeTab === "users" && (
            <Card className="border-0 shadow-sm">
              <div className="p-6 border-b">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">Todos os Usuários</h2>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Buscar usuário..."
                      value={searchUserQuery}
                      onChange={(e) => setSearchUserQuery(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Super Admin</TableHead>
                      <TableHead>Data Criação</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map((userItem) => (
                        <TableRow key={userItem.id}>
                          <TableCell className="font-medium">{userItem.full_name || "-"}</TableCell>
                          <TableCell>{userItem.email}</TableCell>
                          <TableCell>
                            <Badge variant={userItem.can_create_barbershop ? "default" : "outline"}>
                              {userItem.can_create_barbershop ? "Dono" : "Cliente"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {userItem.is_super_admin ? (
                              <Badge className="bg-red-100 text-red-800">
                                <Shield className="w-3 h-3 mr-1" />
                                Sim
                              </Badge>
                            ) : (
                              <span className="text-gray-400">Não</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {format(new Date(userItem.created_date), "dd/MM/yyyy", { locale: ptBR })}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-blue-600"
                                onClick={() => handleEditUser(userItem)}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-600"
                                onClick={() => setDeleteUserDialog({ open: true, user: userItem })}
                                disabled={userItem.id === user.id}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                          Nenhum usuário encontrado
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
        )}

        {/* Bookings Tab */}
        {activeTab === "bookings" && (
            <Card className="border-0 shadow-sm">
              <div className="p-6 border-b">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">Todos os Agendamentos</h2>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Buscar agendamento..."
                      value={searchBookingQuery}
                      onChange={(e) => setSearchBookingQuery(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Barbearia</TableHead>
                      <TableHead>Serviço</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Horário</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAppointments.length > 0 ? (
                      filteredAppointments.slice(0, 50).map((appointment) => (
                        <TableRow key={appointment.id}>
                          <TableCell className="font-medium">{appointment.client_name}</TableCell>
                          <TableCell>{getBarbershopName(appointment.barbershop_id)}</TableCell>
                          <TableCell>{appointment.service_name}</TableCell>
                          <TableCell>{format(new Date(appointment.date), "dd/MM/yyyy", { locale: ptBR })}</TableCell>
                          <TableCell>{appointment.time}</TableCell>
                          <TableCell>R$ {appointment.service_price?.toFixed(2)}</TableCell>
                          <TableCell>
                            <Badge className={
                              appointment.status === "completed" ? "bg-green-100 text-green-800" :
                              appointment.status === "confirmed" ? "bg-blue-100 text-blue-800" :
                              appointment.status === "cancelled" ? "bg-red-100 text-red-800" :
                              "bg-yellow-100 text-yellow-800"
                            }>
                              {appointment.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                          Nenhum agendamento encontrado
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
        )}

        {/* Subscriptions Tab */}
        {activeTab === "subscriptions" && (
            <Card className="border-0 shadow-sm">
              <div className="p-6 border-b">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">Todas as Assinaturas</h2>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Buscar assinatura..."
                      value={searchSubscriptionQuery}
                      onChange={(e) => setSearchSubscriptionQuery(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Barbearia</TableHead>
                      <TableHead>Plano</TableHead>
                      <TableHead>Ciclo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Início</TableHead>
                      <TableHead>Fim</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSubscriptions.length > 0 ? (
                      filteredSubscriptions.map((subscription) => {
                        const barbershop = barbershops.find(b => b.id === subscription.barbershop_id);
                        const plan = plans.find(p => p.slug === subscription.plan_slug);
                        const price = subscription.billing_cycle === "yearly" ? (plan?.yearly_price || 0) : (plan?.monthly_price || 0);
                        const isExpired = subscription.current_period_end && new Date(subscription.current_period_end) < new Date();
                        
                        return (
                          <TableRow key={subscription.id}>
                            <TableCell className="font-medium">{barbershop?.name || "N/A"}</TableCell>
                            <TableCell>
                              <Badge variant={
                                subscription.plan_slug === "pro" ? "default" :
                                subscription.plan_slug === "basic" ? "secondary" :
                                "outline"
                              }>
                                {subscription.plan_slug?.toUpperCase() || "N/A"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {subscription.billing_cycle === "yearly" ? "Anual" : "Mensal"}
                            </TableCell>
                            <TableCell>
                              <Badge className={
                                subscription.status === "active" ? "bg-green-100 text-green-800" :
                                subscription.status === "trialing" ? "bg-blue-100 text-blue-800" :
                                subscription.status === "cancelled" ? "bg-red-100 text-red-800" :
                                "bg-yellow-100 text-yellow-800"
                              }>
                                {isExpired && subscription.status === "active" ? "EXPIRADO" : subscription.status?.toUpperCase()}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {subscription.current_period_start ? 
                                format(new Date(subscription.current_period_start), "dd/MM/yyyy", { locale: ptBR }) : 
                                "-"}
                            </TableCell>
                            <TableCell>
                              {subscription.current_period_end ? 
                                format(new Date(subscription.current_period_end), "dd/MM/yyyy", { locale: ptBR }) : 
                                "-"}
                            </TableCell>
                            <TableCell className="font-semibold">R$ {price.toFixed(2)}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-blue-600"
                                  onClick={() => handleEditSubscription(subscription)}
                                  title="Editar plano"
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-green-600"
                                  onClick={() => handleRenewSubscription(subscription)}
                                  title="Renovar assinatura"
                                >
                                  <RefreshCw className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-purple-600"
                                  onClick={() => handleDownloadReceipt(subscription)}
                                  title="Baixar recibo"
                                >
                                  <Download className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                          Nenhuma assinatura encontrada
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
        )}

        {/* Plans Tab */}
        {activeTab === "plans" && (
            <Card className="border-0 shadow-sm">
              <div className="p-6 border-b">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">Planos de Assinatura</h2>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        placeholder="Buscar plano..."
                        value={searchPlanQuery}
                        onChange={(e) => setSearchPlanQuery(e.target.value)}
                        className="pl-10 w-64"
                      />
                    </div>
                    <Button
                      onClick={() => {
                        setPlanForm({
                          name: "",
                          slug: "",
                          monthly_price: "",
                          yearly_price: "",
                          description: "",
                          features: [],
                          is_active: true,
                          max_barbers: "",
                          is_popular: false
                        });
                        setPlanDialog({ open: true, plan: null });
                      }}
                      className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Novo Plano
                    </Button>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
                {filteredPlans.length > 0 ? (
                  filteredPlans.map((plan) => (
                    <Card key={plan.id} className={`p-6 border-2 ${plan.is_popular ? 'border-[#C9A227] bg-gradient-to-br from-[#C9A227]/5 to-transparent' : ''}`}>
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                            <Package className="w-5 h-5 text-blue-600" />
                          </div>
                          {plan.is_popular && (
                            <Badge className="bg-[#C9A227] text-[#0A0A0B]">Popular</Badge>
                          )}
                        </div>
                        <Badge className={plan.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}>
                          {plan.is_active ? "Ativo" : "Inativo"}
                        </Badge>
                      </div>

                      <h3 className="text-xl font-bold mb-1">{plan.name}</h3>
                      <p className="text-sm text-gray-600 mb-4">{plan.description}</p>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-bold text-[#C9A227]">R$ {plan.monthly_price?.toFixed(2)}</span>
                          <span className="text-sm text-gray-500">/mês</span>
                        </div>
                        {plan.yearly_price > 0 && (
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-semibold">R$ {plan.yearly_price?.toFixed(2)}</span>
                            <span className="text-xs text-gray-500">/ano</span>
                          </div>
                        )}
                      </div>

                      {plan.max_barbers && (
                        <div className="text-sm text-gray-600 mb-3">
                          Até {plan.max_barbers} barbeiros
                        </div>
                      )}

                      {plan.features && plan.features.length > 0 && (
                        <div className="space-y-2 mb-4">
                          {plan.features.slice(0, 3).map((feature, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-sm">
                              <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-600">{feature}</span>
                            </div>
                          ))}
                          {plan.features.length > 3 && (
                            <p className="text-xs text-gray-500">+{plan.features.length - 3} funcionalidades</p>
                          )}
                        </div>
                      )}

                      <div className="flex gap-2 pt-4 border-t">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => handleEditPlan(plan)}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Editar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600"
                          onClick={() => {
                            if (confirm(`Excluir plano "${plan.name}"?`)) {
                              deletePlanMutation.mutate(plan.id);
                            }
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </Card>
                  ))
                ) : (
                  <div className="col-span-full text-center py-12">
                    <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p className="text-gray-500 mb-4">Nenhum plano cadastrado</p>
                    <Button
                      onClick={() => {
                        setPlanForm({
                          name: "",
                          slug: "",
                          monthly_price: "",
                          yearly_price: "",
                          description: "",
                          features: [],
                          is_active: true,
                          max_barbers: "",
                          is_popular: false
                        });
                        setPlanDialog({ open: true, plan: null });
                      }}
                      className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Criar Primeiro Plano
                    </Button>
                  </div>
                )}
              </div>
            </Card>
        )}

        {/* Data Management Tab */}
        {activeTab === "data" && (
            <Card className="border-0 shadow-sm p-6">
              <h2 className="text-xl font-bold mb-4">Gerenciamento de Dados</h2>
              <p className="text-gray-600 mb-6">
                Acesse o dashboard do Base44 para gerenciar todas as entidades do sistema
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { name: "Appointments", label: "Agendamentos", icon: TrendingUp },
                  { name: "Service", label: "Serviços", icon: Building2 },
                  { name: "Barber", label: "Barbeiros", icon: Users },
                  { name: "Review", label: "Avaliações", icon: CheckCircle },
                  { name: "Voucher", label: "Vouchers", icon: DollarSign },
                  { name: "LoyaltyProgram", label: "Fidelidade", icon: Shield },
                ].map((entity) => (
                  <Card key={entity.name} className="p-4 hover:shadow-md transition-shadow cursor-pointer border-2">
                    <div className="flex items-center gap-3">
                      <entity.icon className="w-8 h-8 text-[#C9A227]" />
                      <div>
                        <p className="font-semibold">{entity.label}</p>
                        <p className="text-xs text-gray-500">Gerenciar via Base44</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </Card>
        )}
      </div>

      {/* Delete Barbershop Dialog */}
      <AlertDialog open={deleteDialog.open} onOpenChange={(open) => !open && setDeleteDialog({ open: false, barbershop: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Barbearia</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir <strong>{deleteDialog.barbershop?.name}</strong>?
              Esta ação não pode ser desfeita e todos os dados relacionados serão perdidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deleteDialog.barbershop.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete User Dialog */}
      <AlertDialog open={deleteUserDialog.open} onOpenChange={(open) => !open && setDeleteUserDialog({ open: false, user: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Usuário</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o usuário <strong>{deleteUserDialog.user?.email}</strong>?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteUserMutation.mutate(deleteUserDialog.user.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteUserMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit User Dialog */}
      <Dialog open={userDialog.open} onOpenChange={(open) => !open && setUserDialog({ open: false, user: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Usuário</DialogTitle>
            <DialogDescription>
              Atualize as informações e permissões do usuário
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Email</Label>
              <Input value={userForm.email} disabled className="bg-gray-50" />
            </div>
            <div>
              <Label>Nome Completo</Label>
              <Input
                value={userForm.full_name}
                onChange={(e) => setUserForm(prev => ({ ...prev, full_name: e.target.value }))}
                placeholder="Nome do usuário"
              />
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={userForm.is_super_admin}
                  onChange={(e) => setUserForm(prev => ({ ...prev, is_super_admin: e.target.checked }))}
                  className="w-4 h-4"
                />
                <span className="text-sm">Super Admin</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={userForm.can_create_barbershop}
                  onChange={(e) => setUserForm(prev => ({ ...prev, can_create_barbershop: e.target.checked }))}
                  className="w-4 h-4"
                />
                <span className="text-sm">Pode Criar Barbearia</span>
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUserDialog({ open: false, user: null })}>
              Cancelar
            </Button>
            <Button onClick={handleSaveUser} disabled={updateUserMutation.isPending}>
              {updateUserMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Subscription Dialog */}
      <Dialog open={subscriptionDialog.open} onOpenChange={(open) => !open && setSubscriptionDialog({ open: false, subscription: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Assinatura</DialogTitle>
            <DialogDescription>
              Altere o plano, status ou ciclo de cobrança
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Plano</Label>
              <select
                value={subscriptionForm.plan_slug}
                onChange={(e) => setSubscriptionForm(prev => ({ ...prev, plan_slug: e.target.value }))}
                className="w-full border rounded-md px-3 py-2"
              >
                {plans.map(plan => (
                  <option key={plan.slug} value={plan.slug}>
                    {plan.name} - R$ {plan.monthly_price?.toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Status</Label>
              <select
                value={subscriptionForm.status}
                onChange={(e) => setSubscriptionForm(prev => ({ ...prev, status: e.target.value }))}
                className="w-full border rounded-md px-3 py-2"
              >
                <option value="active">Ativo</option>
                <option value="trialing">Trial</option>
                <option value="cancelled">Cancelado</option>
                <option value="past_due">Vencido</option>
                <option value="pending">Pendente</option>
              </select>
            </div>
            <div>
              <Label>Ciclo de Cobrança</Label>
              <select
                value={subscriptionForm.billing_cycle}
                onChange={(e) => setSubscriptionForm(prev => ({ ...prev, billing_cycle: e.target.value }))}
                className="w-full border rounded-md px-3 py-2"
              >
                <option value="monthly">Mensal</option>
                <option value="yearly">Anual</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubscriptionDialog({ open: false, subscription: null })}>
              Cancelar
            </Button>
            <Button onClick={handleSaveSubscription} disabled={updateSubscriptionMutation.isPending}>
              {updateSubscriptionMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Plan Dialog */}
      <Dialog open={planDialog.open} onOpenChange={(open) => !open && setPlanDialog({ open: false, plan: null })}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{planDialog.plan ? "Editar Plano" : "Novo Plano"}</DialogTitle>
            <DialogDescription>
              Configure nome, preços, funcionalidades e restrições do plano
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Nome do Plano *</Label>
                <Input
                  value={planForm.name}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Básico, Profissional"
                />
              </div>
              <div>
                <Label>Slug (identificador) *</Label>
                <Input
                  value={planForm.slug}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/\s+/g, '_') }))}
                  placeholder="Ex: basico, profissional"
                />
              </div>
            </div>

            <div>
              <Label>Descrição</Label>
              <Input
                value={planForm.description}
                onChange={(e) => setPlanForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Breve descrição do plano"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Preço Mensal (R$) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={planForm.monthly_price}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, monthly_price: e.target.value }))}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label>Preço Anual (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={planForm.yearly_price}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, yearly_price: e.target.value }))}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div>
              <Label>Máximo de Barbeiros</Label>
              <Input
                type="number"
                value={planForm.max_barbers}
                onChange={(e) => setPlanForm(prev => ({ ...prev, max_barbers: e.target.value }))}
                placeholder="Deixe vazio para ilimitado"
              />
            </div>

            <div>
              <Label>Funcionalidades Incluídas</Label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  placeholder="Digite uma funcionalidade..."
                  onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), handleAddFeature())}
                />
                <Button type="button" onClick={handleAddFeature} size="sm">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {planForm.features.map((feature, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-gray-50 rounded px-3 py-2 text-sm">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span>{feature}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveFeature(idx)}
                      className="text-red-600 h-6 w-6 p-0"
                    >
                      ×
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={planForm.is_active}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="w-4 h-4"
                />
                <span className="text-sm">Plano Ativo</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={planForm.is_popular}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, is_popular: e.target.checked }))}
                  className="w-4 h-4"
                />
                <span className="text-sm">Marcar como Popular</span>
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlanDialog({ open: false, plan: null })}>
              Cancelar
            </Button>
            <Button 
              onClick={handleSavePlan} 
              disabled={!planForm.name || !planForm.slug || !planForm.monthly_price || createPlanMutation.isPending || updatePlanMutation.isPending}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              {(createPlanMutation.isPending || updatePlanMutation.isPending) && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              {planDialog.plan ? "Atualizar" : "Criar"} Plano
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}