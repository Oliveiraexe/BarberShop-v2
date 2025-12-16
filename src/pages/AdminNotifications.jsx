import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Bell,
  Mail,
  MessageSquare,
  Smartphone,
  Loader2,
  Save,
  CheckCircle,
  Clock,
  User,
  Scissors,
  TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function AdminNotifications() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [settings, setSettings] = useState({
    email_enabled: true,
    sms_enabled: false,
    whatsapp_enabled: false,
    push_enabled: false,
    client_booking_confirmation: true,
    client_reminder_24h: true,
    client_reminder_3h: true,
    client_payment_status: true,
    client_cancellation: true,
    client_loyalty_points: true,
    barber_new_booking: true,
    barber_cancellation: true,
    barber_reminder_1h: true,
    admin_new_booking: true,
    admin_cancellation: true
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      const barbershops = await base44.entities.Barbershop.filter({ owner_id: currentUser.id });
      if (barbershops.length > 0) {
        setBarbershop(barbershops[0]);
      }
    } catch (error) {
      base44.auth.redirectToLogin();
    }
  };

  const { data: notificationSettings, isLoading } = useQuery({
    queryKey: ["notificationSettings", barbershop?.id],
    queryFn: async () => {
      const result = await base44.entities.NotificationSettings.filter({ barbershop_id: barbershop.id });
      if (result.length > 0) {
        setSettings(result[0]);
        return result[0];
      }
      return null;
    },
    enabled: !!barbershop?.id,
  });

  const { data: logs = [] } = useQuery({
    queryKey: ["notificationLogs", barbershop?.id],
    queryFn: () => base44.entities.NotificationLog.filter({ barbershop_id: barbershop.id }, "-created_date", 50),
    enabled: !!barbershop?.id,
  });

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (notificationSettings) {
        return base44.entities.NotificationSettings.update(notificationSettings.id, data);
      } else {
        return base44.entities.NotificationSettings.create({ ...data, barbershop_id: barbershop.id });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["notificationSettings"]);
      toast.success("Configurações salvas!");
    },
    onError: () => toast.error("Erro ao salvar configurações"),
  });

  const handleSave = () => {
    saveMutation.mutate(settings);
  };

  const stats = {
    total: logs.length,
    sent: logs.filter(l => l.status === "sent").length,
    failed: logs.filter(l => l.status === "failed").length,
    pending: logs.filter(l => l.status === "pending").length
  };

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
          <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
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
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-[#0A0A0B]">Notificações</h1>
              <p className="text-gray-500 mt-1">Configure alertas automáticos para clientes e equipe</p>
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

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Alert Info */}
        <Card className="p-6 mb-8 border-2 border-blue-200 bg-blue-50">
          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center flex-shrink-0">
              <Mail className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-blue-900 mb-2">📧 Sistema de Notificações Ativo</h3>
              <p className="text-blue-800 text-sm mb-3">
                <strong>Email:</strong> Funcionando normalmente - emails são enviados automaticamente quando ativados. <br/>
                <strong>SMS/WhatsApp/Push:</strong> Serão liberados em breve com integração direta.
              </p>
              <div className="bg-white rounded-lg p-3 text-sm text-gray-700">
                <p className="font-semibold mb-1">✅ Configuração Rápida (3 passos):</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Ative o canal <strong>E-mail</strong> na aba "Canais"</li>
                  <li>Configure quais alertas enviar nas abas "Cliente" e "Barbeiro"</li>
                  <li>Clique em <strong>Salvar</strong> - pronto! Seus clientes receberão notificações automaticamente</li>
                </ol>
              </div>
            </div>
          </div>
        </Card>

        <Tabs defaultValue="channels">
          <TabsList className="mb-6">
            <TabsTrigger value="channels">Canais</TabsTrigger>
            <TabsTrigger value="client">Cliente</TabsTrigger>
            <TabsTrigger value="barber">Barbeiro</TabsTrigger>
            <TabsTrigger value="logs">Histórico ({logs.length})</TabsTrigger>
          </TabsList>

          {/* Channels */}
          <TabsContent value="channels">
            <div className="grid sm:grid-cols-2 gap-6">
              {/* Email */}
              <Card className="p-6 border-0 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">E-mail</h3>
                      <Switch
                        checked={settings.email_enabled}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, email_enabled: checked }))}
                      />
                    </div>
                    <p className="text-sm text-gray-500">
                      Envie notificações por e-mail automaticamente
                    </p>
                    <Badge className="mt-2 bg-green-100 text-green-700 border-0">Disponível</Badge>
                  </div>
                </div>
              </Card>

              {/* SMS */}
              <Card className="p-6 border-0 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
                    <MessageSquare className="w-6 h-6 text-purple-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">SMS</h3>
                      <Switch
                        checked={settings.sms_enabled}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, sms_enabled: checked }))}
                        disabled
                      />
                    </div>
                    <p className="text-sm text-gray-500">
                      Mensagens de texto para lembretes rápidos
                    </p>
                    <Badge className="mt-2" variant="secondary">Em breve</Badge>
                  </div>
                </div>
              </Card>

              {/* WhatsApp */}
              <Card className="p-6 border-0 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
                    <MessageSquare className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">WhatsApp</h3>
                      <Switch
                        checked={settings.whatsapp_enabled}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, whatsapp_enabled: checked }))}
                        disabled
                      />
                    </div>
                    <p className="text-sm text-gray-500">
                      Notificações via WhatsApp Business
                    </p>
                    <Badge className="mt-2" variant="secondary">Em breve</Badge>
                  </div>
                </div>
              </Card>

              {/* Push */}
              <Card className="p-6 border-0 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center flex-shrink-0">
                    <Smartphone className="w-6 h-6 text-orange-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">Push</h3>
                      <Switch
                        checked={settings.push_enabled}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, push_enabled: checked }))}
                        disabled
                      />
                    </div>
                    <p className="text-sm text-gray-500">
                      Notificações push no navegador
                    </p>
                    <Badge className="mt-2" variant="secondary">Em breve</Badge>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Client Notifications */}
          <TabsContent value="client">
            <Card className="p-6 border-0 shadow-sm">
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <User className="w-5 h-5 text-[#C9A227]" />
                    Notificações para Clientes
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Confirmação de Agendamento</Label>
                        <p className="text-sm text-gray-500">Enviado imediatamente após agendar</p>
                      </div>
                      <Switch
                        checked={settings.client_booking_confirmation}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, client_booking_confirmation: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Lembrete 24h Antes</Label>
                        <p className="text-sm text-gray-500">Enviado 1 dia antes do horário</p>
                      </div>
                      <Switch
                        checked={settings.client_reminder_24h}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, client_reminder_24h: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Lembrete 3h Antes</Label>
                        <p className="text-sm text-gray-500">Enviado 3 horas antes do horário</p>
                      </div>
                      <Switch
                        checked={settings.client_reminder_3h}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, client_reminder_3h: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Status de Pagamento</Label>
                        <p className="text-sm text-gray-500">Confirmação de pagamento recebido</p>
                      </div>
                      <Switch
                        checked={settings.client_payment_status}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, client_payment_status: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Cancelamento</Label>
                        <p className="text-sm text-gray-500">Confirmação de cancelamento</p>
                      </div>
                      <Switch
                        checked={settings.client_cancellation}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, client_cancellation: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Pontos de Fidelidade</Label>
                        <p className="text-sm text-gray-500">Notificar sobre pontos ganhos</p>
                      </div>
                      <Switch
                        checked={settings.client_loyalty_points}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, client_loyalty_points: checked }))}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* Barber Notifications */}
          <TabsContent value="barber">
            <Card className="p-6 border-0 shadow-sm">
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <Scissors className="w-5 h-5 text-[#C9A227]" />
                    Notificações para Barbeiros
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Novo Agendamento</Label>
                        <p className="text-sm text-gray-500">Avisar quando receber novo agendamento</p>
                      </div>
                      <Switch
                        checked={settings.barber_new_booking}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, barber_new_booking: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Cancelamento</Label>
                        <p className="text-sm text-gray-500">Avisar quando agendamento for cancelado</p>
                      </div>
                      <Switch
                        checked={settings.barber_cancellation}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, barber_cancellation: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Lembrete 1h Antes</Label>
                        <p className="text-sm text-gray-500">Lembrete do próximo atendimento</p>
                      </div>
                      <Switch
                        checked={settings.barber_reminder_1h}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, barber_reminder_1h: checked }))}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t">
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <Bell className="w-5 h-5 text-[#C9A227]" />
                    Notificações para Admin
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Novo Agendamento</Label>
                        <p className="text-sm text-gray-500">Receber todos os novos agendamentos</p>
                      </div>
                      <Switch
                        checked={settings.admin_new_booking}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, admin_new_booking: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <Label>Cancelamento</Label>
                        <p className="text-sm text-gray-500">Avisar sobre cancelamentos</p>
                      </div>
                      <Switch
                        checked={settings.admin_cancellation}
                        onCheckedChange={(checked) => setSettings(prev => ({ ...prev, admin_cancellation: checked }))}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* Logs */}
          <TabsContent value="logs">
            <div className="grid sm:grid-cols-4 gap-4 mb-6">
              <Card className="p-4 border-0 shadow-sm">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-8 h-8 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-500">Total</p>
                    <p className="text-2xl font-bold">{stats.total}</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4 border-0 shadow-sm">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                  <div>
                    <p className="text-sm text-gray-500">Enviadas</p>
                    <p className="text-2xl font-bold">{stats.sent}</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4 border-0 shadow-sm">
                <div className="flex items-center gap-3">
                  <Clock className="w-8 h-8 text-yellow-600" />
                  <div>
                    <p className="text-sm text-gray-500">Pendentes</p>
                    <p className="text-2xl font-bold">{stats.pending}</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4 border-0 shadow-sm">
                <div className="flex items-center gap-3">
                  <Bell className="w-8 h-8 text-red-600" />
                  <div>
                    <p className="text-sm text-gray-500">Falhas</p>
                    <p className="text-2xl font-bold">{stats.failed}</p>
                  </div>
                </div>
              </Card>
            </div>

            <Card className="border-0 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Canal</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Destinatário</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {format(new Date(log.created_date), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {log.notification_type?.replace(/_/g, " ")}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="secondary">{log.channel}</Badge>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {log.recipient_email || log.recipient_phone || "-"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={
                            log.status === "sent" ? "bg-green-100 text-green-700 border-0" :
                            log.status === "failed" ? "bg-red-100 text-red-700 border-0" :
                            "bg-yellow-100 text-yellow-700 border-0"
                          }>
                            {log.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {logs.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    <Bell className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>Nenhuma notificação enviada ainda</p>
                  </div>
                )}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}