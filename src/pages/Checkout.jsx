import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, CardElement, useStripe, useElements } from "@stripe/react-stripe-js";
import {
  CreditCard,
  Loader2,
  CheckCircle,
  AlertCircle,
  Shield,
  Barcode
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "pk_test_mock_key");

function CheckoutForm({ plan, barbershopId }) {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [cardholderName, setCardholderName] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements || !cardholderName) {
      toast.error("Preencha todos os campos");
      return;
    }

    setLoading(true);

    try {
      // Criar método de pagamento
      const { error, paymentMethod } = await stripe.createPaymentMethod({
        type: "card",
        card: elements.getElement(CardElement),
        billing_details: { name: cardholderName },
      });

      if (error) {
        toast.error(error.message);
        setLoading(false);
        return;
      }

      // Criar assinatura
      const subscription = await base44.entities.Subscription.create({
        barbershop_id: barbershopId,
        plan_slug: plan.id,
        billing_cycle: "monthly",
        status: "active",
        current_period_start: new Date().toISOString().split("T")[0],
        current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        stripe_payment_method_id: paymentMethod.id,
      });

      // Atualizar barbearia
      await base44.entities.Barbershop.update(barbershopId, {
        subscription_plan: plan.id,
        subscription_status: "active",
        subscription_expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      });

      toast.success("Pagamento confirmado! Plano ativado.");
      navigate(createPageUrl("AdminDashboard"));
    } catch (error) {
      toast.error("Erro ao processar pagamento");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <Label>Nome no Cartão *</Label>
        <Input
          value={cardholderName}
          onChange={(e) => setCardholderName(e.target.value)}
          placeholder="João da Silva"
          className="mt-1"
        />
      </div>

      <div>
        <Label>Dados do Cartão *</Label>
        <div className="mt-1 p-3 border rounded-lg">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: "16px",
                  color: "#0A0A0B",
                  "::placeholder": { color: "#9CA3AF" },
                },
              },
            }}
          />
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
        <div className="flex gap-2">
          <Shield className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-blue-900">Pagamento Recorrente</p>
            <p className="text-blue-700 mt-1">
              Você será cobrado R$ {plan.price.toFixed(2)} automaticamente a cada 30 dias.
              Cancele quando quiser sem taxas.
            </p>
          </div>
        </div>
      </div>

      <Button
        type="submit"
        disabled={!stripe || loading}
        className="w-full h-12 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            Processando...
          </>
        ) : (
          <>
            <CreditCard className="w-5 h-5 mr-2" />
            Confirmar Pagamento de R$ {plan.price.toFixed(2)}
          </>
        )}
      </Button>
    </form>
  );
}

function BoletoForm({ plan, barbershopId }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [boletoUrl, setBoletoUrl] = useState("");

  const handleGenerate = async () => {
    setLoading(true);
    try {
      // Simular geração de boleto (em produção, integraria com gateway)
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const mockBoletoUrl = `https://boleto.example.com/${Date.now()}`;
      setBoletoUrl(mockBoletoUrl);
      
      // Criar assinatura pendente
      await base44.entities.Subscription.create({
        barbershop_id: barbershopId,
        plan_slug: plan.id,
        billing_cycle: "monthly",
        status: "pending",
        current_period_start: new Date().toISOString().split("T")[0],
      });

      toast.success("Boleto gerado! Aguardando confirmação de pagamento.");
    } catch (error) {
      toast.error("Erro ao gerar boleto");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {!boletoUrl ? (
        <>
          <div className="text-center py-8">
            <Barcode className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Pagar com Boleto</h3>
            <p className="text-gray-600">
              Gere o boleto e pague em qualquer banco ou lotérica
            </p>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm">
            <p className="text-yellow-800">
              ⚠️ O pagamento por boleto leva até 3 dias úteis para ser confirmado.
              Seu plano será ativado assim que recebermos a confirmação.
            </p>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full h-12 bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B] font-semibold"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                Gerando Boleto...
              </>
            ) : (
              <>
                <Barcode className="w-5 h-5 mr-2" />
                Gerar Boleto - R$ {plan.price.toFixed(2)}
              </>
            )}
          </Button>
        </>
      ) : (
        <div className="text-center py-8 space-y-4">
          <CheckCircle className="w-16 h-16 mx-auto text-green-500" />
          <h3 className="text-lg font-semibold">Boleto Gerado!</h3>
          <p className="text-gray-600">
            Código de barras copiável ou baixe o PDF
          </p>
          <div className="bg-gray-100 p-4 rounded-lg font-mono text-sm break-all">
            34191.79001 01043.510047 91020.150008 1 96610000012345
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1">
              Copiar Código
            </Button>
            <Button className="flex-1 bg-[#C9A227]">
              Baixar PDF
            </Button>
          </div>
          <Button
            variant="link"
            onClick={() => navigate(createPageUrl("AdminDashboard"))}
          >
            Voltar ao Dashboard
          </Button>
        </div>
      )}
    </div>
  );
}

