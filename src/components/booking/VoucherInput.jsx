import React, { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Ticket, Loader2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { isWithinInterval, parseISO } from "date-fns";

export default function VoucherInput({ barbershopId, serviceId, servicePrice, onVoucherApply }) {
  const [code, setCode] = useState("");
  const [validating, setValidating] = useState(false);
  const [appliedVoucher, setAppliedVoucher] = useState(null);

  const validateVoucher = async () => {
    if (!code.trim()) {
      toast.error("Digite um código de voucher");
      return;
    }

    setValidating(true);
    try {
      const { data: vouchers, error } = await supabase
        .from('vouchers')
        .select('*')
        .eq('barbershop_id', barbershopId)
        .eq('code', code.toUpperCase())
        .limit(1);

      if (error || !vouchers || vouchers.length === 0) {
        toast.error("Voucher inválido ou expirado");
        setValidating(false);
        return;
      }

      const voucher = vouchers[0];
      const now = new Date();

      // Verificar validade
      if (voucher.valid_from && isWithinInterval(now, { start: parseISO(voucher.valid_from), end: now }) === false) {
        toast.error("Voucher ainda não está válido");
        setValidating(false);
        return;
      }

      if (voucher.valid_until && isWithinInterval(now, { start: now, end: parseISO(voucher.valid_until) }) === false) {
        toast.error("Voucher expirado");
        setValidating(false);
        return;
      }

      // Verificar limite de usos
      if (voucher.max_uses > 0 && (voucher.current_uses || 0) >= voucher.max_uses) {
        toast.error("Voucher já atingiu o limite de usos");
        setValidating(false);
        return;
      }

      // Verificar serviços aplicáveis
      if (voucher.applicable_services?.length > 0 && !voucher.applicable_services.includes(serviceId)) {
        toast.error("Voucher não aplicável a este serviço");
        setValidating(false);
        return;
      }

      // Calcular desconto
      let discount = 0;
      if (voucher.type === "percentage") {
        discount = servicePrice * (voucher.discount_value / 100);
      } else if (voucher.type === "fixed") {
        discount = Math.min(voucher.discount_value, servicePrice);
      } else if (voucher.type === "gift") {
        discount = servicePrice; // Serviço grátis
      }

      setAppliedVoucher({ ...voucher, discount });
      onVoucherApply({ ...voucher, discount });
      toast.success(`Voucher aplicado! Desconto: R$ ${discount.toFixed(2)}`);
    } catch (error) {
      toast.error("Erro ao validar voucher");
    } finally {
      setValidating(false);
    }
  };

  const removeVoucher = () => {
    setAppliedVoucher(null);
    setCode("");
    onVoucherApply(null);
    toast.success("Voucher removido");
  };

  if (appliedVoucher) {
    return (
      <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="font-semibold text-green-900">{appliedVoucher.name}</p>
              <code className="text-sm text-green-700">{appliedVoucher.code}</code>
              <p className="text-sm text-green-600 mt-1">
                Desconto: R$ {appliedVoucher.discount.toFixed(2)}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={removeVoucher}
            className="text-green-600 hover:text-green-700"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <label className="text-sm font-medium text-gray-700 mb-2 block">
        Cupom de Desconto (opcional)
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Ticket className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Digite o código"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyPress={(e) => e.key === "Enter" && validateVoucher()}
            className="pl-10"
          />
        </div>
        <Button
          onClick={validateVoucher}
          disabled={validating || !code.trim()}
          variant="outline"
        >
          {validating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Aplicar"}
        </Button>
      </div>
    </div>
  );
}