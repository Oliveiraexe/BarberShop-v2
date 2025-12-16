import React, { useState } from "react";
import { Database, Code, Server, Key, Shield, ArrowRight, CheckCircle, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function MigracaoSupabase() {
  const [activeTab, setActiveTab] = useState("apis");

  const apiSections = [
    {
      category: "🔐 Autenticação (base44.auth)",
      description: "APIs para gerenciar autenticação de usuários",
      apis: [
        {
          name: "base44.auth.me()",
          usage: "await base44.auth.me()",
          description: "Retorna os dados do usuário logado",
          returns: "User { id, email, full_name, role, is_super_admin, can_create_barbershop, ... }",
          supabase: "const { data: { user }, error } = await supabase.auth.getUser()\nawait supabase.from('users').select('*').eq('id', user.id).single()",
          files: ["Layout.js", "Home.js", "Profile.js", "CreateBarbershop.js", "AdminDashboard.js"],
          notes: "Lança erro se não estiver autenticado. Use try/catch."
        },
        {
          name: "base44.auth.updateMe(data)",
          usage: "await base44.auth.updateMe({ full_name: 'João Silva', phone: '11999999999' })",
          description: "Atualiza dados do usuário logado",
          params: "data: object - Campos a atualizar (não pode alterar email, role)",
          supabase: "const { data: { user } } = await supabase.auth.getUser()\nawait supabase.from('users').update(data).eq('id', user.id)",
          files: ["Profile.js", "CreateBarbershop.js"],
          notes: "NÃO pode alterar campos built-in: id, email, role"
        },
        {
          name: "base44.auth.logout(redirectUrl?)",
          usage: "await base44.auth.logout()\nawait base44.auth.logout('/home')",
          description: "Faz logout do usuário e redireciona",
          params: "redirectUrl: string (opcional) - URL para redirecionar após logout",
          supabase: "await supabase.auth.signOut()\nwindow.location.href = redirectUrl || '/'",
          files: ["Layout.js"],
          notes: "Limpa sessão e recarrega a página"
        },
        {
          name: "base44.auth.redirectToLogin(nextUrl?)",
          usage: "base44.auth.redirectToLogin()\nbase44.auth.redirectToLogin('/dashboard')",
          description: "Redireciona para página de login",
          params: "nextUrl: string (opcional) - URL de retorno após login",
          supabase: "window.location.href = `/login?next=${nextUrl || window.location.pathname}`",
          files: ["Booking.js", "AdminDashboard.js"],
          notes: "Usuário retorna para nextUrl após login"
        },
        {
          name: "base44.auth.isAuthenticated()",
          usage: "const isAuth = await base44.auth.isAuthenticated()",
          description: "Verifica se usuário está autenticado",
          returns: "boolean",
          supabase: "const { data: { session } } = await supabase.auth.getSession()\nreturn !!session",
          files: ["várias páginas"],
          notes: "Não lança erro, apenas retorna true/false"
        }
      ]
    },
    {
      category: "📊 Entidades - CRUD (base44.entities)",
      description: "APIs para manipular dados das tabelas do banco",
      apis: [
        {
          name: "base44.entities.{Entity}.list(sort?, limit?)",
          usage: "await base44.entities.Barbershop.list()\nawait base44.entities.Appointment.list('-created_date', 50)",
          description: "Lista todos os registros de uma entidade",
          params: "sort: string (opcional) - Campo para ordenar (use '-' para DESC)\nlimit: number (opcional) - Limite de resultados",
          returns: "Array de objetos da entidade",
          supabase: "let query = supabase.from('barbershops').select('*')\nif (sort) query = query.order(sort.replace('-', ''), { ascending: !sort.startsWith('-') })\nif (limit) query = query.limit(limit)\nconst { data, error } = await query",
          files: ["Home.js", "SuperAdminDashboard.js"],
          notes: "Retorna TODOS os registros (sem filtro)"
        },
        {
          name: "base44.entities.{Entity}.filter(query, sort?, limit?)",
          usage: "await base44.entities.Barbershop.filter({ owner_id: userId })\nawait base44.entities.Appointment.filter({ status: 'confirmed', date: '2024-01-15' }, '-time', 10)",
          description: "Filtra registros por condições",
          params: "query: object - Condições de filtro (AND lógico)\nsort: string (opcional)\nlimit: number (opcional)",
          returns: "Array de objetos filtrados",
          supabase: "let query = supabase.from('barbershops').select('*')\nObject.entries(filters).forEach(([key, value]) => {\n  query = query.eq(key, value)\n})\nif (sort) query = query.order(...)\nconst { data, error } = await query",
          files: ["Booking.js", "AdminCalendar.js", "MyAppointments.js"],
          notes: "Múltiplos filtros são combinados com AND"
        },
        {
          name: "base44.entities.{Entity}.create(data)",
          usage: "await base44.entities.Appointment.create({\n  barbershop_id: '123',\n  client_id: userId,\n  service_id: '456',\n  date: '2024-01-20',\n  time: '10:00'\n})",
          description: "Cria um novo registro",
          params: "data: object - Dados do novo registro",
          returns: "Objeto criado com id gerado",
          supabase: "const { data, error } = await supabase\n  .from('appointments')\n  .insert(data)\n  .select()\n  .single()",
          files: ["Booking.js", "AdminBarbers.js", "CreateBarbershop.js"],
          notes: "id, created_date, created_by são gerados automaticamente"
        },
        {
          name: "base44.entities.{Entity}.update(id, data)",
          usage: "await base44.entities.Appointment.update('appointment-id-123', {\n  status: 'completed'\n})",
          description: "Atualiza um registro existente",
          params: "id: string - ID do registro\ndata: object - Campos a atualizar",
          returns: "Objeto atualizado",
          supabase: "const { data, error } = await supabase\n  .from('appointments')\n  .update(data)\n  .eq('id', id)\n  .select()\n  .single()",
          files: ["AdminCalendar.js", "AdminBarbers.js", "AdminSettings.js"],
          notes: "updated_date é atualizado automaticamente"
        },
        {
          name: "base44.entities.{Entity}.delete(id)",
          usage: "await base44.entities.Barber.delete('barber-id-123')",
          description: "Deleta um registro",
          params: "id: string - ID do registro a deletar",
          returns: "void (sem retorno)",
          supabase: "const { error } = await supabase\n  .from('barbers')\n  .delete()\n  .eq('id', id)",
          files: ["AdminBarbers.js", "SuperAdminDashboard.js"],
          notes: "Operação irreversível! Use com cuidado."
        },
        {
          name: "base44.entities.{Entity}.bulkCreate(dataArray)",
          usage: "await base44.entities.Product.bulkCreate([\n  { name: 'Produto 1', price: 50 },\n  { name: 'Produto 2', price: 75 }\n])",
          description: "Cria múltiplos registros de uma vez",
          params: "dataArray: Array<object> - Array de dados",
          returns: "Array de objetos criados",
          supabase: "const { data, error } = await supabase\n  .from('products')\n  .insert(dataArray)\n  .select()",
          files: ["Usado para seed de dados"],
          notes: "Mais eficiente que criar um por um"
        },
        {
          name: "base44.entities.{Entity}.schema()",
          usage: "const schema = await base44.entities.Service.schema()",
          description: "Retorna o schema JSON da entidade",
          returns: "JSON Schema (sem campos built-in)",
          supabase: "// No Supabase, busque do information_schema\nconst { data } = await supabase\n  .rpc('get_table_schema', { table_name: 'services' })",
          files: ["Usado em formulários dinâmicos"],
          notes: "Útil para gerar forms automáticos"
        }
      ]
    },
    {
      category: "🤖 Integrações - IA (base44.integrations.Core)",
      description: "APIs para serviços externos e IA",
      apis: [
        {
          name: "base44.integrations.Core.InvokeLLM(params)",
          usage: "const response = await base44.integrations.Core.InvokeLLM({\n  prompt: 'Analise estas avaliações...',\n  add_context_from_internet: true,\n  response_json_schema: { type: 'object', properties: {...} },\n  file_urls: ['url1', 'url2']\n})",
          description: "Chama IA (LLM) para processar texto",
          params: "prompt: string - Prompt para a IA\nadd_context_from_internet: boolean - Buscar contexto online\nresponse_json_schema: object - Schema da resposta JSON\nfile_urls: array - URLs de arquivos anexos",
          returns: "string (texto) ou object (se json_schema especificado)",
          supabase: "// Migrar para OpenAI API diretamente\nconst response = await fetch('https://api.openai.com/v1/chat/completions', {\n  method: 'POST',\n  headers: {\n    'Authorization': `Bearer ${process.env.OPENAI_KEY}`,\n    'Content-Type': 'application/json'\n  },\n  body: JSON.stringify({\n    model: 'gpt-4',\n    messages: [{ role: 'user', content: prompt }],\n    response_format: jsonSchema ? { type: 'json_object' } : undefined\n  })\n})",
          files: ["AdminMarketing.js", "AdminReviewAnalysis.js", "AdminProducts.js", "AdminBarberInsights.js"],
          notes: "Usado para análise de sentimento, geração de conteúdo, insights"
        },
        {
          name: "base44.integrations.Core.GenerateImage(params)",
          usage: "const result = await base44.integrations.Core.GenerateImage({\n  prompt: 'Logo de barbearia moderna',\n  existing_image_urls: ['url-referencia']\n})",
          description: "Gera imagens com IA",
          params: "prompt: string - Descrição da imagem\nexisting_image_urls: array - Imagens de referência",
          returns: "{ url: string } - URL da imagem gerada",
          supabase: "// Migrar para DALL-E ou Stable Diffusion\nconst response = await fetch('https://api.openai.com/v1/images/generations', {\n  method: 'POST',\n  headers: { 'Authorization': `Bearer ${process.env.OPENAI_KEY}` },\n  body: JSON.stringify({\n    model: 'dall-e-3',\n    prompt: prompt,\n    n: 1,\n    size: '1024x1024'\n  })\n})\nconst { data } = await response.json()\nreturn { url: data[0].url }",
          files: ["CreateBarbershop.js"],
          notes: "Leva 5-10 segundos. Mostre loader."
        },
        {
          name: "base44.integrations.Core.UploadFile(params)",
          usage: "const { file_url } = await base44.integrations.Core.UploadFile({\n  file: fileObject\n})",
          description: "Faz upload de arquivo",
          params: "file: File - Objeto File do navegador",
          returns: "{ file_url: string } - URL pública do arquivo",
          supabase: "const fileName = `${Date.now()}_${file.name}`\nconst { data, error } = await supabase.storage\n  .from('public-files')\n  .upload(fileName, file)\n\nconst { data: { publicUrl } } = supabase.storage\n  .from('public-files')\n  .getPublicUrl(fileName)\n\nreturn { file_url: publicUrl }",
          files: ["AdminSettings.js", "CreateBarbershop.js", "AdminBarbers.js"],
          notes: "Suporta imagens, PDFs, etc. Max 5MB."
        },
        {
          name: "base44.integrations.Core.SendEmail(params)",
          usage: "await base44.integrations.Core.SendEmail({\n  to: 'cliente@email.com',\n  subject: 'Confirmação de Agendamento',\n  body: 'Seu agendamento foi confirmado!',\n  from_name: 'Barbearia Premium'\n})",
          description: "Envia email",
          params: "to: string - Email destino\nsubject: string - Assunto\nbody: string - Corpo do email (HTML ou texto)\nfrom_name: string - Nome do remetente",
          supabase: "// Migrar para Resend, SendGrid ou Mailgun\nawait fetch('https://api.resend.com/emails', {\n  method: 'POST',\n  headers: {\n    'Authorization': `Bearer ${process.env.RESEND_KEY}`,\n    'Content-Type': 'application/json'\n  },\n  body: JSON.stringify({\n    from: `${from_name} <noreply@yourdomain.com>`,\n    to: [to],\n    subject: subject,\n    html: body\n  })\n})",
          files: ["Sistema de notificações"],
          notes: "Usado para confirmações, lembretes, etc"
        },
        {
          name: "base44.integrations.Core.ExtractDataFromUploadedFile(params)",
          usage: "const result = await base44.integrations.Core.ExtractDataFromUploadedFile({\n  file_url: 'url-do-arquivo',\n  json_schema: { type: 'array', items: { type: 'object', properties: {...} } }\n})",
          description: "Extrai dados estruturados de arquivo (CSV, PDF, imagem)",
          params: "file_url: string - URL do arquivo\njson_schema: object - Schema do JSON a extrair",
          returns: "{ status: 'success'|'error', output: array|object, details: string }",
          supabase: "// Migrar para GPT-4 Vision + CSV Parser\n// Para CSV: usar bibliotecas como Papa Parse\n// Para PDF/Imagens: usar GPT-4 Vision API",
          files: ["Importação de dados"],
          notes: "Útil para importar planilhas"
        }
      ]
    }
  ];

  const migrationSteps = [
    {
      step: 1,
      title: "Configurar Projeto Supabase",
      description: "Criar projeto e configurar variáveis de ambiente",
      code: `// 1. Criar projeto em https://supabase.com
// 2. Instalar SDK
npm install @supabase/supabase-js

// 3. Criar arquivo .env.local
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc... (server-side apenas)

// 4. Criar cliente Supabase (src/lib/supabase.js)
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)`,
      important: "NUNCA exponha o SERVICE_ROLE_KEY no frontend!"
    },
    {
      step: 2,
      title: "Criar Estrutura de Tabelas",
      description: "Executar SQL para criar todas as 28 tabelas",
      code: `-- Execute no Supabase SQL Editor

-- 1. Tabela User (estender a auth.users do Supabase)
CREATE TABLE public.users (
  id UUID REFERENCES auth.users PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role TEXT DEFAULT 'user',
  is_super_admin BOOLEAN DEFAULT FALSE,
  can_create_barbershop BOOLEAN DEFAULT FALSE,
  account_type TEXT,
  avatar_url TEXT,
  phone TEXT,
  created_date TIMESTAMPTZ DEFAULT NOW(),
  updated_date TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger para sincronizar com auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Tabela Barbershop
CREATE TABLE public.barbershops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  description TEXT,
  logo_url TEXT,
  cover_url TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  coordinates JSONB,
  opening_hours JSONB,
  subscription_plan TEXT DEFAULT 'free',
  subscription_status TEXT DEFAULT 'trial',
  subscription_expires_at DATE,
  owner_id UUID REFERENCES public.users NOT NULL,
  rating NUMERIC,
  total_reviews INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_date TIMESTAMPTZ DEFAULT NOW(),
  updated_date TIMESTAMPTZ DEFAULT NOW(),
  created_by TEXT
);

-- Continue criando todas as outras 26 tabelas...
-- (Ver documentação EstruturaBancoDados para campos completos)`,
      important: "Use UUID para IDs. Ative uuid-ossp extension primeiro: CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";"
    },
    {
      step: 3,
      title: "Configurar Row Level Security (RLS)",
      description: "Implementar segurança em nível de linha",
      code: `-- Ativar RLS em todas as tabelas
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barbershops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
-- ... (todas as tabelas)

-- Exemplo: Políticas para Users
-- Usuários podem ver apenas seus próprios dados
CREATE POLICY "Users can view own data"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

-- Usuários podem atualizar apenas seus próprios dados
CREATE POLICY "Users can update own data"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

-- Admins podem ver todos os usuários
CREATE POLICY "Admins can view all users"
  ON public.users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND is_super_admin = TRUE
    )
  );

-- Exemplo: Políticas para Barbershops
-- Qualquer um pode ver barbearias ativas
CREATE POLICY "Anyone can view active barbershops"
  ON public.barbershops FOR SELECT
  USING (is_active = TRUE);

-- Apenas o dono pode editar sua barbearia
CREATE POLICY "Owners can update own barbershop"
  ON public.barbershops FOR UPDATE
  USING (auth.uid() = owner_id);

-- Exemplo: Políticas para Appointments
-- Clientes veem apenas seus agendamentos
CREATE POLICY "Clients can view own appointments"
  ON public.appointments FOR SELECT
  USING (auth.uid() = client_id);

-- Barbeiros veem agendamentos deles
CREATE POLICY "Barbers can view their appointments"
  ON public.appointments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.barbers
      WHERE id = appointments.barber_id
      AND barbershop_id IN (
        SELECT id FROM public.barbershops
        WHERE owner_id = auth.uid()
      )
    )
  );`,
      important: "RLS é CRÍTICO para segurança! Teste todas as políticas."
    },
    {
      step: 4,
      title: "Criar Triggers para Campos Automáticos",
      description: "Automatizar updated_date, created_by, etc",
      code: `-- Função para atualizar updated_date
CREATE OR REPLACE FUNCTION update_updated_date_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_date = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar a todas as tabelas
CREATE TRIGGER update_users_updated_date
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_date_column();

CREATE TRIGGER update_barbershops_updated_date
  BEFORE UPDATE ON public.barbershops
  FOR EACH ROW EXECUTE FUNCTION update_updated_date_column();

-- ... (aplicar a todas as tabelas com updated_date)

-- Função para preencher created_by automaticamente
CREATE OR REPLACE FUNCTION set_created_by()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.created_by IS NULL THEN
    NEW.created_by = (SELECT email FROM auth.users WHERE id = auth.uid());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Aplicar a tabelas relevantes
CREATE TRIGGER set_barbershop_created_by
  BEFORE INSERT ON public.barbershops
  FOR EACH ROW EXECUTE FUNCTION set_created_by();`,
      important: "Triggers garantem consistência dos dados"
    },
    {
      step: 5,
      title: "Configurar Storage para Arquivos",
      description: "Criar buckets para logos, fotos, etc",
      code: `-- 1. Criar buckets no Supabase Dashboard > Storage
-- - public-files (público - logos, fotos de barbeiros)
-- - private-files (privado - documentos)

-- 2. Configurar políticas de storage
-- Bucket: public-files
CREATE POLICY "Public files are viewable by everyone"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'public-files');

CREATE POLICY "Authenticated users can upload public files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'public-files' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "Users can update own files"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'public-files' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- 3. Uso no código (substituir base44.integrations.Core.UploadFile)
const uploadFile = async (file) => {
  const fileName = \`\${Date.now()}_\${file.name}\`;
  const { data, error } = await supabase.storage
    .from('public-files')
    .upload(fileName, file);

  if (error) throw error;

  const { data: { publicUrl } } = supabase.storage
    .from('public-files')
    .getPublicUrl(fileName);

  return { file_url: publicUrl };
};`,
      important: "Configure CORS e tamanho máximo de arquivo"
    },
    {
      step: 6,
      title: "Migrar APIs de Autenticação",
      description: "Substituir base44.auth por supabase.auth",
      code: `// Criar arquivo src/lib/auth.js

export const authService = {
  // base44.auth.me() -> supabase
  async getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    
    // Buscar dados completos do user
    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();
    
    return userData;
  },

  // base44.auth.updateMe() -> supabase
  async updateMe(updates) {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // base44.auth.logout() -> supabase
  async logout(redirectUrl) {
    await supabase.auth.signOut();
    window.location.href = redirectUrl || '/';
  },

  // base44.auth.redirectToLogin() -> supabase
  redirectToLogin(nextUrl) {
    const next = nextUrl || window.location.pathname;
    window.location.href = \`/login?next=\${next}\`;
  },

  // base44.auth.isAuthenticated() -> supabase
  async isAuthenticated() {
    const { data: { session } } = await supabase.auth.getSession();
    return !!session;
  }
};

// Uso:
// Substituir: await base44.auth.me()
// Por: await authService.getCurrentUser()`,
      important: "Mantenha interface igual para facilitar migração gradual"
    },
    {
      step: 7,
      title: "Migrar APIs de Entidades (CRUD)",
      description: "Substituir base44.entities por queries Supabase",
      code: `// Criar arquivo src/lib/entities.js

export const createEntityService = (tableName) => ({
  // list(sort?, limit?)
  async list(sort, limit) {
    let query = supabase.from(tableName).select('*');
    
    if (sort) {
      const ascending = !sort.startsWith('-');
      const field = sort.replace('-', '');
      query = query.order(field, { ascending });
    }
    
    if (limit) {
      query = query.limit(limit);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  // filter(conditions, sort?, limit?)
  async filter(conditions, sort, limit) {
    let query = supabase.from(tableName).select('*');
    
    // Aplicar filtros
    Object.entries(conditions).forEach(([key, value]) => {
      query = query.eq(key, value);
    });
    
    if (sort) {
      const ascending = !sort.startsWith('-');
      const field = sort.replace('-', '');
      query = query.order(field, { ascending });
    }
    
    if (limit) query = query.limit(limit);
    
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  // create(data)
  async create(data) {
    const { data: result, error } = await supabase
      .from(tableName)
      .insert(data)
      .select()
      .single();
    
    if (error) throw error;
    return result;
  },

  // update(id, data)
  async update(id, data) {
    const { data: result, error } = await supabase
      .from(tableName)
      .update(data)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return result;
  },

  // delete(id)
  async delete(id) {
    const { error } = await supabase
      .from(tableName)
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // bulkCreate(dataArray)
  async bulkCreate(dataArray) {
    const { data, error } = await supabase
      .from(tableName)
      .insert(dataArray)
      .select();
    
    if (error) throw error;
    return data;
  }
});

// Criar serviços para cada entidade
export const entities = {
  Barbershop: createEntityService('barbershops'),
  Appointment: createEntityService('appointments'),
  Barber: createEntityService('barbers'),
  Service: createEntityService('services'),
  Review: createEntityService('reviews'),
  // ... todas as outras entidades
};

// Uso:
// Substituir: await base44.entities.Barbershop.filter({ owner_id: userId })
// Por: await entities.Barbershop.filter({ owner_id: userId })`,
      important: "Crie um serviço para cada uma das 28 entidades"
    },
    {
      step: 8,
      title: "Migrar Integrações de IA",
      description: "Substituir por APIs externas (OpenAI, etc)",
      code: `// Criar arquivo src/lib/ai.js

export const aiService = {
  // InvokeLLM com OpenAI
  async invokeLLM({ prompt, response_json_schema, add_context_from_internet }) {
    // Se precisar contexto da internet, integrar com Google Search API
    let enrichedPrompt = prompt;
    if (add_context_from_internet) {
      // TODO: Buscar dados na internet e adicionar ao prompt
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': \`Bearer \${process.env.OPENAI_API_KEY}\`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4-turbo-preview',
        messages: [{ role: 'user', content: enrichedPrompt }],
        response_format: response_json_schema ? { type: 'json_object' } : undefined,
        temperature: 0.7
      })
    });

    const data = await response.json();
    const content = data.choices[0].message.content;

    return response_json_schema ? JSON.parse(content) : content;
  },

  // GenerateImage com DALL-E
  async generateImage({ prompt, existing_image_urls }) {
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': \`Bearer \${process.env.OPENAI_API_KEY}\`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: prompt,
        n: 1,
        size: '1024x1024',
        quality: 'standard'
      })
    });

    const data = await response.json();
    return { url: data.data[0].url };
  }
};

// Criar Supabase Edge Function para chamadas server-side
// supabase/functions/invoke-llm/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

serve(async (req) => {
  const { prompt, response_json_schema } = await req.json()

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${Deno.env.get('OPENAI_API_KEY')}\`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4-turbo-preview',
      messages: [{ role: 'user', content: prompt }],
      response_format: response_json_schema ? { type: 'json_object' } : undefined
    })
  })

  const data = await response.json()
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json' }
  })
})`,
      important: "NUNCA exponha OpenAI API key no frontend! Use Edge Functions."
    },
    {
      step: 9,
      title: "Migrar Sistema de Emails",
      description: "Usar Resend, SendGrid ou Mailgun",
      code: `// Opção 1: Resend (Recomendado - mais simples)
// npm install resend

import { Resend } from 'resend';
const resend = new Resend(process.env.RESEND_API_KEY);

export const emailService = {
  async sendEmail({ to, subject, body, from_name = 'BarberPro' }) {
    const { data, error } = await resend.emails.send({
      from: \`\${from_name} <noreply@yourdomain.com>\`,
      to: [to],
      subject: subject,
      html: body
    });

    if (error) throw error;
    return data;
  }
};

// Opção 2: Usar Supabase Edge Function
// supabase/functions/send-email/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

serve(async (req) => {
  const { to, subject, body, from_name } = await req.json()

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${Deno.env.get('RESEND_API_KEY')}\`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: \`\${from_name} <noreply@yourdomain.com>\`,
      to: [to],
      subject: subject,
      html: body
    })
  })

  return new Response(await response.text(), {
    headers: { 'Content-Type': 'application/json' }
  })
})

// Chamar do frontend:
const { data } = await supabase.functions.invoke('send-email', {
  body: { to, subject, body, from_name }
})`,
      important: "Configure domínio verificado no Resend para melhor deliverability"
    },
    {
      step: 10,
      title: "Criar Sistema de Realtime (opcional)",
      description: "Usar Supabase Realtime para atualizações ao vivo",
      code: `// Exemplo: Atualizar agendamentos em tempo real

// 1. Ativar Realtime no Supabase Dashboard
// Settings > API > Realtime > Enable for tables

// 2. Subscrever a mudanças
const subscribeToAppointments = (barbershopId, callback) => {
  const subscription = supabase
    .channel('appointments')
    .on(
      'postgres_changes',
      {
        event: '*', // INSERT, UPDATE, DELETE
        schema: 'public',
        table: 'appointments',
        filter: \`barbershop_id=eq.\${barbershopId}\`
      },
      (payload) => {
        console.log('Change received!', payload)
        callback(payload)
      }
    )
    .subscribe()

  return () => subscription.unsubscribe()
}

// 3. Usar no React
useEffect(() => {
  const unsubscribe = subscribeToAppointments(barbershopId, (change) => {
    // Atualizar estado local
    if (change.eventType === 'INSERT') {
      setAppointments(prev => [...prev, change.new])
    } else if (change.eventType === 'UPDATE') {
      setAppointments(prev =>
        prev.map(apt => apt.id === change.new.id ? change.new : apt)
      )
    } else if (change.eventType === 'DELETE') {
      setAppointments(prev =>
        prev.filter(apt => apt.id !== change.old.id)
      )
    }
  })

  return unsubscribe
}, [barbershopId])`,
      important: "Realtime consome recursos. Use apenas onde necessário."
    }
  ];

  const checklist = [
    { item: "Criar projeto no Supabase", done: false },
    { item: "Instalar @supabase/supabase-js", done: false },
    { item: "Configurar variáveis de ambiente", done: false },
    { item: "Criar 28 tabelas no SQL Editor", done: false },
    { item: "Configurar Row Level Security (RLS)", done: false },
    { item: "Criar triggers para campos automáticos", done: false },
    { item: "Configurar buckets de Storage", done: false },
    { item: "Criar serviço de autenticação", done: false },
    { item: "Criar serviços de entidades (CRUD)", done: false },
    { item: "Configurar OpenAI para IA", done: false },
    { item: "Configurar Resend para emails", done: false },
    { item: "Criar Edge Functions necessárias", done: false },
    { item: "Testar todas as operações", done: false },
    { item: "Migrar dados existentes", done: false },
    { item: "Atualizar chamadas de API no código", done: false }
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-blue-500 flex items-center justify-center">
              <Server className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-[#0A0A0B]">
                Migração para Supabase
              </h1>
              <p className="text-gray-500">
                Guia completo de APIs e passo a passo para migrar o backend
              </p>
            </div>
          </div>
        </div>

        {/* Alert */}
        <Card className="p-6 mb-8 border-0 shadow-sm bg-gradient-to-br from-yellow-50 to-orange-50 border-l-4 border-yellow-500">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold text-yellow-900 mb-2">⚠️ IMPORTANTE - Leia Antes de Migrar</h3>
              <ul className="text-sm text-yellow-800 space-y-1">
                <li>• Esta documentação NÃO altera o código atual - o sistema continua funcionando com Base44</li>
                <li>• A migração deve ser feita GRADUALMENTE, testando cada módulo antes de seguir</li>
                <li>• Faça backup completo dos dados antes de iniciar</li>
                <li>• Recomendado: criar ambiente de teste (staging) no Supabase antes de produção</li>
                <li>• Custos: Supabase tem plano gratuito (até 500MB), depois ~$25/mês</li>
              </ul>
            </div>
          </div>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="apis">📚 Documentação de APIs</TabsTrigger>
            <TabsTrigger value="migration">🚀 Passo a Passo</TabsTrigger>
            <TabsTrigger value="checklist">✅ Checklist</TabsTrigger>
          </TabsList>

          {/* APIs Tab */}
          <TabsContent value="apis">
            <div className="space-y-8">
              {apiSections.map((section, sectionIdx) => (
                <div key={sectionIdx}>
                  <h2 className="text-2xl font-bold mb-4 text-[#0A0A0B]">
                    {section.category}
                  </h2>
                  <p className="text-gray-600 mb-6">{section.description}</p>

                  <div className="space-y-6">
                    {section.apis.map((api, apiIdx) => (
                      <Card key={apiIdx} className="border-0 shadow-md overflow-hidden">
                        {/* API Header */}
                        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <code className="text-lg font-bold bg-white/20 px-3 py-1 rounded">
                                {api.name}
                              </code>
                            </div>
                          </div>
                          <p className="text-blue-100 mb-3">{api.description}</p>
                          
                          {/* Usage */}
                          <div className="bg-black/30 rounded-lg p-3 mt-3">
                            <p className="text-xs text-blue-200 mb-1">Uso atual (Base44):</p>
                            <pre className="text-sm text-white overflow-x-auto">
                              <code>{api.usage}</code>
                            </pre>
                          </div>
                        </div>

                        <div className="p-6">
                          {/* Parameters */}
                          {api.params && (
                            <div className="mb-4">
                              <h4 className="font-semibold text-gray-700 mb-2">Parâmetros:</h4>
                              <pre className="bg-gray-50 rounded p-3 text-sm text-gray-700 whitespace-pre-wrap">
                                {api.params}
                              </pre>
                            </div>
                          )}

                          {/* Returns */}
                          {api.returns && (
                            <div className="mb-4">
                              <h4 className="font-semibold text-gray-700 mb-2">Retorna:</h4>
                              <pre className="bg-gray-50 rounded p-3 text-sm text-gray-700 whitespace-pre-wrap">
                                {api.returns}
                              </pre>
                            </div>
                          )}

                          {/* Supabase Equivalent */}
                          <div className="mb-4">
                            <h4 className="font-semibold text-green-700 mb-2 flex items-center gap-2">
                              <ArrowRight className="w-4 h-4" />
                              Equivalente no Supabase:
                            </h4>
                            <pre className="bg-green-50 border border-green-200 rounded p-4 text-sm text-gray-800 overflow-x-auto">
                              <code>{api.supabase}</code>
                            </pre>
                          </div>

                          {/* Files */}
                          {api.files && (
                            <div className="mb-4">
                              <h4 className="font-semibold text-gray-700 mb-2">Usado em:</h4>
                              <div className="flex flex-wrap gap-2">
                                {api.files.map((file, fileIdx) => (
                                  <span key={fileIdx} className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm">
                                    {file}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Notes */}
                          {api.notes && (
                            <div className="bg-purple-50 border-l-4 border-purple-400 p-4">
                              <p className="text-sm text-purple-800">
                                <strong>📝 Observações:</strong> {api.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Migration Steps Tab */}
          <TabsContent value="migration">
            <div className="space-y-6">
              {migrationSteps.map((step, idx) => (
                <Card key={idx} className="border-0 shadow-md overflow-hidden">
                  <div className="bg-gradient-to-r from-gray-800 to-gray-900 p-6 text-white">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center font-bold">
                        {step.step}
                      </div>
                      <h3 className="text-xl font-bold">{step.title}</h3>
                    </div>
                    <p className="text-gray-300">{step.description}</p>
                  </div>

                  <div className="p-6">
                    <pre className="bg-gray-900 text-gray-100 rounded-lg p-4 overflow-x-auto text-sm mb-4">
                      <code>{step.code}</code>
                    </pre>

                    {step.important && (
                      <div className="bg-red-50 border-l-4 border-red-500 p-4">
                        <p className="text-sm text-red-800">
                          <strong>⚠️ IMPORTANTE:</strong> {step.important}
                        </p>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Checklist Tab */}
          <TabsContent value="checklist">
            <Card className="border-0 shadow-md p-6">
              <h2 className="text-2xl font-bold mb-6">Checklist de Migração</h2>
              <div className="space-y-3">
                {checklist.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="w-6 h-6 rounded border-2 border-gray-300 flex items-center justify-center">
                      {item.done && <CheckCircle className="w-5 h-5 text-green-600" />}
                    </div>
                    <span className={item.done ? "text-gray-400 line-through" : "text-gray-700"}>
                      {item.item}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-8 p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">🎯 Próximos Passos Recomendados:</h3>
                <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
                  <li>Criar projeto no Supabase e configurar ambiente local</li>
                  <li>Criar todas as tabelas usando os SQLs do Passo 2</li>
                  <li>Configurar RLS e testar políticas de segurança</li>
                  <li>Implementar serviços wrapper (auth, entities) mantendo mesma interface</li>
                  <li>Migrar um módulo por vez (ex: começar por Reviews)</li>
                  <li>Testar completamente antes de seguir para próximo módulo</li>
                  <li>Migrar dados de produção usando scripts de migração</li>
                  <li>Atualizar DNS e deployar nova versão</li>
                </ol>
              </div>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Resources */}
        <Card className="border-0 shadow-sm p-6 mt-8 bg-gradient-to-br from-blue-50 to-purple-50">
          <h2 className="text-xl font-bold mb-4">📖 Recursos Úteis</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Supabase Docs</h3>
              <a href="https://supabase.com/docs" target="_blank" className="text-sm text-blue-600 hover:underline">
                supabase.com/docs
              </a>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <h3 className="font-semibold mb-2">OpenAI API</h3>
              <a href="https://platform.openai.com/docs" target="_blank" className="text-sm text-blue-600 hover:underline">
                platform.openai.com/docs
              </a>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Resend (Email)</h3>
              <a href="https://resend.com/docs" target="_blank" className="text-sm text-blue-600 hover:underline">
                resend.com/docs
              </a>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <h3 className="font-semibold mb-2">SQL Migration Tools</h3>
              <p className="text-sm text-gray-600">dbmate, migrate, prisma migrate</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}