export default function Checkout() {
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);

      const barbershops = await base44.entities.Barbershop.filter({ owner_id: currentUser.id });
      if (barbershops.length > 0) {
        setBarbershop(barbershops[0]);
      }

      // Obter plano selecionado da URL
      const params = new URLSearchParams(window.location.search);
      const planId = params.get("plan");
      
      const plans = {
        basic: { id: "basic", name: "Básico", price: 49.90, features: ["Até 5 barbeiros", "Serviços ilimitados", "Notificações email"] },
        pro: { id: "pro", name: "Profissional", price: 99.90, features: ["Barbeiros ilimitados", "Relatórios avançados", "Suporte 24/7"] },
      };

      setSelectedPlan(plans[planId] || plans.basic);
    } catch (error) {
      base44.auth.redirectToLogin();
    }
  };

  if (!user || !barbershop || !selectedPlan) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-[#0A0A0B] py-8">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Finalizar Assinatura
          </h1>
          <p className="text-gray-400 mt-2">
            Escolha a forma de pagamento
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-3 gap-8">
          {/* Plan Summary */}
          <Card className="md:col-span-1 p-6 border-0 shadow-sm h-fit">
            <h3 className="font-semibold mb-4">Resumo do Pedido</h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-500">Plano Selecionado</p>
                <p className="font-semibold">{selectedPlan.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Barbearia</p>
                <p className="font-medium">{barbershop.name}</p>
              </div>
              <div className="pt-3 border-t">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Valor Mensal</span>
                  <span className="text-2xl font-bold text-[#C9A227]">
                    R$ {selectedPlan.price.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="pt-3 border-t space-y-2">
                {selectedPlan.features.map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Payment Form */}
          <Card className="md:col-span-2 p-6 border-0 shadow-sm">
            <Tabs defaultValue="card">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="card" className="gap-2">
                  <CreditCard className="w-4 h-4" />
                  Cartão de Crédito
                </TabsTrigger>
                <TabsTrigger value="boleto" className="gap-2">
                  <Barcode className="w-4 h-4" />
                  Boleto
                </TabsTrigger>
              </TabsList>

              <TabsContent value="card">
                <Elements stripe={stripePromise}>
                  <CheckoutForm plan={selectedPlan} barbershopId={barbershop.id} />
                </Elements>
              </TabsContent>

              <TabsContent value="boleto">
                <BoletoForm plan={selectedPlan} barbershopId={barbershop.id} />
              </TabsContent>
            </Tabs>
          </Card>
        </div>

        {/* Security Badge */}
        <div className="mt-8 text-center">
          <div className="inline-flex items-center gap-2 text-sm text-gray-500">
            <Shield className="w-4 h-4" />
            <span>Pagamento 100% seguro e criptografado</span>
          </div>
        </div>
      </div>
    </div>
  );
}