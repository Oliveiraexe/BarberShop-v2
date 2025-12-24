import React, { useState, useEffect, useRef } from "react";
import { supabase } from "@/api/supabaseClient";
import { InvokeLLM } from "@/api/integrations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { MessageSquare, Send, X, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

export default function AISupport({ barbershopId, userId, userName }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      loadMessages();
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadMessages = async () => {
    try {
      const { data: msgs, error: msgsError } = await supabase.from('chat_messages').select('*').eq('barbershop_id', barbershopId).eq('client_id', userId).order('created_date', { ascending: false }).limit(50);
      if (msgsError) throw msgsError;
      setMessages((msgs || []).reverse());
    } catch (error) {
      console.error("Erro ao carregar mensagens:", error);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = inputMessage.trim();
    setInputMessage("");
    setIsLoading(true);

    // Adicionar mensagem do usuário
    const newUserMsg = {
      sender_type: "client",
      message: userMessage,
      created_date: new Date().toISOString()
    };
    setMessages(prev => [...prev, newUserMsg]);

    try {
      // Salvar mensagem do usuário
      await supabase.from('chat_messages').insert({
        barbershop_id: barbershopId,
        client_id: userId,
        sender_type: "client",
        message: userMessage,
        is_read: false,
        created_date: new Date().toISOString()
      });

      // Buscar contexto da barbearia
      const { data: barbershops, error: bsError } = await supabase.from('barbershops').select('*').eq('id', barbershopId).limit(1);
      if (bsError) throw bsError;
      const barbershop = barbershops?.[0];

      const { data: services, error: servicesError } = await supabase.from('services').select('*').eq('barbershop_id', barbershopId).eq('is_active', true);
      if (servicesError) throw servicesError;

      const { data: barbers, error: barbersError } = await supabase.from('barbers').select('*').eq('barbershop_id', barbershopId).eq('is_active', true);
      if (barbersError) throw barbersError;

      // Gerar resposta com IA
      const response = await InvokeLLM({
        prompt: `Você é um assistente virtual da barbearia "${barbershop.name}".\n\nINFORMAÇÕES DA BARBEARIA:\n- Nome: ${barbershop.name}\n- Endereço: ${barbershop.address || "Não informado"}\n- Telefone: ${barbershop.phone || "Não informado"}\n- Horário: ${barbershop.opening_hours ? JSON.stringify(barbershop.opening_hours) : "9h às 20h de segunda a sábado"}\n\nSERVIÇOS DISPONÍVEIS:\n${services.map(s => `- ${s.name}: R$ ${s.price?.toFixed(2)} (${s.duration} min)`).join('\n')}\n\nBARBEIROS:\n${barbers.map(b => `- ${b.name}${b.specialties ? ` (${b.specialties.join(', ')})` : ''}`).join('\n')}\n\nCLIENTE: ${userName}\n\nMENSAGEM DO CLIENTE: "${userMessage}"\n\nResponda de forma amigável, profissional e útil. Se o cliente perguntar sobre:\n- Agendamento: Explique que pode agendar pelo site/app\n- Preços: Informe os valores dos serviços\n- Horários: Informe o horário de funcionamento\n- Localização: Informe o endereço\n- Serviços: Descreva o que oferecemos\n- Barbeiros: Mencione os profissionais\n\nSeja conciso (máximo 3-4 frases) e sempre termine oferecendo ajuda adicional.`,
      });

      // Adicionar resposta da IA
      const aiMsg = {
        sender_type: "ai",
        message: response,
        created_date: new Date().toISOString()
      };
      setMessages(prev => [...prev, aiMsg]);

      // Salvar resposta da IA
      await supabase.from('chat_messages').insert({
        barbershop_id: barbershopId,
        client_id: userId,
        sender_type: "ai",
        message: response,
        is_read: false,
        created_date: new Date().toISOString()
      });

    } catch (error) {
      console.error("Erro ao enviar mensagem:", error);
      toast.error("Erro ao enviar mensagem. Tente novamente.");
      
      const errorMsg = {
        sender_type: "ai",
        message: "Desculpe, ocorreu um erro. Por favor, tente novamente ou entre em contato diretamente conosco.",
        created_date: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-110 z-50"
      >
        <MessageSquare className="w-6 h-6" />
      </button>
    );
  }

  return (
    <Card className="fixed bottom-6 right-6 w-96 h-[500px] shadow-2xl border-0 flex flex-col z-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white p-4 rounded-t-lg flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" />
          <div>
            <h3 className="font-semibold">Suporte IA</h3>
            <p className="text-xs opacity-90">Resposta em segundos</p>
          </div>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="hover:bg-white/20 rounded-full p-1 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
        {messages.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Sparkles className="w-12 h-12 mx-auto mb-3 text-purple-400" />
            <p className="text-sm">Olá! Como posso ajudar você hoje?</p>
            <p className="text-xs mt-2">Pergunte sobre serviços, horários, preços...</p>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.sender_type === "client" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 ${
                msg.sender_type === "client"
                  ? "bg-purple-500 text-white"
                  : "bg-white text-gray-800 shadow-sm"
              }`}
            >
              {msg.sender_type === "ai" && (
                <div className="flex items-center gap-1 mb-1">
                  <Sparkles className="w-3 h-3 text-purple-500" />
                  <span className="text-xs font-medium text-purple-600">IA</span>
                </div>
              )}
              <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white text-gray-800 rounded-lg px-4 py-2 shadow-sm">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
                <span className="text-sm">Pensando...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t bg-white rounded-b-lg">
        <div className="flex gap-2">
          <Input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Digite sua mensagem..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button
            onClick={sendMessage}
            disabled={!inputMessage.trim() || isLoading}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
}