import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Plus,
  Pencil,
  Trash2,
  Ticket,
  Copy,
  Loader2,
  Calendar,
  TrendingUp,
  Users,
  Percent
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
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

const voucherTypes = [
  { value: "percentage", label: "Desconto Percentual", icon: "%" },
  { value: "fixed", label: "Desconto Fixo", icon: "R$" },
  { value: "gift", label: "Serviço Grátis", icon: "🎁" }
];

const emptyVoucher = {
  code: "",
  name: "",
  description: "",
  type: "percentage",
  discount_value: 10,
  applicable_services: [],
  valid_from: "",
  valid_until: "",
  max_uses: 0,
  is_active: true
};

export default function AdminVouchers() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState(null);
  const [deletingVoucher, setDeletingVoucher] = useState(null);
  const [formData, setFormData] = useState(emptyVoucher);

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

  const { data: vouchers = [], isLoading } = useQuery({
    queryKey: ["vouchers", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('vouchers').select('*').eq('barbershop_id', barbershop.id).order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  const { data: services = [] } = useQuery({
    queryKey: ["services", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('services').select('*').eq('barbershop_id', barbershop.id).order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  const { data: usages = [] } = useQuery({
    queryKey: ["voucherUsages", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('voucher_usages').select('*').eq('barbershop_id', barbershop.id).order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id,
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const { error } = await supabase.from('vouchers').insert({ 
        ...data, 
        barbershop_id: barbershop.id,
        current_uses: 0
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      toast.success("Voucher criado!");
      closeDialog();
    },
    onError: () => toast.error("Erro ao criar voucher"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { error } = await supabase.from('vouchers').update(data).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      toast.success("Voucher atualizado!");
      closeDialog();
    },
    onError: () => toast.error("Erro ao atualizar voucher"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from('vouchers').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vouchers"] });
      toast.success("Voucher removido!");
      setDeletingVoucher(null);
    },
    onError: () => toast.error("Erro ao remover voucher"),
  });

  const generateCode = () => {
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    setFormData(prev => ({ ...prev, code }));
  };

  const openDialog = (voucher = null) => {
    if (voucher) {
      setEditingVoucher(voucher);
      setFormData({
        code: voucher.code || "",
        name: voucher.name || "",
        description: voucher.description || "",
        type: voucher.type || "percentage",
        discount_value: voucher.discount_value || 10,
        gift_service_id: voucher.gift_service_id || "",
        applicable_services: voucher.applicable_services || [],
        valid_from: voucher.valid_from || "",
        valid_until: voucher.valid_until || "",
        max_uses: voucher.max_uses || 0,
        is_active: voucher.is_active !== false
      });
    } else {
      setEditingVoucher(null);
      setFormData(emptyVoucher);
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingVoucher(null);
    setFormData(emptyVoucher);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.code || !formData.name) {
      toast.error("Código e nome são obrigatórios");
      return;
    }

    if (editingVoucher) {
      updateMutation.mutate({ id: editingVoucher.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success("Código copiado!");
  };

  const activeVouchers = vouchers.filter(v => v.is_active);
  const totalDiscount = usages.reduce((sum, u) => sum + (u.discount_applied || 0), 0);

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
          <Ticket className="w-16 h-16 text-gray-300 mx-auto mb-4" />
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
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Vouchers e Promoções</h1>
              <p className="text-gray-500 mt-1">Crie cupons de desconto para seus clientes</p>
            </div>
            <Button onClick={() => openDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
              <Plus className="w-4 h-4 mr-2" />
              Novo Voucher
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Ticket className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Vouchers Ativos</p>
                <p className="text-2xl font-bold">{activeVouchers.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total de Usos</p>
                <p className="text-2xl font-bold">{usages.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#C9A227]/20 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-[#C9A227]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Desconto Total</p>
                <p className="text-2xl font-bold">R$ {totalDiscount.toFixed(2)}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Vouchers List */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="h-48 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : vouchers.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-6">
            {vouchers.map((voucher) => (
              <Card key={voucher.id} className="p-6 border-0 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-lg">{voucher.name}</h3>
                      <Badge variant={voucher.is_active ? "default" : "secondary"}>
                        {voucher.is_active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <code className="px-3 py-1 bg-gray-100 rounded font-mono text-sm font-semibold">
                        {voucher.code}
                      </code>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyCode(voucher.code)}
                        className="h-7 w-7 p-0"
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openDialog(voucher)}
                      className="h-8 w-8"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingVoucher(voucher)}
                      className="h-8 w-8 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {voucher.description && (
                  <p className="text-sm text-gray-500 mb-3">{voucher.description}</p>
                )}

                <div className="space-y-2 mb-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Tipo:</span>
                    <Badge variant="secondary">
                      {voucherTypes.find(t => t.value === voucher.type)?.icon} {voucherTypes.find(t => t.value === voucher.type)?.label}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Desconto:</span>
                    <span className="font-semibold text-[#C9A227]">
                      {voucher.type === "percentage" ? `${voucher.discount_value}%` : 
                       voucher.type === "fixed" ? `R$ ${voucher.discount_value}` : "1 Serviço"}
                    </span>
                  </div>
                  {voucher.max_uses > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Usos:</span>
                      <span>{voucher.current_uses || 0} / {voucher.max_uses}</span>
                    </div>
                  )}
                </div>

                {voucher.valid_until && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 pt-3 border-t">
                    <Calendar className="w-3 h-3" />
                    Válido até {format(parseISO(voucher.valid_until), "dd/MM/yyyy", { locale: ptBR })}
                  </div>
                )}
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <Ticket className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600">
              Nenhum voucher cadastrado
            </h3>
            <p className="text-gray-500 mt-2 mb-4">
              Crie vouchers para atrair e fidelizar clientes
            </p>
            <Button onClick={() => openDialog()} className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]">
              <Plus className="w-4 h-4 mr-2" />
              Criar Voucher
            </Button>
          </div>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingVoucher ? "Editar Voucher" : "Novo Voucher"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="code">Código *</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    placeholder="DESCONTO10"
                    className="flex-1"
                  />
                  <Button type="button" onClick={generateCode} variant="outline">
                    Gerar
                  </Button>
                </div>
              </div>

              <div>
                <Label htmlFor="name">Nome *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="10% de Desconto"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descreva a promoção..."
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="type">Tipo de Desconto</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {voucherTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.icon} {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {formData.type !== "gift" ? (
                <div>
                  <Label htmlFor="discount_value">
                    {formData.type === "percentage" ? "Porcentagem de Desconto (%)" : "Valor Fixo (R$)"}
                  </Label>
                  <div className="relative mt-1">
                    {formData.type === "percentage" ? (
                      <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    ) : (
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">R$</span>
                    )}
                    <Input
                      id="discount_value"
                      type="number"
                      min="1"
                      value={formData.discount_value}
                      onChange={(e) => setFormData(prev => ({ ...prev, discount_value: parseFloat(e.target.value) }))}
                      className="pl-10"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <Label htmlFor="gift_service_id">Serviço Gratuito</Label>
                  <Select
                    value={formData.gift_service_id}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, gift_service_id: value }))}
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="valid_from">Válido de</Label>
                  <Input
                    id="valid_from"
                    type="date"
                    value={formData.valid_from}
                    onChange={(e) => setFormData(prev => ({ ...prev, valid_from: e.target.value }))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="valid_until">Válido até</Label>
                  <Input
                    id="valid_until"
                    type="date"
                    value={formData.valid_until}
                    onChange={(e) => setFormData(prev => ({ ...prev, valid_until: e.target.value }))}
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="max_uses">Número Máximo de Usos (0 = ilimitado)</Label>
                <Input
                  id="max_uses"
                  type="number"
                  min="0"
                  value={formData.max_uses}
                  onChange={(e) => setFormData(prev => ({ ...prev, max_uses: parseInt(e.target.value) }))}
                  className="mt-1"
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="is_active">Voucher ativo</Label>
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
                {editingVoucher ? "Salvar" : "Criar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingVoucher} onOpenChange={() => setDeletingVoucher(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Voucher</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover o voucher "{deletingVoucher?.code}"? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deletingVoucher?.id)}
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