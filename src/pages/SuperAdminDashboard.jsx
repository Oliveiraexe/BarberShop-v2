import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Loader2,
  Building2,
  Users,
  TrendingUp,
  DollarSign,
  Shield,
  Search,
  Eye,
  Trash2,
  Ban,
  CheckCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function SuperAdminDashboard() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteDialog, setDeleteDialog] = useState({ open: false, barbershop: null });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      
      // Verificar se é super admin
      if (!currentUser.is_super_admin) {
        toast.error("Acesso negado - área restrita");
        window.location.href = createPageUrl("Home");
        return;
      }
      
      setUser(currentUser);
    } catch (error) {
      base44.auth.redirectToLogin();
    }
  };

  const { data: barbershops = [], isLoading } = useQuery({
    queryKey: ["allBarbershops"],
    queryFn: () => base44.entities.Barbershop.list("-created_date"),
    enabled: !!user,
  });

  const { data: users = [] } = useQuery({
    queryKey: ["allUsers"],
    queryFn: () => base44.entities.User.list(),
    enabled: !!user,
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["allAppointments"],
    queryFn: () => base44.entities.Appointment.list("-created_date", 100),
    enabled: !!user,
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, is_active }) => 
      base44.entities.Barbershop.update(id, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries(["allBarbershops"]);
      toast.success("Status atualizado!");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Barbershop.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["allBarbershops"]);
      toast.success("Barbearia excluída!");
      setDeleteDialog({ open: false, barbershop: null });
    },
  });

  const filteredBarbershops = barbershops.filter(b =>
    b.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.city?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stats = [
    {
      icon: Building2,
      label: "Total Barbearias",
      value: barbershops.length,
      color: "text-blue-600",
      bg: "bg-blue-100"
    },
    {
      icon: Users,
      label: "Total Usuários",
      value: users.length,
      color: "text-green-600",
      bg: "bg-green-100"
    },
    {
      icon: TrendingUp,
      label: "Agendamentos",
      value: appointments.length,
      color: "text-purple-600",
      bg: "bg-purple-100"
    },
    {
      icon: DollarSign,
      label: "Barbearias Ativas",
      value: barbershops.filter(b => b.is_active).length,
      color: "text-[#C9A227]",
      bg: "bg-[#C9A227]/10"
    }
  ];

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="bg-[#0A0A0B] border-b border-[#2A2A2B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Super Admin</h1>
              <p className="text-gray-400 text-sm">Painel de controle geral do sistema</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, idx) => (
            <Card key={idx} className="p-6 border-0 shadow-sm">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Barbershops Table */}
        <Card className="border-0 shadow-sm">
          <div className="p-6 border-b">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Todas as Barbearias</h2>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Buscar barbearia..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cidade</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data Criação</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" />
                    </TableCell>
                  </TableRow>
                ) : filteredBarbershops.length > 0 ? (
                  filteredBarbershops.map((barbershop) => (
                    <TableRow key={barbershop.id}>
                      <TableCell className="font-medium">{barbershop.name}</TableCell>
                      <TableCell>{barbershop.city || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={
                          barbershop.subscription_plan === "pro" ? "default" :
                          barbershop.subscription_plan === "basic" ? "secondary" :
                          "outline"
                        }>
                          {barbershop.subscription_plan || "free"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {barbershop.is_active ? (
                          <Badge className="bg-green-100 text-green-800">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Ativa
                          </Badge>
                        ) : (
                          <Badge className="bg-red-100 text-red-800">
                            <Ban className="w-3 h-3 mr-1" />
                            Inativa
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {format(new Date(barbershop.created_date), "dd/MM/yyyy", { locale: ptBR })}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link to={createPageUrl(`BarbershopDetails?id=${barbershop.id}`)}>
                            <Button variant="ghost" size="icon" className="text-blue-600">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={barbershop.is_active ? "text-orange-600" : "text-green-600"}
                            onClick={() => toggleStatusMutation.mutate({
                              id: barbershop.id,
                              is_active: !barbershop.is_active
                            })}
                          >
                            {barbershop.is_active ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-600"
                            onClick={() => setDeleteDialog({ open: true, barbershop })}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      Nenhuma barbearia encontrada
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialog.open} onOpenChange={(open) => !open && setDeleteDialog({ open: false, barbershop: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Barbearia</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir <strong>{deleteDialog.barbershop?.name}</strong>?
              Esta ação não pode ser desfeita e todos os dados relacionados serão perdidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(deleteDialog.barbershop.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}