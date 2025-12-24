import React, { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import { InvokeLLM } from "@/api/integrations";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Package, 
  Sparkles, 
  TrendingDown,
  AlertTriangle,
  Plus,
  Edit,
  Trash2,
  Loader2,
  ShoppingBag,
  DollarSign,
  BarChart3
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { hasFeature } from "@/components/utils/PlanFeatures";

export default function AdminProducts() {
  const [user, setUser] = useState(null);
  const [barbershop, setBarbershop] = useState(null);
  const [showDialog, setShowDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiInsights, setAiInsights] = useState(null);
  const queryClient = useQueryClient();

  const [productForm, setProductForm] = useState({
    name: "",
    description: "",
    category: "pomada",
    price: "",
    cost: "",
    stock_quantity: "",
    min_stock: "5",
    image_url: ""
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !currentUser) {
        window.location.href = '/login';
        return;
      }
      setUser(currentUser);

      const { data: shops, error: shopsError } = await supabase
        .from('barbershops')
        .select('*')
        .eq('owner_id', currentUser.id)
        .eq('is_active', true);
      if (shopsError) throw shopsError;
      if (shops && shops.length > 0) setBarbershop(shops[0]);
    } catch (error) {
      window.location.href = `/login?next=${window.location.pathname}`;
    }
  };

  const { data: products = [] } = useQuery({
    queryKey: ["products", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop,
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", barbershop?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('barbershop_id', barbershop.id)
        .eq('status', 'completed');
      if (error) throw error;
      return data || [];
    },
    enabled: !!barbershop,
  });

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (editingProduct) {
        const { data: updated, error } = await supabase
          .from('products')
          .update(data)
          .eq('id', editingProduct.id)
          .select()
          .single();
        if (error) throw error;
        return updated;
      }
      const { data: created, error } = await supabase
        .from('products')
        .insert({ ...data, barbershop_id: barbershop.id })
        .select()
        .single();
      if (error) throw error;
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setShowDialog(false);
      setEditingProduct(null);
      toast.success(editingProduct ? "Produto atualizado!" : "Produto criado!");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Produto excluído!");
    },
  });

  const analyzeInventory = async () => {
    if (!hasFeature(barbershop.subscription_plan, "ai_insights")) {
      toast.error("Upgrade para o plano PRO para análise de estoque com IA");
      return;
    }

    setIsAnalyzing(true);
    const loadingToast = toast.loading("🤖 IA analisando estoque e demanda...");

    try {
      const productStats = products.map(p => ({
        name: p.name,
        category: p.category,
        stock: p.stock_quantity,
        min_stock: p.min_stock,
        sales: p.sales_count || 0,
        price: p.price,
        cost: p.cost
      }));

      const response = await InvokeLLM({
        prompt: `Analise o estoque e gere insights acionáveis:

PRODUTOS:
${JSON.stringify(productStats, null, 2)}

CONTEXTO:
- Agendamentos mensais: ${appointments.length}
- Total de produtos: ${products.length}

Forneça:
1. PREVISÃO DE DEMANDA: Quais produtos precisam de reposição urgente
2. PRODUTOS EM RISCO: Itens com estoque baixo
3. OPORTUNIDADES DE VENDA: Produtos para promover
4. SUGESTÕES DE PROMOÇÃO: Crie 2-3 promoções específicas para produtos
5. MARKETING: Redija 2 posts de redes sociais para produtos
6. OTIMIZAÇÃO: Sugestões para melhorar margem de lucro

Seja específico, prático e orientado a ação!`,
      });

      setAiInsights(response);
      toast.success("✅ Análise concluída!", { id: loadingToast });
    } catch (error) {
      toast.error("Erro ao analisar estoque", { id: loadingToast });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateProductDescription = async (productName) => {
    setIsAnalyzing(true);
    const loadingToast = toast.loading("🤖 IA criando descrição...");

    try {
      const response = await InvokeLLM({
        prompt: `Crie uma descrição profissional e persuasiva para o produto de barbearia: "${productName}"

A descrição deve:
- Ter 2-3 frases
- Destacar benefícios principais
- Ser profissional e atrativa
- Incentivar a compra

Retorne apenas a descrição, sem formatação extra.`,
      });

      setProductForm(prev => ({ ...prev, description: response }));
      toast.success("✅ Descrição gerada!", { id: loadingToast });
    } catch (error) {
      toast.error("Erro ao gerar descrição", { id: loadingToast });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name || "",
      description: product.description || "",
      category: product.category || "pomada",
      price: product.price?.toString() || "",
      cost: product.cost?.toString() || "",
      stock_quantity: product.stock_quantity?.toString() || "",
      min_stock: product.min_stock?.toString() || "5",
      image_url: product.image_url || ""
    });
    setShowDialog(true);
  };

  const handleSave = () => {
    if (!productForm.name || !productForm.price) {
      toast.error("Preencha nome e preço");
      return;
    }

    saveMutation.mutate({
      name: productForm.name,
      description: productForm.description,
      category: productForm.category,
      price: parseFloat(productForm.price),
      cost: parseFloat(productForm.cost) || 0,
      stock_quantity: parseInt(productForm.stock_quantity) || 0,
      min_stock: parseInt(productForm.min_stock) || 5,
      image_url: productForm.image_url,
      is_active: true
    });
  };

  const lowStockProducts = products.filter(p => p.stock_quantity <= p.min_stock);
  const totalValue = products.reduce((sum, p) => sum + (p.stock_quantity * p.cost), 0);
  const totalRevenue = products.reduce((sum, p) => sum + (p.sales_count * p.price), 0);

  if (!barbershop) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#C9A227]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
                Gerenciar Produtos
              </h1>
              <p className="text-gray-500 text-sm sm:text-base">
                Estoque e vendas de produtos
              </p>
            </div>
          </div>
          <Button
            onClick={() => {
              setEditingProduct(null);
              setProductForm({
                name: "",
                description: "",
                category: "pomada",
                price: "",
                cost: "",
                stock_quantity: "",
                min_stock: "5",
                image_url: ""
              });
              setShowDialog(true);
            }}
            className="bg-[#C9A227] hover:bg-[#E8D48A] text-[#0A0A0B]"
          >
            <Plus className="w-4 h-4 mr-2" />
            Novo Produto
          </Button>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-4 gap-4 mb-8">
          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{products.length}</p>
                <p className="text-sm text-gray-500">Produtos</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{lowStockProducts.length}</p>
                <p className="text-sm text-gray-500">Estoque Baixo</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xl font-bold">R$ {totalValue.toFixed(0)}</p>
                <p className="text-sm text-gray-500">Valor Estoque</p>
              </div>
            </div>
          </Card>

          <Card className="p-4 border-0 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xl font-bold">R$ {totalRevenue.toFixed(0)}</p>
                <p className="text-sm text-gray-500">Receita Total</p>
              </div>
            </div>
          </Card>
        </div>

        {/* AI Analysis */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Sparkles className="w-6 h-6 text-purple-600" />
              <div>
                <h2 className="text-xl font-bold">Análise Inteligente de Estoque</h2>
                <p className="text-sm text-gray-500">IA para prever demanda e otimizar vendas</p>
              </div>
            </div>
            <Button
              onClick={analyzeInventory}
              disabled={isAnalyzing}
              className="bg-gradient-to-r from-purple-500 to-pink-500"
            >
              {isAnalyzing ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" />Analisando...</>
              ) : (
                <><Sparkles className="w-4 h-4 mr-2" />Analisar com IA</>
              )}
            </Button>
          </div>

          {aiInsights && (
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 whitespace-pre-wrap text-sm">
              {aiInsights}
            </div>
          )}
        </Card>

        {/* Products List */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product) => (
            <Card key={product.id} className="p-4 border-0 shadow-sm hover:shadow-md transition-shadow">
              {product.image_url && (
                <div className="w-full h-32 rounded-lg overflow-hidden mb-3 bg-gray-100">
                  <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h3 className="font-semibold">{product.name}</h3>
                  <p className="text-xs text-gray-500">{product.category}</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" onClick={() => handleEdit(product)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(product.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>

              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{product.description}</p>

              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-lg font-bold text-[#C9A227]">R$ {product.price?.toFixed(2)}</p>
                  <p className="text-xs text-gray-500">Custo: R$ {product.cost?.toFixed(2)}</p>
                </div>
                <Badge className={
                  product.stock_quantity <= product.min_stock
                    ? "bg-red-100 text-red-800"
                    : "bg-green-100 text-green-800"
                }>
                  Estoque: {product.stock_quantity}
                </Badge>
              </div>

              <div className="text-xs text-gray-500">
                Vendas: {product.sales_count || 0}
              </div>
            </Card>
          ))}
        </div>

        {/* Product Dialog */}
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingProduct ? "Editar" : "Novo"} Produto</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Nome *</label>
                  <Input
                    value={productForm.name}
                    onChange={(e) => setProductForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Nome do produto"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Categoria</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full border rounded-md px-3 py-2 text-sm"
                  >
                    <option value="pomada">Pomada</option>
                    <option value="shampoo">Shampoo</option>
                    <option value="oleo_barba">Óleo de Barba</option>
                    <option value="cera">Cera</option>
                    <option value="kit">Kit</option>
                    <option value="acessorio">Acessório</option>
                    <option value="outro">Outro</option>
                  </select>
                </div>
              </div>

              <div className="relative">
                <label className="text-sm font-medium">Descrição</label>
                <div className="flex gap-2 mt-1">
                  <Input
                    value={productForm.description}
                    onChange={(e) => setProductForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Descrição do produto"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => generateProductDescription(productForm.name)}
                    disabled={!productForm.name || isAnalyzing}
                    className="bg-purple-500 hover:bg-purple-600"
                  >
                    <Sparkles className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium">Preço *</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={productForm.price}
                    onChange={(e) => setProductForm(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Custo</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={productForm.cost}
                    onChange={(e) => setProductForm(prev => ({ ...prev, cost: e.target.value }))}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Estoque</label>
                  <Input
                    type="number"
                    value={productForm.stock_quantity}
                    onChange={(e) => setProductForm(prev => ({ ...prev, stock_quantity: e.target.value }))}
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">URL da Imagem</label>
                <Input
                  value={productForm.image_url}
                  onChange={(e) => setProductForm(prev => ({ ...prev, image_url: e.target.value }))}
                  placeholder="https://..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowDialog(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleSave} disabled={saveMutation.isPending}>
                  {saveMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  Salvar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}