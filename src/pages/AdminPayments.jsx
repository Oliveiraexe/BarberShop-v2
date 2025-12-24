import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  DollarSign,
  Loader2,
  Save,
  AlertCircle,
  CheckCircle,
  TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function AdminPayments() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [settings, setSettings] = useState({
    enabled: false,
    require_payment: false,
    payment_type: "optional",
    partial_percentage: 50,
    pix_enabled: false,
    pix_key: "",
    pix_key_type: "email",
    stripe_enabled: false,
    stripe_publishable_key: "",
    refund_policy: ""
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
      
      const { data: shops, error: shopsError } = await supabase
        .from('barbershops')
        .select('*')
        .eq('owner_id', currentUser.id)
        .eq('is_active', true);

n      if (shopsError) throw shopsError;
      if (shops && shops.length > 0) {
        setBarbershop(shops[0]);
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      toast.error('Erro ao carregar dados');
      window.location.href = '/login';
    }
  };

  const { data: paymentSettings, isLoading } = useQuery({
    queryKey: ["paymentSettings", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_settings')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .limit(1);

n      if (error) throw error;
      if (data && data.length > 0) {
        setSettings(data[0]);
        return data[0];
      }
      return null;
    },
    enabled: !!barbershop?.id,
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["paidAppointments", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .eq('payment_status', 'paid');

n      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop?.id && settings.enabled,
  });

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (paymentSettings) {
        const { data: updated, error } = await supabase
          .from('payment_settings')
          .update(data)
          .eq('id', paymentSettings.id)
          .select()
          .single();
        if (error) throw error;
        return updated;
      } else {
        const { data: created, error } = await supabase
          .from('payment_settings')
          .insert({ ...data, barbershop_id: barbershop.id })
          .select()
          .single();
        if (error) throw error;
        setSettings(created);
        return created;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["paymentSettings"] });
      toast.success("Configurações salvas!");
    },
    onError: () => toast.error("Erro ao salvar configurações"),
  });

  const handleSave = () => {
    saveMutation.mutate(settings);
  };

  const totalRevenue = appointments.reduce((sum, apt) => sum + (apt.payment_amount || 0), 0);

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
          <CreditCard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Configurações de Pagamento</h1>
              <p className="text-gray-500 mt-1">Gerencie pagamentos online e antecipados</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">
                {settings.enabled ? "Ativo" : "Desativado"}
              </span>
              <Switch
                checked={settings.enabled}
                onCheckedChange={(checked) => {
                  const newSettings = { ...settings, enabled: checked };
                  setSettings(newSettings);
                  saveMutation.mutate(newSettings);
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        {settings.enabled && (
          <div className="grid sm:grid-cols-3 gap-6 mb-8">
            <Card className="p-6 border-0 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Pagos Online</p>
                  <p className="text-2xl font-bold">{appointments.length}</p>
                </div>
              </div>
            </Card>
            <Card className="p-6 border-0 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#C9A227]/20 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-[#C9A227]" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Receita Online</p>
                  <p className="text-2xl font-bold">R$ {totalRevenue.toFixed(2)}</p>
                </div>
              </div>
            </Card>
            <Card className="p-6 border-0 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Ticket Médio</p>
                  <p className="text-2xl font-bold">
                    R$ {appointments.length > 0 ? (totalRevenue / appointments.length).toFixed(2) : "0.00"}
                  </p>
                </div>
              </div>
            </Card>
          </div>
        )}

        <Card className="p-6 border-0 shadow-sm">
          <div className="space-y-6">
            {/* General Settings */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Configurações Gerais</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <Label>Exigir Pagamento</Label>
                    <p className="text-sm text-gray-500">Pagamento obrigatório para confirmar agendamento</p>
                  </div>
                  <Switch
                    checked={settings.require_payment}
                    onCheckedChange={(checked) => setSettings(prev => ({ ...prev, require_payment: checked }))}
                  />
                </div>

                <div>
                  <Label htmlFor="payment_type">Tipo de Pagamento</Label>
                  <Select
                    value={settings.payment_type}
                    onValueChange={(value) => setSettings(prev => ({ ...prev, payment_type: value }))}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="optional">Opcional (cliente escolhe)</SelectItem>
                      <SelectItem value="partial">Parcial (sinal)</SelectItem>
                      <SelectItem value="full">Integral (valor total)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {settings.payment_type === "partial" && (
                  <div>
                    <Label htmlFor="partial_percentage">Porcentagem do Sinal (%)</Label>
                    <Input
                      id="partial_percentage"
                      type="number"
                      min="1"
                      max="100"
                      value={settings.partial_percentage}
                      onChange={(e) => setSettings(prev => ({ ...prev, partial_percentage: parseInt(e.target.value) }))}
                      className="mt-1"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* PIX Settings */}
            <div className="pt-6 border-t">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">Pagamento via Pix</h3>
                  <p className="text-sm text-gray-500">Configure sua chave Pix</p>
                </div>
                <Switch
                  checked={settings.pix_enabled}
                  onCheckedChange={(checked) => setSettings(prev => ({ ...prev, pix_enabled: checked }))}
                />
              </div>

              {settings.pix_enabled && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="pix_key_type">Tipo de Chave</Label>
                    <Select
                      value={settings.pix_key_type}
                      onValueChange={(value) => setSettings(prev => ({ ...prev, pix_key_type: value }))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cpf">CPF</SelectItem>
                        <SelectItem value="cnpj">CNPJ</SelectItem>
                        <SelectItem value="email">E-mail</SelectItem>
                        <SelectItem value="phone">Telefone</SelectItem>
                        <SelectItem value="random">Chave Aleatória</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="pix_key">Chave Pix</Label>
                    <Input
                      id="pix_key"
                      value={settings.pix_key}
                      onChange={(e) => setSettings(prev => ({ ...prev, pix_key: e.target.value }))}
                      placeholder={
                        settings.pix_key_type === "email" ? "seu@email.com" :
                        settings.pix_key_type === "phone" ? "(11) 99999-9999" :
                        settings.pix_key_type === "cpf" ? "000.000.000-00" :
                        "Digite sua chave Pix"
                      }
                      className="mt-1"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Stripe Settings */}
            <div className="pt-6 border-t">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">Pagamento via Stripe</h3>
                  <p className="text-sm text-gray-500">Aceite cartões de crédito/débito</p>
                </div>
                <Switch
                  checked={settings.stripe_enabled}
                  onCheckedChange={(checked) => setSettings(prev => ({ ...prev, stripe_enabled: checked }))}
                />
              </div>

              {settings.stripe_enabled && (
                <div className="space-y-4">
                  <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-blue-900">
                      <p className="font-medium">Atenção</p>
                      <p>Para usar Stripe, você precisa criar uma conta em stripe.com e obter suas chaves de API.</p>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="stripe_publishable_key">Chave Pública (Publishable Key)</Label>
                    <Input
                      id="stripe_publishable_key"
                      value={settings.stripe_publishable_key}
                      onChange={(e) => setSettings(prev => ({ ...prev, stripe_publishable_key: e.target.value }))}
                      placeholder="pk_live_..."
                      className="mt-1"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Começa com pk_test_ ou pk_live_
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Refund Policy */}
            <div className="pt-6 border-t">
              <Label htmlFor="refund_policy">Política de Reembolso</Label>
              <Textarea
                id="refund_policy"
                value={settings.refund_policy}
                onChange={(e) => setSettings(prev => ({ ...prev, refund_policy: e.target.value }))}
                placeholder="Descreva sua política de cancelamento e reembolso..."
                rows={4}
                className="mt-1"
              />
            </div>

            <Button
              onClick={handleSave}
              disabled={saveMutation.isPending}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              Salvar Configurações
            </Button>
          </div>
        </Card>

        {/* Info Card */}
        <Card className="p-6 border-0 shadow-sm mt-6 bg-[#C9A227]/10">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-[#C9A227] flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-gray-900 mb-2">Benefícios do Pagamento Online:</p>
              <ul className="space-y-1 text-gray-600">
                <li>✓ Reduz taxa de não comparecimento (no-show)</li>
                <li>✓ Garante receita antecipada</li>
                <li>✓ Facilita a gestão financeira</li>
                <li>✓ Melhora a experiência do cliente</li>
              </ul>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}