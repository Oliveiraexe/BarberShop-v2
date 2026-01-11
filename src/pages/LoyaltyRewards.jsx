import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import {
  Gift,
  Star,
  Loader2,
  Trophy,
  Sparkles,
  Check,
  Award
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
import { goToLogin } from '@/lib/goToLogin';

export default function LoyaltyRewards() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const barbershopId = searchParams.get("barbershopId");
  const [user, setUser] = useState(null);
  const [redeemingReward, setRedeemingReward] = useState(null);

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
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      goToLogin();
    }
  };

  const { data: barbershop } = useQuery({
    queryKey: ["barbershop", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('barbershops').select('*').eq('id', barbershopId).limit(1).single();
      if (error) throw error;
      return data;
    },
    enabled: !!barbershopId,
  });

  const { data: loyaltyProgram } = useQuery({
    queryKey: ["loyaltyProgram", barbershopId],
    queryFn: async () => {
      const { data: programs, error } = await supabase.from('loyalty_programs').select('*').eq('barbershop_id', barbershopId);
      if (error) throw error;
      return programs && programs.length > 0 ? programs[0] : null;
    },
    enabled: !!barbershopId,
  });

  const { data: customerLoyalty, isLoading: loadingCustomer } = useQuery({
    queryKey: ["customerLoyalty", barbershopId, user?.id],
    queryFn: async () => {
      const { data: customers, error } = await supabase.from('customer_loyalty').select('*').eq('barbershop_id', barbershopId).eq('client_id', user.id);
      if (error) throw error;
      return customers && customers.length > 0 ? customers[0] : null;
    },
    enabled: !!barbershopId && !!user?.id,
  });

  const { data: rewards = [], isLoading: loadingRewards } = useQuery({
    queryKey: ["loyaltyRewards", barbershopId],
    queryFn: async () => {
      const { data, error } = await supabase.from('loyalty_rewards').select('*').eq('barbershop_id', barbershopId).eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershopId,
  });

  const redeemMutation = useMutation({
    mutationFn: async (reward) => {
      // Create transaction
      const { error: txError } = await supabase.from('loyalty_transactions').insert({
        barbershop_id: barbershopId,
        client_id: user.id,
        reward_id: reward.id,
        points: -reward.points_required,
        type: "redeemed",
        description: `Resgatou: ${reward.name}`,
        balance_after: customerLoyalty.points_balance - reward.points_required
      });

      if (txError) throw txError;

      // Update customer loyalty
      const { error: loyError } = await supabase.from('customer_loyalty').update({
        points_balance: customerLoyalty.points_balance - reward.points_required,
        total_points_redeemed: (customerLoyalty.total_points_redeemed || 0) + reward.points_required
      }).eq('id', customerLoyalty.id);

      if (loyError) throw loyError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customerLoyalty"] });
      toast.success("Recompensa resgatada com sucesso! 🎉");
      setRedeemingReward(null);
    },
    onError: () => {
      toast.error("Erro ao resgatar recompensa");
    },
  });

  const tierColors = {
    bronze: { bg: "bg-orange-100", text: "text-orange-800", icon: "🥉" },
    silver: { bg: "bg-gray-100", text: "text-gray-800", icon: "🥈" },
    gold: { bg: "bg-yellow-100", text: "text-yellow-800", icon: "🥇" },
    platinum: { bg: "bg-purple-100", text: "text-purple-800", icon: "💎" }
  };

  const currentTier = tierColors[customerLoyalty?.tier || "bronze"];

  if (!barbershopId || !loyaltyProgram?.enabled) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-4">
        <Card className="p-8 text-center max-w-md">
          <Gift className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-600">
            Programa não disponível
          </h3>
          <p className="text-gray-500 mt-2">
            Esta barbearia não possui programa de fidelidade ativo
          </p>
        </Card>
      </div>
    );
  }

  if (loadingCustomer || loadingRewards) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#0A0A0B] to-[#1A1A1B] py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-white">
                {loyaltyProgram.program_name || "Programa de Fidelidade"}
              </h1>
              <p className="text-gray-400 mt-1">{barbershop?.name}</p>
            </div>
            <div className={`px-4 py-2 rounded-xl ${currentTier.bg}`}>
              <span className="text-2xl mr-2">{currentTier.icon}</span>
              <span className={`font-bold ${currentTier.text}`}>
                {(customerLoyalty?.tier || "bronze").toUpperCase()}
              </span>
            </div>
          </div>

          {/* Points Card */}
          <Card className="p-6 bg-white/95 backdrop-blur">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm text-gray-500">Seus Pontos</p>
                <p className="text-4xl font-bold text-[#C9A227]">
                  {customerLoyalty?.points_balance || 0}
                </p>
              </div>
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center">
                <Star className="w-8 h-8 text-[#0A0A0B]" />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <p className="text-xs text-gray-500">Total Ganho</p>
                <p className="text-lg font-semibold">
                  {customerLoyalty?.total_points_earned || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Total Resgatado</p>
                <p className="text-lg font-semibold">
                  {customerLoyalty?.total_points_redeemed || 0}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Rewards */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center gap-2 mb-6">
          <Trophy className="w-5 h-5 text-[#C9A227]" />
          <h2 className="text-xl font-bold">Recompensas Disponíveis</h2>
        </div>

        {rewards.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-6">
            {rewards.map((reward) => {
              const canRedeem = (customerLoyalty?.points_balance || 0) >= reward.points_required;
              const progress = Math.min(100, ((customerLoyalty?.points_balance || 0) / reward.points_required) * 100);

              return (
                <Card key={reward.id} className={`p-6 border-2 transition-all ${
                  canRedeem 
                    ? "border-[#C9A227] shadow-md hover:shadow-lg" 
                    : "border-transparent shadow-sm"
                }`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#C9A227] to-[#E8D48A] flex items-center justify-center text-3xl">
                      {reward.icon}
                    </div>
                    {canRedeem && (
                      <Badge className="bg-green-100 text-green-700 border-0">
                        <Check className="w-3 h-3 mr-1" />
                        Disponível
                      </Badge>
                    )}
                  </div>

                  <h3 className="font-bold text-lg mb-2">{reward.name}</h3>
                  {reward.description && (
                    <p className="text-sm text-gray-600 mb-4">{reward.description}</p>
                  )}

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Pontos necessários</span>
                      <span className="font-bold text-[#C9A227]">
                        {reward.points_required}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <Progress value={progress} className="h-2" />
                      <p className="text-xs text-gray-500 text-right">
                        {customerLoyalty?.points_balance || 0} / {reward.points_required}
                      </p>
                    </div>

                    <Button
                      onClick={() => setRedeemingReward(reward)}
                      disabled={!canRedeem || redeemMutation.isPending}
                      className={`w-full ${
                        canRedeem
                          ? "bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
                          : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {canRedeem ? (
                        <>
                          <Gift className="w-4 h-4 mr-2" />
                          Resgatar
                        </>
                      ) : (
                        `Faltam ${reward.points_required - (customerLoyalty?.points_balance || 0)} pontos`
                      )}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <Gift className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600">
              Nenhuma recompensa disponível
            </h3>
            <p className="text-gray-500 mt-2">
              Continue usando nossos serviços para ganhar pontos
            </p>
          </div>
        )}

        {/* How it Works */}
        <Card className="p-6 mt-8 bg-gradient-to-br from-[#C9A227]/10 to-[#E8D48A]/10 border-0">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-[#C9A227]" />
            <h3 className="font-bold">Como Funciona</h3>
          </div>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <Award className="w-4 h-4 text-[#C9A227] mt-0.5 flex-shrink-0" />
              <span>Ganhe <strong>{loyaltyProgram.points_per_service} pontos</strong> por cada serviço concluído</span>
            </li>
            <li className="flex items-start gap-2">
              <Award className="w-4 h-4 text-[#C9A227] mt-0.5 flex-shrink-0" />
              <span>Ganhe <strong>{loyaltyProgram.points_per_real} ponto</strong> para cada R$ 1,00 gasto</span>
            </li>
            {loyaltyProgram.welcome_bonus > 0 && (
              <li className="flex items-start gap-2">
                <Award className="w-4 h-4 text-[#C9A227] mt-0.5 flex-shrink-0" />
                <span>Bônus de boas-vindas: <strong>{loyaltyProgram.welcome_bonus} pontos</strong> no primeiro agendamento</span>
              </li>
            )}
            <li className="flex items-start gap-2">
              <Award className="w-4 h-4 text-[#C9A227] mt-0.5 flex-shrink-0" />
              <span>Troque seus pontos por descontos e brindes exclusivos</span>
            </li>
          </ul>
        </Card>
      </div>

      {/* Redeem Confirmation */}
      <AlertDialog open={!!redeemingReward} onOpenChange={() => setRedeemingReward(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Resgate</AlertDialogTitle>
            <AlertDialogDescription>
              Deseja resgatar <strong>{redeemingReward?.name}</strong> por <strong>{redeemingReward?.points_required} pontos</strong>?
              <br /><br />
              Seu saldo após o resgate será: <strong>{(customerLoyalty?.points_balance || 0) - (redeemingReward?.points_required || 0)} pontos</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => redeemMutation.mutate(redeemingReward)}
              className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
            >
              {redeemMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Confirmar Resgate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}