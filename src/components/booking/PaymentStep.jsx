import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Smartphone,
  Wallet,
  AlertCircle,
  CheckCircle,
  Copy,
  Loader2
} from "lucide-react";
import { toast } from "sonner";

export default function PaymentStep({ 
  paymentSettings, 
  servicePrice, 
  onPaymentComplete,
  onSkip 
}) {
  const [paymentMethod, setPaymentMethod] = useState("");
  const [processing, setProcessing] = useState(false);
  const [pixPaid, setPixPaid] = useState(false);

  const requiresPayment = paymentSettings.require_payment;
  const paymentType = paymentSettings.payment_type;
  
  // Calculate payment amount
  const getPaymentAmount = () => {
    if (paymentType === "full") return servicePrice;
    if (paymentType === "partial") return servicePrice * (paymentSettings.partial_percentage / 100);
    return servicePrice;
  };

  const paymentAmount = getPaymentAmount();
  const remainingAmount = servicePrice - paymentAmount;

  const handlePixPayment = async () => {
    setProcessing(true);
    
    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setPixPaid(true);
    setProcessing(false);
    toast.success("Pagamento via Pix confirmado!");
    
    onPaymentComplete({
      payment_status: "paid",
      payment_method: "pix",
      payment_amount: paymentAmount,
      payment_date: new Date().toISOString()
    });
  };

  const handleStripePayment = async () => {
    setProcessing(true);
    
    // Simulate Stripe payment
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setProcessing(false);
    toast.success("Pagamento processado com sucesso!");
    
    onPaymentComplete({
      payment_status: "paid",
      payment_method: "stripe",
      payment_amount: paymentAmount,
      payment_date: new Date().toISOString(),
      payment_id: `stripe_${Date.now()}`
    });
  };

  const handleSkip = () => {
    onSkip({
      payment_status: "pending",
      payment_method: "cash",
      payment_amount: 0
    });
  };

  const copyPixKey = () => {
    navigator.clipboard.writeText(paymentSettings.pix_key);
    toast.success("Chave Pix copiada!");
  };

  return (
    <div className="space-y-6">
      {/* Payment Info */}
      <Card className="p-6 border-0 shadow-sm bg-gradient-to-br from-[#C9A227]/10 to-[#E8D48A]/10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-gray-600">
              {paymentType === "full" ? "Valor Total" : 
               paymentType === "partial" ? `Sinal (${paymentSettings.partial_percentage}%)` : 
               "Valor"}
            </p>
            <p className="text-3xl font-bold text-[#C9A227]">
              R$ {paymentAmount.toFixed(2)}
            </p>
          </div>
          {paymentType === "partial" && (
            <div className="text-right">
              <p className="text-sm text-gray-600">Restante no local</p>
              <p className="text-xl font-semibold text-gray-700">
                R$ {remainingAmount.toFixed(2)}
              </p>
            </div>
          )}
        </div>
        
        {requiresPayment ? (
          <div className="flex items-start gap-2 text-sm text-gray-600">
            <AlertCircle className="w-4 h-4 text-[#C9A227] flex-shrink-0 mt-0.5" />
            <p>Pagamento obrigatório para confirmar o agendamento</p>
          </div>
        ) : (
          <div className="flex items-start gap-2 text-sm text-gray-600">
            <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
            <p>Pagamento opcional - você pode pagar agora ou no local</p>
          </div>
        )}
      </Card>

      {/* Payment Methods */}
      <Card className="p-6 border-0 shadow-sm">
        <h3 className="font-semibold mb-4">Escolha o método de pagamento</h3>
        
        <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
          <div className="space-y-3">
            {paymentSettings.pix_enabled && (
              <div className={`flex items-center space-x-2 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                paymentMethod === "pix" ? "border-[#C9A227] bg-[#C9A227]/5" : "border-gray-200"
              }`} onClick={() => setPaymentMethod("pix")}>
                <RadioGroupItem value="pix" id="pix" />
                <Label htmlFor="pix" className="flex items-center gap-3 cursor-pointer flex-1">
                  <div className="w-10 h-10 rounded-full bg-[#32BCAD]/10 flex items-center justify-center">
                    <Smartphone className="w-5 h-5 text-[#32BCAD]" />
                  </div>
                  <div>
                    <p className="font-medium">Pix</p>
                    <p className="text-sm text-gray-500">Aprovação instantânea</p>
                  </div>
                </Label>
                <Badge variant="secondary">Rápido</Badge>
              </div>
            )}

            {paymentSettings.stripe_enabled && (
              <div className={`flex items-center space-x-2 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                paymentMethod === "stripe" ? "border-[#C9A227] bg-[#C9A227]/5" : "border-gray-200"
              }`} onClick={() => setPaymentMethod("stripe")}>
                <RadioGroupItem value="stripe" id="stripe" />
                <Label htmlFor="stripe" className="flex items-center gap-3 cursor-pointer flex-1">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <CreditCard className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium">Cartão de Crédito/Débito</p>
                    <p className="text-sm text-gray-500">Via Stripe</p>
                  </div>
                </Label>
                <Badge variant="secondary">Seguro</Badge>
              </div>
            )}

            {!requiresPayment && (
              <div className={`flex items-center space-x-2 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                paymentMethod === "local" ? "border-[#C9A227] bg-[#C9A227]/5" : "border-gray-200"
              }`} onClick={() => setPaymentMethod("local")}>
                <RadioGroupItem value="local" id="local" />
                <Label htmlFor="local" className="flex items-center gap-3 cursor-pointer flex-1">
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="font-medium">Pagar no Local</p>
                    <p className="text-sm text-gray-500">Dinheiro ou cartão</p>
                  </div>
                </Label>
              </div>
            )}
          </div>
        </RadioGroup>
      </Card>

      {/* PIX Payment Details */}
      {paymentMethod === "pix" && !pixPaid && (
        <Card className="p-6 border-0 shadow-sm">
          <h3 className="font-semibold mb-4">Pagamento via Pix</h3>
          
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <Label className="text-sm text-gray-600">Chave Pix:</Label>
              <div className="flex items-center gap-2 mt-1">
                <code className="flex-1 font-mono text-sm bg-white p-2 rounded border">
                  {paymentSettings.pix_key}
                </code>
                <Button size="sm" variant="outline" onClick={copyPixKey}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg text-sm text-blue-900">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Instruções:</p>
                <ol className="list-decimal list-inside mt-1 space-y-1">
                  <li>Abra o app do seu banco</li>
                  <li>Escolha Pix e Cole a chave acima</li>
                  <li>Confirme o valor de R$ {paymentAmount.toFixed(2)}</li>
                  <li>Clique em "Confirmei o Pagamento" abaixo</li>
                </ol>
              </div>
            </div>

            <Button
              onClick={handlePixPayment}
              disabled={processing}
              className="w-full bg-[#32BCAD] hover:bg-[#2aa897] text-white"
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Verificando pagamento...
                </>
              ) : (
                "Confirmei o Pagamento"
              )}
            </Button>
          </div>
        </Card>
      )}

      {/* Stripe Payment */}
      {paymentMethod === "stripe" && (
        <Card className="p-6 border-0 shadow-sm">
          <h3 className="font-semibold mb-4">Pagamento com Cartão</h3>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="card_number">Número do Cartão</Label>
              <Input 
                id="card_number"
                placeholder="1234 5678 9012 3456"
                className="mt-1"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="expiry">Validade</Label>
                <Input 
                  id="expiry"
                  placeholder="MM/AA"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="cvv">CVV</Label>
                <Input 
                  id="cvv"
                  placeholder="123"
                  maxLength={4}
                  className="mt-1"
                />
              </div>
            </div>

            <Button
              onClick={handleStripePayment}
              disabled={processing}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Processando...
                </>
              ) : (
                `Pagar R$ ${paymentAmount.toFixed(2)}`
              )}
            </Button>
          </div>
        </Card>
      )}

      {/* Action Buttons */}
      {paymentMethod === "local" && (
        <Button
          onClick={handleSkip}
          className="w-full bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
        >
          Confirmar e Pagar no Local
        </Button>
      )}

      {paymentSettings.refund_policy && (
        <Card className="p-4 border-0 shadow-sm bg-gray-50">
          <p className="text-xs text-gray-600">
            <strong>Política de Cancelamento:</strong> {paymentSettings.refund_policy}
          </p>
        </Card>
      )}
    </div>
  );
}