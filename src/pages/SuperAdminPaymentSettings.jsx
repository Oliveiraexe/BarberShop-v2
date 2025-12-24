import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { CreditCard, Barcode, Save, Loader2, Eye, EyeOff, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export default function SuperAdminPaymentSettings() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [showStripeSecret, setShowStripeSecret] = useState(false);
  const [showBoletoKey, setShowBoletoKey] = useState(false);
  const [config, setConfig] = useState({
    stripe_enabled: false,
    stripe_publishable_key: "",
    stripe_secret_key: "",
    boleto_enabled: true,
    boleto_provider: "manual",
    boleto_api_key: ""
  });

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

  const { data: paymentConfig, isLoading } = useQuery({
    queryKey: ["paymentConfig"],
    queryFn: async () => {
      const { data, error } = await supabase.from('payment_config').select('*').limit(1).single();
      if (error) return null;
      setConfig({
        stripe_enabled: Boolean(data?.stripe_enabled),
        stripe_publishable_key: data?.stripe_publishable_key || "",
        stripe_secret_key: data?.stripe_key || "",
        boleto_enabled: Boolean(data?.boleto_enabled),
        boleto_provider: data?.boleto_provider || "manual",
        boleto_api_key: data?.boleto_api_key || ""
      });
      return data || null;
    },
    enabled: !!user,
  });

  const saveMutation = useMutation({
    /** @param {{stripe_secret_key?: string, stripe_key?: string, stripe_publishable_key?: string, stripe_enabled?: boolean, boleto_enabled?: boolean, boleto_provider?: string, boleto_api_key?: string}} data */
    mutationFn: async (data) => {
      const payload = {
        stripe_key: data.stripe_secret_key || data.stripe_key,
        stripe_publishable_key: data.stripe_publishable_key,
        stripe_enabled: Boolean(data.stripe_enabled),
        boleto_enabled: Boolean(data.boleto_enabled),
        boleto_provider: data.boleto_provider,
        boleto_api_key: data.boleto_api_key
      };
      if (paymentConfig) {
        const { error } = await supabase.from('payment_config').update(payload).eq('id', paymentConfig.id);
        if (error) throw error;
        return;
      }
      const { error } = await supabase.from('payment_config').insert(payload);
      if (error) throw error;
      return;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["paymentConfig"] });
      toast.success("Configurações salvas com sucesso!");
    },
  });

  const handleSave = () => {
    saveMutation.mutate(config);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] lg:pl-64">
      <div className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to={createPageUrl("SuperAdminDashboard")}>
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-[#0A0A0B]">Configurações de Pagamento</h1>
                <p className="text-gray-500 mt-1">Configure os métodos de pagamento disponíveis</p>
              </div>
            </div>
            <Button
              onClick={handleSave}
              disabled={saveMutation.isPending}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              Salvar
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Stripe / Cartão */}
        <Card className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
              <CreditCard className="w-6 h-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-lg">Pagamento por Cartão (Stripe)</h3>
                <Switch
                  checked={config.stripe_enabled}
                  onCheckedChange={(checked) => setConfig(prev => ({ ...prev, stripe_enabled: checked }))}
                />
              </div>
              <p className="text-sm text-gray-500">
                Aceite pagamentos por cartão de crédito usando o Stripe
              </p>
            </div>
          </div>

          {config.stripe_enabled && (
            <div className="space-y-4 pl-16">
              <div>
                <Label>Chave Pública (Publishable Key)</Label>
                <Input
                  value={config.stripe_publishable_key || ""}
                  onChange={(e) => setConfig(prev => ({ ...prev, stripe_publishable_key: e.target.value }))}
                  placeholder="pk_live_..."
                  className="mt-1 font-mono text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Comece com "pk_test_" para teste ou "pk_live_" para produção
                </p>
              </div>

              <div>
                <Label>Chave Secreta (Secret Key)</Label>
                <div className="relative mt-1">
                  <Input
                    type={showStripeSecret ? "text" : "password"}
                    value={config.stripe_secret_key || ""}
                    onChange={(e) => setConfig(prev => ({ ...prev, stripe_secret_key: e.target.value }))}
                    placeholder="sk_live_..."
                    className="font-mono text-sm pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStripeSecret(!showStripeSecret)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showStripeSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Comece com "sk_test_" para teste ou "sk_live_" para produção
                </p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
                <p className="font-semibold text-blue-900 mb-1">📌 Como obter suas chaves do Stripe:</p>
                <ol className="text-blue-800 space-y-1 list-decimal list-inside">
                  <li>Acesse <a href="https://dashboard.stripe.com" target="_blank" className="underline">dashboard.stripe.com</a></li>
                  <li>Faça login ou crie uma conta</li>
                  <li>Vá em "Desenvolvedores" → "Chaves de API"</li>
                  <li>Copie suas chaves e cole aqui</li>
                </ol>
              </div>
            </div>
          )}
        </Card>

        {/* Boleto */}
        <Card className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center flex-shrink-0">
              <Barcode className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-lg">Pagamento por Boleto</h3>
                <Switch
                  checked={config.boleto_enabled}
                  onCheckedChange={(checked) => setConfig(prev => ({ ...prev, boleto_enabled: checked }))}
                />
              </div>
              <p className="text-sm text-gray-500">
                Gere boletos bancários para pagamento
              </p>
            </div>
          </div>

          {config.boleto_enabled && (
            <div className="space-y-4 pl-16">
              <div>
                <Label>Provedor de Boleto</Label>
                <Select
                  value={config.boleto_provider}
                  onValueChange={(value) => setConfig(prev => ({ ...prev, boleto_provider: value }))}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual (Simulado)</SelectItem>
                    <SelectItem value="pagar_me">Pagar.me</SelectItem>
                    <SelectItem value="mercado_pago">Mercado Pago</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {config.boleto_provider !== "manual" && (
                <div>
                  <Label>Chave API do Provedor</Label>
                  <div className="relative mt-1">
                    <Input
                      type={showBoletoKey ? "text" : "password"}
                      value={config.boleto_api_key || ""}
                      onChange={(e) => setConfig(prev => ({ ...prev, boleto_api_key: e.target.value }))}
                      placeholder="Chave API..."
                      className="font-mono text-sm pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowBoletoKey(!showBoletoKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showBoletoKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                {config.boleto_provider === "manual" ? (
                  <p>⚠️ Modo Manual: Boletos serão simulados sem cobrança real.</p>
                ) : (
                  <p>💡 Configure sua conta no provedor selecionado e obtenha a chave API.</p>
                )}
              </div>
            </div>
          )}
        </Card>

        {/* Status */}
        <Card className="p-6 bg-gradient-to-br from-green-50 to-blue-50 border-green-200">
          <h3 className="font-semibold mb-3">Status das Configurações</h3>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span>Cartão de Crédito:</span>
              <span className={config.stripe_enabled && config.stripe_publishable_key ? "text-green-600 font-semibold" : "text-gray-500"}>
                {config.stripe_enabled && config.stripe_publishable_key ? "✅ Configurado" : "❌ Não configurado"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Boleto:</span>
              <span className={config.boleto_enabled ? "text-green-600 font-semibold" : "text-gray-500"}>
                {config.boleto_enabled ? "✅ Ativo" : "❌ Desativado"}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}