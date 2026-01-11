import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { InvokeLLM } from "@/api/integrations";
import { useQuery } from "@tanstack/react-query";
import { 
  Sparkles, 
  TrendingUp, 
  TrendingDown,
  AlertCircle,
  MessageSquare,
  Loader2,
  Star,
  ThumbsUp,
  ThumbsDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { goToLogin } from '@/lib/goToLogin';
import { hasFeature } from "@/components/utils/PlanFeatures";

export default function AdminReviewAnalysis() {
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sentimentAnalysis, setSentimentAnalysis] = useState(null);
  const [suggestedReplies, setSuggestedReplies] = useState({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !currentUser) {
        goToLogin();
        return;
      }
      setUser(currentUser);

      const { data: shops, error: shopsError } = await supabase
        .from('barbershops')
        .select('*')
        .eq('owner_id', currentUser.id);

      if (shopsError) throw shopsError;
      if (shops && shops.length > 0) {
        setBarbershop(shops[0]);
      }
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      toast.error('Erro ao carregar dados');
      goToLogin();
    }
  };

  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .order('created_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop,
  });

  const analyzeSentiment = async () => {
    if (!hasFeature(barbershop.subscription_plan, "ai_insights")) {
      toast.error("Upgrade para o plano PRO para análise de sentimento");
      return;
    }

    setIsAnalyzing(true);
    const loadingToast = toast.loading("🤖 IA analisando sentimento das avaliações...");

    try {
      const reviewsData = reviews.slice(0, 50).map(r => ({
        rating: r.rating,
        comment: r.comment || "Sem comentário",
        barber: r.barber_id
      }));

      const response = await InvokeLLM({
        prompt: `Analise o sentimento e identifique padrões nas avaliações:\n\nAVALIAÇÕES:\n${JSON.stringify(reviewsData, null, 2)}\n\nForneça:\n1. ANÁLISE DE SENTIMENTO GERAL: Positivo/Neutro/Negativo com percentuais\n2. PRINCIPAIS ELOGIOS: Top 3 aspectos mais elogiados\n3. PRINCIPAIS CRÍTICAS: Top 3 problemas mencionados\n4. TENDÊNCIAS: Padrões identificados (ex: "sempre mencionam atendimento")\n5. AÇÕES RECOMENDADAS: 3-4 ações específicas para melhorar\n6. PALAVRAS-CHAVE POSITIVAS: Termos mais usados em reviews positivos\n7. PALAVRAS-CHAVE NEGATIVAS: Termos mais usados em reviews negativos\n\nSeja específico e orientado a ação!`,
      });

      setSentimentAnalysis(response);
      toast.success("✅ Análise concluída!", { id: loadingToast });
    } catch (error) {
      toast.error("Erro ao analisar sentimento", { id: loadingToast });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateReply = async (reviewId, reviewComment, rating) => {
    setIsAnalyzing(true);

    try {
      const response = await InvokeLLM({
        prompt: `Gere uma resposta profissional e personalizada para esta avaliação:\n\nAVALIAÇÃO:\nNota: ${rating}/5\nComentário: "${reviewComment}"\n\nA resposta deve:\n- Ser cordial e profissional\n- Agradecer o feedback\n- ${rating >= 4 ? "Demonstrar satisfação e reforçar compromisso" : "Demonstrar empatia e oferecer solução"}\n- Ter no máximo 3 frases\n- Ser genuína, não genérica\n\nRetorne apenas a resposta, sem aspas ou formatação.`,
      });

      setSuggestedReplies(prev => ({ ...prev, [reviewId]: response }));
      toast.success("✅ Resposta sugerida!");
    } catch (error) {
      toast.error("Erro ao gerar resposta");
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!barbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  const positiveReviews = reviews.filter(r => r.rating >= 4);
  const negativeReviews = reviews.filter(r => r.rating <= 2);
  const avgRating = reviews.length > 0 
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
    : 0;

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
                Análise de Avaliações com IA
              </h1>
              <p className="text-gray-500 text-sm sm:text-base">
                Sentimento, insights e respostas automáticas
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-4 gap-4 mb-8">
          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center">
                <Star className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{avgRating.toFixed(1)}</p>
                <p className="text-sm text-gray-500">Média Geral</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{reviews.length}</p>
                <p className="text-sm text-gray-500">Total Reviews</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <ThumbsUp className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{positiveReviews.length}</p>
                <p className="text-sm text-gray-500">Positivos</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                <ThumbsDown className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{negativeReviews.length}</p>
                <p className="text-sm text-gray-500">Negativos</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Sentiment Analysis */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Sparkles className="w-6 h-6 text-purple-600" />
              <div>
                <h2 className="text-xl font-bold">Análise de Sentimento</h2>
                <p className="text-sm text-gray-500">IA identifica padrões e oportunidades</p>
              </div>
            </div>
            <Button
              onClick={analyzeSentiment}
              disabled={isAnalyzing || reviews.length === 0}
              className="bg-gradient-to-r from-purple-500 to-pink-500"
            >
              {isAnalyzing ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" />Analisando...</>
              ) : (
                <><Sparkles className="w-4 h-4 mr-2" />Analisar Sentimento</>
              )}
            </Button>
          </div>

          {sentimentAnalysis && (
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 whitespace-pre-wrap text-sm">
              {sentimentAnalysis}
            </div>
          )}
        </Card>

        {/* Reviews with AI Replies */}
        <h2 className="text-xl font-bold mb-4">Avaliações Recentes</h2>
        <div className="space-y-4">
          {reviews.slice(0, 20).map((review) => (
            <Card key={review.id} className="p-4 border-0 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-semibold">{review.client_name}</p>
                  <div className="flex items-center gap-1 mt-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <Badge className={
                  review.rating >= 4 ? "bg-green-100 text-green-800" :
                  review.rating === 3 ? "bg-yellow-100 text-yellow-800" :
                  "bg-red-100 text-red-800"
                }>
                  {review.rating >= 4 ? "Positivo" : review.rating === 3 ? "Neutro" : "Negativo"}
                </Badge>
              </div>

              {review.comment && (
                <p className="text-sm text-gray-700 mb-3 italic">"{review.comment}"</p>
              )}

              {!review.reply && (
                <div className="space-y-2">
                  {suggestedReplies[review.id] ? (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-sm font-medium text-blue-900 mb-1 flex items-center gap-2">
                        <Sparkles className="w-4 h-4" />
                        Resposta Sugerida pela IA:
                      </p>
                      <p className="text-sm text-blue-800">{suggestedReplies[review.id]}</p>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => generateReply(review.id, review.comment, review.rating)}
                      disabled={isAnalyzing}
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      Gerar Resposta com IA
                    </Button>
                  )}
                </div>
              )}

              {review.reply && (
                <div className="bg-gray-50 border-l-4 border-[#C9A227] p-3 mt-3">
                  <p className="text-sm font-medium text-gray-700 mb-1">Resposta:</p>
                  <p className="text-sm text-gray-600">{review.reply}</p>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}