import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  Scissors,
  Clock,
  DollarSign,
  Loader2,
  Package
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { goToLogin } from '@/lib/goToLogin';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const categories = [
  { value: "corte", label: "Corte", icon: "✂️" },
  { value: "barba", label: "Barba", icon: "🪒" },
  { value: "sobrancelha", label: "Sobrancelha", icon: "👁️" },
  { value: "combo", label: "Combo", icon: "💈" },
  { value: "tratamento", label: "Tratamento", icon: "💆" },
  { value: "outros", label: "Outros", icon: "✨" }
];

const emptyService = {
  name: "",
  description: "",
  price: "",
  duration: 30,
  category: "corte",
  is_active: true
};

const emptyPackage = {
  name: "",
  description: "",
  service_ids: [],
  package_price: "",
  discount_percentage: 10,
  is_active: true
};

export default function AdminServices() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [deletingService, setDeletingService] = useState(null);
  const [formData, setFormData] = useState(emptyService);
  const [isPackageDialog, setIsPackageDialog] = useState(false);
  const [editingPackage, setEditingPackage] = useState(null);
  const [deletingPackage, setDeletingPackage] = useState(null);
  const [packageFormData, setPackageFormData] = useState(emptyPackage);
  const [activeTab, setActiveTab] = useState("services");

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const { data: { user: currentUser }, error } = await supabase.auth.getUser();
      if (error || !currentUser) {
        goToLogin();
        return;
      }
      setUser(currentUser);
      
      const { data: barbershops, error: bError } = await supabase.from('barbershops').select('*').eq('owner_id', currentUser.id);
      if (!bError && barbershops && barbershops.length > 0) {
        setBarbershop(barbershops[0]);
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      goToLogin();
    }
  };

  const { data: services = [], isLoading } = useQuery({
    queryKey: ["adminServices", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('services').select('*').eq('barbershop_id', barbershop.id).order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  const { data: packages = [], isLoading: loadingPackages } = useQuery({
    queryKey: ["adminPackages", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('service_packages').select('*').eq('barbershop_id', barbershop.id).order('created_at');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const { error } = await supabase.from('services').insert({ 
        ...data, 
        barbershop_id: barbershop.id,
        price: parseFloat(data.price),
        duration: parseInt(data.duration)
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminServices"] });
      toast.success("Serviço adicionado!");
      closeDialog();
    },
    onError: () => toast.error("Erro ao adicionar serviço"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { error } = await supabase.from('services').update({
        ...data,
        price: parseFloat(data.price),
        duration: parseInt(data.duration)
      }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminServices"] });
      toast.success("Serviço atualizado!");
      closeDialog();
    },
    onError: () => toast.error("Erro ao atualizar serviço"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => { const { error } = await supabase.from('services').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminServices"] });
      toast.success("Serviço removido!");
      setDeletingService(null);
    },
    onError: () => toast.error("Erro ao remover serviço"),
  });

  const createPackageMutation = useMutation({
    mutationFn: (data) => {
      const selectedServices = services.filter(s => data.service_ids.includes(s.id));
      const originalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
      const totalDuration = selectedServices.reduce((sum, s) => sum + s.duration, 0);
      
      return supabase.from('service_packages').insert({
        ...data,
        barbershop_id: barbershop.id,
        original_price: originalPrice,
        package_price: parseFloat(data.package_price),
        total_duration: totalDuration
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["adminPackages"]);
      toast.success("Pacote criado!");
      closePackageDialog();
    },
    onError: () => toast.error("Erro ao criar pacote"),
  });

  const updatePackageMutation = useMutation({
    mutationFn: ({ id, data }) => {
      const selectedServices = services.filter(s => data.service_ids.includes(s.id));
      const originalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
      const totalDuration = selectedServices.reduce((sum, s) => sum + s.duration, 0);
      
      return supabase.from('service_packages').update({
        ...data,
        original_price: originalPrice,
        package_price: parseFloat(data.package_price),
        total_duration: totalDuration
      }).eq('id', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["adminPackages"]);
      toast.success("Pacote atualizado!");
      closePackageDialog();
    },
    onError: () => toast.error("Erro ao atualizar pacote"),
  });

  const deletePackageMutation = useMutation({
    mutationFn: async (id) => { const { error } = await supabase.from('service_packages').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => {
      queryClient.invalidateQueries(["adminPackages"]);
      toast.success("Pacote removido!");
      setDeletingPackage(null);
    },
    onError: () => toast.error("Erro ao remover pacote"),
  });

  const openDialog = (service = null) => {
    if (service) {
      setEditingService(service);
      setFormData({
        name: service.name || "",
        description: service.description || "",
        price: service.price?.toString() || "",
        duration: service.duration || 30,
        category: service.category || "corte",
        is_active: service.is_active !== false
      });
    } else {
      setEditingService(null);
      setFormData(emptyService);
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingService(null);
    setFormData(emptyService);
  };

  const openPackageDialog = (pkg = null) => {
    if (pkg) {
      setEditingPackage(pkg);
      setPackageFormData({
        name: pkg.name || "",
        description: pkg.description || "",
        service_ids: pkg.service_ids || [],
        package_price: pkg.package_price?.toString() || "",
        discount_percentage: pkg.discount_percentage || 10,
        is_active: pkg.is_active !== false
      });
    } else {
      setEditingPackage(null);
      setPackageFormData(emptyPackage);
    }
    setIsPackageDialog(true);
  };

  const closePackageDialog = () => {
    setIsPackageDialog(false);
    setEditingPackage(null);
    setPackageFormData(emptyPackage);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.price) {
      toast.error("Nome e preço são obrigatórios");
      return;
    }

    if (editingService) {
      updateMutation.mutate({ id: editingService.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handlePackageSubmit = (e) => {
    e.preventDefault();
    if (!packageFormData.name || !packageFormData.package_price || packageFormData.service_ids.length < 2) {
      toast.error("Nome, preço e pelo menos 2 serviços são obrigatórios");
      return;
    }

    if (editingPackage) {
      updatePackageMutation.mutate({ id: editingPackage.id, data: packageFormData });
    } else {
      createPackageMutation.mutate(packageFormData);
    }
  };

  const toggleServiceInPackage = (serviceId) => {
    setPackageFormData(prev => {
      const ids = prev.service_ids.includes(serviceId)
        ? prev.service_ids.filter(id => id !== serviceId)
        : [...prev.service_ids, serviceId];
      
      // Auto-calculate discount
      const selectedServices = services.filter(s => ids.includes(s.id));
      const originalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
      const discount = prev.discount_percentage || 10;
      const packagePrice = originalPrice * (1 - discount / 100);
      
      return {
        ...prev,
        service_ids: ids,
        package_price: packagePrice > 0 ? packagePrice.toFixed(2) : prev.package_price
      };
    });
  };

  const getCategoryIcon = (category) => {
    return categories.find(c => c.value === category)?.icon || "💈";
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
          <Scissors className="w-16 h-16 text-gray-300 mx-auto mb-4" />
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
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Serviços e Pacotes</h1>
              <p className="text-gray-500 mt-1">Gerencie serviços e pacotes promocionais</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => openDialog()} variant="outline">
                <Plus className="w-4 h-4 mr-2" />
                Novo Serviço
              </Button>
              <Button onClick={() => openPackageDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
                <Package className="w-4 h-4 mr-2" />
                Novo Pacote
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="services">
              <Scissors className="w-4 h-4 mr-2" />
              Serviços ({services.length})
            </TabsTrigger>
            <TabsTrigger value="packages">
              <Package className="w-4 h-4 mr-2" />
              Pacotes ({packages.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="services">
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-48 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : services.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => (
              <Card key={service.id} className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0A0A0B] to-[#1A1A1B] flex items-center justify-center text-xl">
                    {getCategoryIcon(service.category)}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openDialog(service)}
                      className="h-8 w-8"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingService(service)}
                      className="h-8 w-8 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg">{service.name}</h3>
                    <Badge variant={service.is_active ? "default" : "secondary"}>
                      {service.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>

                  <Badge variant="secondary" className="text-xs">
                    {categories.find(c => c.value === service.category)?.label}
                  </Badge>

                  {service.description && (
                    <p className="text-sm text-gray-500 line-clamp-2">{service.description}</p>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t mt-3">
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Clock className="w-4 h-4" />
                      <span>{service.duration} min</span>
                    </div>
                    <p className="text-lg font-bold text-[#C9A227]">
                      R$ {service.price?.toFixed(2)}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <Scissors className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600">
              Nenhum serviço cadastrado
            </h3>
            <p className="text-gray-500 mt-2 mb-4">
              Adicione serviços para que os clientes possam agendar
            </p>
            <Button onClick={() => openDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Serviço
            </Button>
          </div>
        )}
          </TabsContent>

          <TabsContent value="packages">
        {loadingPackages ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-48 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : packages.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {packages.map((pkg) => {
              const selectedServices = services.filter(s => pkg.service_ids?.includes(s.id));
              const savings = pkg.original_price - pkg.package_price;
              const savingsPercent = pkg.original_price > 0 ? ((savings / pkg.original_price) * 100).toFixed(0) : 0;
              
              return (
                <Card key={pkg.id} className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center">
                      <Package className="w-6 h-6 text-[#0A0A0B]" />
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openPackageDialog(pkg)}
                        className="h-8 w-8"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeletingPackage(pkg)}
                        className="h-8 w-8 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-lg">{pkg.name}</h3>
                      <Badge variant={pkg.is_active ? "default" : "secondary"}>
                        {pkg.is_active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>

                    {savingsPercent > 0 && (
                      <Badge className="bg-green-100 text-green-700 border-0">
                        {savingsPercent}% de desconto
                      </Badge>
                    )}

                    {pkg.description && (
                      <p className="text-sm text-gray-500 line-clamp-2">{pkg.description}</p>
                    )}

                    <div className="text-sm text-gray-600">
                      <p className="font-medium mb-1">Inclui:</p>
                      <ul className="space-y-0.5">
                        {selectedServices.map(s => (
                          <li key={s.id} className="flex items-center gap-1">
                            <span className="text-xs">•</span> {s.name}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t mt-3">
                      <div className="flex items-center gap-1 text-sm text-gray-500">
                        <Clock className="w-4 h-4" />
                        <span>{pkg.total_duration} min</span>
                      </div>
                      <div className="text-right">
                        {pkg.original_price > pkg.package_price && (
                          <p className="text-xs text-gray-400 line-through">
                            R$ {pkg.original_price?.toFixed(2)}
                          </p>
                        )}
                        <p className="text-lg font-bold text-[#C9A227]">
                          R$ {pkg.package_price?.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600">
              Nenhum pacote cadastrado
            </h3>
            <p className="text-gray-500 mt-2 mb-4">
              Crie pacotes promocionais combinando serviços
            </p>
            <Button onClick={() => openPackageDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
              <Plus className="w-4 h-4 mr-2" />
              Criar Pacote
            </Button>
          </div>
        )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit/Create Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingService ? "Editar Serviço" : "Novo Serviço"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Nome do Serviço *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Corte Masculino"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descreva o serviço..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="category">Categoria</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Selecione a categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        <span className="flex items-center gap-2">
                          <span>{cat.icon}</span>
                          <span>{cat.label}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="price">Preço (R$) *</Label>
                  <div className="relative mt-1">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                      placeholder="0,00"
                      className="pl-9"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="duration">Duração (min)</Label>
                  <div className="relative mt-1">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="duration"
                      type="number"
                      min="5"
                      step="5"
                      value={formData.duration}
                      onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
                      className="pl-9"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="is_active">Serviço ativo</Label>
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
                {editingService ? "Salvar" : "Adicionar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingService} onOpenChange={() => setDeletingService(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Serviço</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover "{deletingService?.name}"? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deletingService?.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Package Edit/Create Dialog */}
      <Dialog open={isPackageDialog} onOpenChange={setIsPackageDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPackage ? "Editar Pacote" : "Novo Pacote"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handlePackageSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="package_name">Nome do Pacote *</Label>
                <Input
                  id="package_name"
                  value={packageFormData.name}
                  onChange={(e) => setPackageFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Combo Completo"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="package_description">Descrição</Label>
                <Textarea
                  id="package_description"
                  value={packageFormData.description}
                  onChange={(e) => setPackageFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descreva o pacote..."
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Serviços Incluídos * (mínimo 2)</Label>
                <div className="mt-2 space-y-2 max-h-60 overflow-y-auto border rounded-lg p-4">
                  {services.filter(s => s.is_active).map((service) => (
                    <div key={service.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`service-${service.id}`}
                        checked={packageFormData.service_ids.includes(service.id)}
                        onCheckedChange={() => toggleServiceInPackage(service.id)}
                      />
                      <Label
                        htmlFor={`service-${service.id}`}
                        className="flex-1 flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <span>{getCategoryIcon(service.category)}</span>
                          <span>{service.name}</span>
                        </span>
                        <span className="text-sm text-gray-500">
                          R$ {service.price?.toFixed(2)} • {service.duration}min
                        </span>
                      </Label>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {packageFormData.service_ids.length} serviço(s) selecionado(s)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="discount_percentage">Desconto (%)</Label>
                  <Input
                    id="discount_percentage"
                    type="number"
                    min="0"
                    max="100"
                    value={packageFormData.discount_percentage}
                    onChange={(e) => {
                      const discount = parseInt(e.target.value) || 0;
                      setPackageFormData(prev => {
                        const selectedServices = services.filter(s => prev.service_ids.includes(s.id));
                        const originalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
                        const packagePrice = originalPrice * (1 - discount / 100);
                        
                        return {
                          ...prev,
                          discount_percentage: discount,
                          package_price: packagePrice > 0 ? packagePrice.toFixed(2) : ""
                        };
                      });
                    }}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="package_price">Preço Final (R$) *</Label>
                  <div className="relative mt-1">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="package_price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={packageFormData.package_price}
                      onChange={(e) => setPackageFormData(prev => ({ ...prev, package_price: e.target.value }))}
                      placeholder="0,00"
                      className="pl-9"
                    />
                  </div>
                </div>
              </div>

              {packageFormData.service_ids.length >= 2 && (
                <div className="p-3 bg-green-50 rounded-lg text-sm">
                  <p className="font-medium text-green-900 mb-1">Resumo do Pacote:</p>
                  <div className="text-green-700 space-y-1">
                    <p>• Valor original: R$ {services.filter(s => packageFormData.service_ids.includes(s.id))
                      .reduce((sum, s) => sum + s.price, 0).toFixed(2)}</p>
                    <p>• Valor do pacote: R$ {packageFormData.package_price || "0.00"}</p>
                    <p>• Economia: R$ {(services.filter(s => packageFormData.service_ids.includes(s.id))
                      .reduce((sum, s) => sum + s.price, 0) - parseFloat(packageFormData.package_price || 0)).toFixed(2)}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <Label htmlFor="package_active">Pacote ativo</Label>
                <Switch
                  id="package_active"
                  checked={packageFormData.is_active}
                  onCheckedChange={(checked) => setPackageFormData(prev => ({ ...prev, is_active: checked }))}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={closePackageDialog} className="flex-1">
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={createPackageMutation.isPending || updatePackageMutation.isPending}
                className="flex-1 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
              >
                {(createPackageMutation.isPending || updatePackageMutation.isPending) && (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                )}
                {editingPackage ? "Salvar" : "Criar Pacote"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Package Confirmation */}
      <AlertDialog open={!!deletingPackage} onOpenChange={() => setDeletingPackage(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Pacote</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover "{deletingPackage?.name}"? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletePackageMutation.mutate(deletingPackage?.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              {deletePackageMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}