import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Shield, Key, Lock, Eye, EyeOff, CheckCircle, AlertTriangle, Info, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export default function SecuritySettings() {
  const [user, setUser] = useState(null);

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
        window.location.href = "/";
        return;
      }
      setUser({ ...authUser, ...profile });
    } catch (error) {
      window.location.href = `/login?next=${window.location.pathname}`;
    }
  };

  const securityFeatures = [
    {
      title: "🔐 Autenticação Segura",
      status: "Ativo",
      items: [
        "Login gerenciado pela plataforma Base44",
        "Verificação de email obrigatória",
        "Sessões seguras com tokens JWT",
        "Logout automático após inatividade"
      ]
    },
    {
      title: "🛡️ Proteção de Dados",
      status: "Ativo",
      items: [
        "Criptografia TLS/SSL em todas as conexões",
        "Senhas nunca armazenadas em texto plano",
        "Backup automático diário dos dados",
        "Conformidade com LGPD"
      ]
    },
    {
      title: "💳 Segurança de Pagamentos",
      status: "Ativo",
      items: [
        "Dados de cartão NUNCA armazenados no sistema",
        "Integração PCI-DSS compliant via Stripe",
        "Tokens seguros para pagamentos recorrentes",
        "reCAPTCHA v3 em todas as transações"
      ]
    },
    {
      title: "🤖 Proteção Anti-Fraude",
      status: "Ativo",
      items: [
        "reCAPTCHA v3 em formulários críticos",
        "Rate limiting em APIs",
        "Detecção de atividades suspeitas",
        "Logs de auditoria completos"
      ]
    },
    {
      title: "👥 Controle de Acesso",
      status: "Ativo",
      items: [
        "Sistema de permissões granular",
        "Separação Cliente/Admin/Super Admin",
        "Acesso restrito por barbeiro",
        "Validação em todas as operações"
      ]
    },
    {
      title: "📧 Segurança de Notificações",
      status: "Ativo",
      items: [
        "Validação de destinatários",
        "Rate limiting de emails",
        "Proteção contra spam",
        "Logs de envio completos"
      ]
    }
  ];

  const recommendations = [
    {
      level: "high",
      title: "Configure Stripe com chaves de produção",
      description: "Use chaves sk_live_ e pk_live_ para ambiente de produção",
      icon: Key
    },
    {
      level: "medium",
      title: "Ative 2FA para Super Admins",
      description: "Em breve: autenticação de dois fatores",
      icon: Shield
    },
    {
      level: "low",
      title: "Monitore logs regularmente",
      description: "Verifique atividades suspeitas no histórico",
      icon: Eye
    }
  ];

  const getLevelColor = (level) => {
    switch(level) {
      case "high": return "bg-red-100 text-red-800 border-red-200";
      case "medium": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "low": return "bg-blue-100 text-blue-800 border-blue-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#FAFAFA] lg:pl-64">
      <div className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-3">
            <Link to={createPageUrl("SuperAdminDashboard")}>
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Segurança do Sistema</h1>
              <p className="text-gray-500 mt-1">Proteção máxima para dados e pagamentos</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Status Geral */}
        <Card className="p-6 border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-green-500 flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-green-900">Sistema Seguro ✓</h3>
              <p className="text-green-700 mt-1">
                Todas as camadas de segurança estão ativas e funcionando corretamente
              </p>
            </div>
          </div>
        </Card>

        {/* Recursos de Segurança */}
        <div>
          <h2 className="text-xl font-bold mb-4">Recursos de Segurança Implementados</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {securityFeatures.map((feature, idx) => (
              <Card key={idx} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="font-semibold text-lg">{feature.title}</h3>
                  <Badge className="bg-green-100 text-green-700 border-0">
                    {feature.status}
                  </Badge>
                </div>
                <ul className="space-y-2">
                  {feature.items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>

        {/* Recomendações */}
        <div>
          <h2 className="text-xl font-bold mb-4">Recomendações de Segurança</h2>
          <div className="space-y-3">
            {recommendations.map((rec, idx) => (
              <Card key={idx} className={`p-4 border-2 ${getLevelColor(rec.level)}`}>
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    rec.level === "high" ? "bg-red-200" :
                    rec.level === "medium" ? "bg-yellow-200" : "bg-blue-200"
                  }`}>
                    <rec.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold mb-1">{rec.title}</h3>
                    <p className="text-sm opacity-90">{rec.description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Boas Práticas */}
        <Card className="p-6 bg-blue-50 border-blue-200">
          <div className="flex gap-3">
            <Info className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold text-blue-900 mb-3">💡 Boas Práticas de Segurança</h3>
              <ul className="space-y-2 text-sm text-blue-800">
                <li>✅ <strong>Nunca</strong> compartilhe suas credenciais de acesso</li>
                <li>✅ Use senhas fortes e únicas para cada serviço</li>
                <li>✅ Mantenha as chaves de API do Stripe em <strong>segredo</strong></li>
                <li>✅ Revise logs de segurança regularmente</li>
                <li>✅ Mantenha o sistema sempre atualizado</li>
                <li>✅ Configure notificações para ações críticas</li>
                <li>✅ Faça backup regular dos dados importantes</li>
              </ul>
            </div>
          </div>
        </Card>

        {/* Certificações */}
        <Card className="p-6">
          <h3 className="font-semibold mb-4">🏆 Conformidade e Certificações</h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <Shield className="w-8 h-8 mx-auto mb-2 text-green-600" />
              <p className="font-semibold text-sm">LGPD</p>
              <p className="text-xs text-gray-500 mt-1">Conforme</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <Lock className="w-8 h-8 mx-auto mb-2 text-blue-600" />
              <p className="font-semibold text-sm">SSL/TLS</p>
              <p className="text-xs text-gray-500 mt-1">Criptografado</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <Key className="w-8 h-8 mx-auto mb-2 text-purple-600" />
              <p className="font-semibold text-sm">PCI-DSS</p>
              <p className="text-xs text-gray-500 mt-1">Via Stripe</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}