import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  MessageCircle, 
  Send, 
  Loader2,
  Bot,
  User as UserIcon,
  X,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";

export default function AISupport({ barbershopId, userId, userName }) {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: messages = [] } = useQuery({
    queryKey: ["chatMessages", barbershopId, userId],
    queryFn: () => base44.entities.ChatMessage.filter({
      barbershop_id: barbershopId,
      client_id: userId
    }),
    enabled: !!barbershopId && !!userId && isOpen,
    refetchInterval: 5000,
  });

  const sendMessage = async () => {
    if (!message.trim()) return;

    setIsSending(true);
    const userMessage = message;
    setMessage("");

    try {
      // Salvar mensagem do usuário
      await base44.entities.ChatMessage.create({
        barbershop_id: barbershopId,
        client_id: userId,
        sender_type: "client",
        message: userMessage
      });

      // Buscar resposta da IA
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Você é um assistente virtual de uma barbearia. Responda de forma amigável, profissional e útil.

PERGUNTAS FREQUENTES PARA REFERÊNCIA:
- Horário de funcionamento: Segunda a Sexta 9h-20h, Sábado 9h-18h
- Como agendar: Pelo site ou WhatsApp
- Formas de pagamento: Dinheiro, cartão, Pix
- Política de cancelamento: Até 3h antes do horário
- Serviços: Corte, barba, sobrancelha, combo

MENSAGEM DO CLIENTE:
${userMessage}

Responda de forma breve (máximo 3 frases) e sempre oriente a agendar ou falar com equipe se necessário.`,
      });

      // Salvar resposta da IA
      await base44.entities.ChatMessage.create({
        barbershop_id: barbershopId,
        client_id: userId,
        sender_type: "ai",
        message: response
      });

      queryClient.invalidateQueries(["chatMessages"]);
      
      // Scroll to bottom
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (error) {
      toast.error("Erro ao enviar mensagem");
    } finally {
      setIsSending(false);
    }
  };

  useEffect(() => {
    if (isOpen && messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
      >
        {isOpen ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <MessageCircle className="w-6 h-6 text-white" />
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <Card className="fixed bottom-24 right-6 z-50 w-96 h-[500px] border-2 border-purple-200 shadow-xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-4 text-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold">Assistente Virtual</h3>
                <p className="text-xs flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Powered by IA
                </p>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {messages.length === 0 && (
              <div className="text-center py-8">
                <Bot className="w-12 h-12 mx-auto mb-3 text-purple-300" />
                <p className="text-sm text-gray-500">
                  Olá! Como posso ajudar você hoje?
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2 ${msg.sender_type === "client" ? "justify-end" : "justify-start"}`}
              >
                {msg.sender_type !== "client" && (
                  <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-purple-600" />
                  </div>
                )}
                <div
                  className={`max-w-[75%] rounded-lg px-4 py-2 ${
                    msg.sender_type === "client"
                      ? "bg-purple-600 text-white"
                      : "bg-white border border-purple-200"
                  }`}
                >
                  <p className="text-sm">{msg.message}</p>
                </div>
                {msg.sender_type === "client" && (
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                    <UserIcon className="w-4 h-4 text-gray-600" />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t bg-white">
            <div className="flex gap-2">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Digite sua mensagem..."
                disabled={isSending}
              />
              <Button
                onClick={sendMessage}
                disabled={isSending || !message.trim()}
                className="bg-gradient-to-r from-purple-500 to-pink-500"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        </Card>
      )}
    </>
  );
}