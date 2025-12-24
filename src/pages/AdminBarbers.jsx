import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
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
  X,
  Clock,
  TrendingUp,
  Calendar,
  DollarSign
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const daysOfWeek = [
  { key: "monday", label: "Segunda" },
  { key: "tuesday", label: "Terça" },
  { key: "wednesday", label: "Quarta" },
  { key: "thursday", label: "Quinta" },
  { key: "friday", label: "Sexta" },
  { key: "saturday", label: "Sábado" },
  { key: "sunday", label: "Domingo" }
];

const emptyBarber = {
  name: "",
  photo_url: "",
  bio: "",
  phone: "",
  email: "",
  specialties: [],
  services_ids: [],
  working_hours: {},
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
  const [activeTab, setActiveTab] = useState("info");
  const [uploadingImage, setUploadingImage] = useState(false);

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

  // Query para buscar barbeiros
  const { data: barbers = [], isLoading } = useQuery({
    queryKey: ["adminBarbers", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('barbers')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  // Query para buscar serviços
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

  // Query para buscar agendamentos (para estatísticas)
  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          id,
          barber_id,
          status,
          price,
          service:services(price)
        `)
        .eq('barbershop_id', barbershop.id)
        .eq('status', 'completed');

      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  // Mutation para criar barbeiro
  const createMutation = useMutation({
    mutationFn: async (data) => {
      // 1. Cria o barbeiro
      // cast response to any to avoid incorrect 'void' typing from Supabase client
      const insertRes = /** @type {any} */ (await supabase
        .from('barbers')
        .insert({
          barbershop_id: barbershop.id,
          name: data.name,
          bio: data.bio,
          phone: data.phone,
          email: data.email,
          specialties: data.specialties,
          working_hours: data.working_hours,
          is_active: data.is_active
        })
        .select()
        .single());

      const barber = insertRes?.data;
      const barberError = insertRes?.error;

      if (barberError) throw barberError;

      // 2. Cria os relacionamentos barber_services
      if (data.services_ids && data.services_ids.length > 0) {
        const barberServices = data.services_ids.map(serviceId => ({
          barber_id: barber.id,
          service_id: serviceId,
          is_active: true
        }));

        const { error: servicesError } = await supabase
          .from('barber_services')
          .insert(barberServices);

        if (servicesError) throw servicesError;
      }

      return barber;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminBarbers"] });
      toast.success("Barbeiro adicionado!");
      closeDialog();
    },
    onError: (error) => {
      console.error('Erro ao criar barbeiro:', error);
      toast.error("Erro ao adicionar barbeiro");
    },
  });

  // Mutation para atualizar barbeiro
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      // 1. Atualiza o barbeiro
      const { error: barberError } = await supabase
        .from('barbers')
        .update({
          name: data.name,
          bio: data.bio,
          phone: data.phone,
          email: data.email,
          specialties: data.specialties,
          working_hours: data.working_hours,
          is_active: data.is_active
        })
        .eq('id', id);

      if (barberError) throw barberError;

      // 2. Atualiza os serviços (deleta todos e recria)
      const { error: deleteError } = await supabase
        .from('barber_services')
        .delete()
        .eq('barber_id', id);

      if (deleteError) throw deleteError;

      if (data.services_ids && data.services_ids.length > 0) {
        const barberServices = data.services_ids.map(serviceId => ({
          barber_id: id,
          service_id: serviceId,
          is_active: true
        }));

        const { error: servicesError } = await supabase
          .from('barber_services')
          .insert(barberServices);

        if (servicesError) throw servicesError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminBarbers"] });
      toast.success("Barbeiro atualizado!");
      closeDialog();
    },
    onError: (error) => {
      console.error('Erro ao atualizar barbeiro:', error);
      toast.error("Erro ao atualizar barbeiro");
    },
  });

  // Mutation para deletar barbeiro
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('barbers')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminBarbers"] });
      toast.success("Barbeiro removido!");
      setDeletingBarber(null);
    },
    onError: (error) => {
      console.error('Erro ao deletar barbeiro:', error);
      toast.error("Erro ao remover barbeiro");
    },
  });

  const openDialog = async (barber = null) => {
    if (barber) {
      setEditingBarber(barber);
      
      // Busca os serviços vinculados ao barbeiro
      const { data: barberServices } = await supabase
        .from('barber_services')
        .select('service_id')
        .eq('barber_id', barber.id);

      const serviceIds = barberServices?.map(bs => bs.service_id) || [];

      setFormData({
        name: barber.name || "",
        photo_url: barber.photo_url || "",
        bio: barber.bio || "",
        phone: barber.phone || "",
        email: barber.email || "",
        specialties: barber.specialties || [],
        services_ids: serviceIds,
        working_hours: barber.working_hours || {},
        is_active: barber.is_active !== false
      });
    } else {
      setEditingBarber(null);
      setFormData(emptyBarber);
    }
    setIsDialogOpen(true);
    setActiveTab("info");
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingBarber(null);
    setFormData(emptyBarber);
    setActiveTab("info");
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

    // Valida tipo de arquivo
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione uma imagem válida');
      return;
    }

    // Valida tamanho (máx 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB');
      return;
    }

    setUploadingImage(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `barbers/${fileName}`;

      // Upload para o Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Pega a URL pública
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      setFormData(prev => ({ ...prev, photo_url: publicUrl }));
      toast.success("Imagem carregada!");
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      toast.error("Erro ao carregar imagem");
    } finally {
      setUploadingImage(false);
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

  const toggleService = (serviceId) => {
    setFormData(prev => ({
      ...prev,
      services_ids: prev.services_ids.includes(serviceId)
        ? prev.services_ids.filter(id => id !== serviceId)
        : [...prev.services_ids, serviceId]
    }));
  };

  const setWorkingHours = (day, field, value) => {
    setFormData(prev => ({
      ...prev,
      working_hours: {
        ...prev.working_hours,
        [day]: {
          ...prev.working_hours[day],
          [field]: value
        }
      }
    }));
  };

  const getBarberStats = (barberId) => {
    const barberAppointments = appointments.filter(apt => apt.barber_id === barberId);
    const revenue = barberAppointments.reduce((sum, apt) => {
      const price = apt.price || apt.service?.price || 0;
      return sum + Number(price);
    }, 0);
    
    return {
      appointments: barberAppointments.length,
      revenue
    };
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
          <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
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
            {barbers.map((barber) => {
              const stats = getBarberStats(barber.id);
              return (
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

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-lg">{barber.name}</h3>
                      <Badge variant={barber.is_active ? "default" : "secondary"}>
                        {barber.is_active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Star className="w-4 h-4 text-[#C9A227] fill-[#C9A227]" />
                      <span>{barber.rating?.toFixed(1) || "Novo"}</span>
                      <span>({barber.total_reviews || 0})</span>
                    </div>

                    {/* Performance Stats */}
                    <div className="grid grid-cols-2 gap-2 pt-3 border-t">
                      <div className="text-center p-2 bg-blue-50 rounded-lg">
                        <Calendar className="w-4 h-4 text-blue-600 mx-auto mb-1" />
                        <p className="text-xs text-gray-500">Atendimentos</p>
                        <p className="font-semibold text-sm">{stats.appointments}</p>
                      </div>
                      <div className="text-center p-2 bg-green-50 rounded-lg">
                        <DollarSign className="w-4 h-4 text-green-600 mx-auto mb-1" />
                        <p className="text-xs text-gray-500">Faturamento</p>
                        <p className="font-semibold text-sm">R$ {stats.revenue.toFixed(0)}</p>
                      </div>
                    </div>

                    {barber.specialties && barber.specialties.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {barber.specialties.slice(0, 3).map((specialty, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {specialty}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingBarber ? "Editar Barbeiro" : "Novo Barbeiro"}
            </DialogTitle>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="info">Informações</TabsTrigger>
              <TabsTrigger value="services">Serviços</TabsTrigger>
              <TabsTrigger value="schedule">Horários</TabsTrigger>
            </TabsList>

            <form onSubmit={handleSubmit}>
              <TabsContent value="info" className="space-y-4 mt-4">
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
                      {uploadingImage ? (
                        <Loader2 className="w-4 h-4 text-[#0A0A0B] animate-spin" />
                      ) : (
                        <Camera className="w-4 h-4 text-[#0A0A0B]" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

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
              </TabsContent>

              <TabsContent value="services" className="mt-4">
                <div className="space-y-3">
                  <p className="text-sm text-gray-500 mb-4">
                    Selecione os serviços que este barbeiro pode realizar
                  </p>
                  {services.map((service) => (
                    <div key={service.id} className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50">
                      <Checkbox
                        id={`service-${service.id}`}
                        checked={formData.services_ids.includes(service.id)}
                        onCheckedChange={() => toggleService(service.id)}
                      />
                      <Label
                        htmlFor={`service-${service.id}`}
                        className="flex-1 flex items-center justify-between cursor-pointer"
                      >
                        <span>{service.name}</span>
                        <span className="text-sm text-gray-500">R$ {service.price?.toFixed(2)}</span>
                      </Label>
                    </div>
                  ))}
                  {services.length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-8">
                      Nenhum serviço cadastrado. Adicione serviços primeiro.
                    </p>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="schedule" className="mt-4">
                <div className="space-y-4">
                  <p className="text-sm text-gray-500 mb-4">
                    Defina os horários de trabalho para cada dia da semana
                  </p>
                  {daysOfWeek.map((day) => (
                    <div key={day.key} className="p-4 border rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="font-semibold">{day.label}</Label>
                        <Switch
                          checked={formData.working_hours[day.key]?.enabled !== false}
                          onCheckedChange={(checked) => setWorkingHours(day.key, "enabled", checked)}
                        />
                      </div>
                      {formData.working_hours[day.key]?.enabled !== false && (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs text-gray-500">Início</Label>
                            <Input
                              type="time"
                              value={formData.working_hours[day.key]?.start || "09:00"}
                              onChange={(e) => setWorkingHours(day.key, "start", e.target.value)}
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-gray-500">Fim</Label>
                            <Input
                              type="time"
                              value={formData.working_hours[day.key]?.end || "18:00"}
                              onChange={(e) => setWorkingHours(day.key, "end", e.target.value)}
                              className="mt-1"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </TabsContent>

              <div className="flex gap-3 pt-6 mt-6 border-t">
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
          </Tabs>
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