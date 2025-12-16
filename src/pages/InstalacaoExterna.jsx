import React from "react";
import { Card } from "@/components/ui/card";
import { CheckCircle, Terminal, Code, Download, Server } from "lucide-react";

export default function InstalacaoExterna() {
  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-[#0A0A0B] mb-4">
            Instalação Fora da Base44
          </h1>
          <p className="text-lg text-gray-600">
            Guia completo para deploy do BARBERPRO em seu próprio servidor
          </p>
        </div>

        {/* Stack */}
        <Card className="p-6 border-0 shadow-sm mb-8 bg-gradient-to-br from-purple-50 to-blue-50">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Code className="w-6 h-6 text-purple-600" />
            Stack Tecnológica
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold mb-2">Frontend</h3>
              <ul className="space-y-1 text-sm text-gray-700">
                <li>• React 18</li>
                <li>• Vite</li>
                <li>• Tailwind CSS</li>
                <li>• React Router DOM</li>
                <li>• React Query</li>
                <li>• shadcn/ui</li>
                <li>• Lucide Icons</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Backend (Base44)</h3>
              <ul className="space-y-1 text-sm text-gray-700">
                <li>• Node.js</li>
                <li>• PostgreSQL</li>
                <li>• REST API</li>
                <li>• Autenticação JWT</li>
                <li>• Storage S3</li>
              </ul>
            </div>
          </div>
        </Card>

        {/* Prerequisites */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <CheckCircle className="w-6 h-6 text-green-600" />
            Pré-requisitos
          </h2>
          <div className="space-y-3 text-gray-700">
            <p>✅ Node.js 18+ instalado</p>
            <p>✅ npm ou yarn instalado</p>
            <p>✅ Conta Base44 (para backend)</p>
            <p>✅ Git instalado</p>
            <p>✅ Servidor web (Vercel, Netlify, AWS, etc)</p>
          </div>
        </Card>

        {/* Step 1: Clone */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Download className="w-6 h-6 text-blue-600" />
            1. Clonar Repositório
          </h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Clone do repositório Git</p>
            <p>git clone https://github.com/seu-usuario/barberpro.git</p>
            <p>cd barberpro</p>
          </div>
        </Card>

        {/* Step 2: Install */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Terminal className="w-6 h-6 text-purple-600" />
            2. Instalar Dependências
          </h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Instalar todas as dependências</p>
            <p>npm install</p>
            <p className="mt-4 text-green-400"># ou usando yarn</p>
            <p>yarn install</p>
          </div>
        </Card>

        {/* Step 3: Config */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Server className="w-6 h-6 text-orange-600" />
            3. Configurar Base44
          </h2>
          
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">3.1. Criar arquivo .env</h3>
              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
                <p className="text-green-400"># Criar arquivo .env na raiz do projeto</p>
                <p>VITE_BASE44_APP_ID=seu_app_id_aqui</p>
                <p>VITE_BASE44_API_URL=https://api.base44.com</p>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">3.2. Obter credenciais Base44</h3>
              <ol className="list-decimal list-inside space-y-2 text-gray-700">
                <li>Acesse <a href="https://base44.com" target="_blank" className="text-blue-600 underline">base44.com</a></li>
                <li>Crie uma conta ou faça login</li>
                <li>Crie um novo projeto</li>
                <li>Copie o APP_ID nas configurações</li>
                <li>Cole no arquivo .env</li>
              </ol>
            </div>

            <div>
              <h3 className="font-semibold mb-2">3.3. Configurar Entidades no Base44</h3>
              <p className="text-sm text-gray-700 mb-3">
                Você precisará criar todas as entidades manualmente no painel Base44 ou usar a CLI:
              </p>
              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
                <p className="text-green-400"># Entidades necessárias (criar no painel Base44)</p>
                <p>- Barbershop</p>
                <p>- Barber</p>
                <p>- Service</p>
                <p>- Appointment</p>
                <p>- Review</p>
                <p>- Product</p>
                <p>- ChatMessage</p>
                <p>- LoyaltyProgram</p>
                <p>- CustomerLoyalty</p>
                <p>- Voucher</p>
                <p>- SubscriptionPlan</p>
                <p>- PaymentSettings</p>
                <p>... (ver documentação completa)</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Step 4: Dev */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4">4. Rodar em Desenvolvimento</h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Iniciar servidor de desenvolvimento</p>
            <p>npm run dev</p>
            <p className="mt-4 text-green-400"># Acessar no navegador</p>
            <p>http://localhost:5173</p>
          </div>
        </Card>

        {/* Step 5: Build */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4">5. Build para Produção</h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Gerar build otimizado</p>
            <p>npm run build</p>
            <p className="mt-4 text-green-400"># Preview do build</p>
            <p>npm run preview</p>
          </div>
          <p className="text-sm text-gray-600 mt-4">
            Os arquivos de produção estarão na pasta <code className="bg-gray-100 px-2 py-1 rounded">dist/</code>
          </p>
        </Card>

        {/* Step 6: Deploy */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4">6. Deploy</h2>
          
          <div className="space-y-6">
            {/* Vercel */}
            <div>
              <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                <div className="w-8 h-8 rounded bg-black text-white flex items-center justify-center text-xs">▲</div>
                Vercel (Recomendado)
              </h3>
              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
                <p className="text-green-400"># Instalar Vercel CLI</p>
                <p>npm i -g vercel</p>
                <p className="mt-2 text-green-400"># Deploy</p>
                <p>vercel --prod</p>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                ✅ Deploy automático via Git<br/>
                ✅ SSL grátis<br/>
                ✅ CDN global<br/>
                ✅ Configurações de ambiente
              </p>
            </div>

            {/* Netlify */}
            <div>
              <h3 className="font-semibold text-lg mb-2">Netlify</h3>
              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
                <p className="text-green-400"># Instalar Netlify CLI</p>
                <p>npm i -g netlify-cli</p>
                <p className="mt-2 text-green-400"># Deploy</p>
                <p>netlify deploy --prod</p>
              </div>
            </div>

            {/* AWS */}
            <div>
              <h3 className="font-semibold text-lg mb-2">AWS S3 + CloudFront</h3>
              <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                <li>Crie um bucket S3</li>
                <li>Configure como site estático</li>
                <li>Faça upload da pasta dist/</li>
                <li>Configure CloudFront para CDN</li>
                <li>Configure Route53 para domínio</li>
              </ol>
            </div>

            {/* Docker */}
            <div>
              <h3 className="font-semibold text-lg mb-2">Docker (Avançado)</h3>
              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
                <p className="text-green-400"># Dockerfile</p>
                <p>FROM node:18-alpine</p>
                <p>WORKDIR /app</p>
                <p>COPY package*.json ./</p>
                <p>RUN npm install</p>
                <p>COPY . .</p>
                <p>RUN npm run build</p>
                <p>RUN npm install -g serve</p>
                <p>CMD ["serve", "-s", "dist", "-p", "3000"]</p>
                <p className="mt-4 text-green-400"># Build e Run</p>
                <p>docker build -t barberpro .</p>
                <p>docker run -p 3000:3000 barberpro</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Variables */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4">7. Variáveis de Ambiente em Produção</h2>
          <p className="text-gray-700 mb-4">Configure estas variáveis no seu provedor de hosting:</p>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p>VITE_BASE44_APP_ID=seu_app_id_producao</p>
            <p>VITE_BASE44_API_URL=https://api.base44.com</p>
          </div>
        </Card>

        {/* Important */}
        <Card className="p-6 border-0 shadow-sm mb-8 border-l-4 border-l-orange-500 bg-orange-50">
          <h2 className="text-2xl font-bold mb-4 text-orange-900">⚠️ Importante</h2>
          <ul className="space-y-2 text-gray-800">
            <li>✅ Configure SSL/HTTPS em produção (obrigatório)</li>
            <li>✅ Configure domínio personalizado</li>
            <li>✅ Teste todas as funcionalidades após deploy</li>
            <li>✅ Configure backup automático do banco Base44</li>
            <li>✅ Monitore logs e erros</li>
            <li>✅ Configure analytics (Google Analytics, etc)</li>
            <li>✅ Otimize imagens e assets</li>
          </ul>
        </Card>

        {/* Troubleshooting */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4">🔧 Solução de Problemas</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-red-600 mb-1">Erro: "Cannot read property 'auth' of undefined"</h3>
              <p className="text-sm text-gray-700">✅ Verifique se o VITE_BASE44_APP_ID está configurado corretamente</p>
            </div>
            
            <div>
              <h3 className="font-semibold text-red-600 mb-1">Erro 404 em rotas</h3>
              <p className="text-sm text-gray-700">✅ Configure redirecionamento SPA no servidor (Vercel/Netlify fazem automaticamente)</p>
            </div>
            
            <div>
              <h3 className="font-semibold text-red-600 mb-1">Imagens não carregam</h3>
              <p className="text-sm text-gray-700">✅ Verifique permissões do bucket Base44 Storage</p>
            </div>

            <div>
              <h3 className="font-semibold text-red-600 mb-1">Build falha</h3>
              <p className="text-sm text-gray-700">✅ Delete node_modules e package-lock.json, rode npm install novamente</p>
            </div>
          </div>
        </Card>

        {/* Performance */}
        <Card className="p-6 border-0 shadow-sm bg-gradient-to-br from-green-50 to-emerald-50">
          <h2 className="text-2xl font-bold mb-4 text-green-900">🚀 Otimizações de Performance</h2>
          <ul className="space-y-2 text-gray-800">
            <li>✅ Lazy loading de rotas está configurado</li>
            <li>✅ Code splitting automático via Vite</li>
            <li>✅ Imagens otimizadas com loading lazy</li>
            <li>✅ React Query para cache de dados</li>
            <li>✅ Minificação e tree-shaking no build</li>
            <li>✅ CSS inline crítico</li>
          </ul>
        </Card>

        {/* Support */}
        <Card className="p-6 border-0 shadow-sm text-center">
          <h2 className="text-2xl font-bold mb-4">📞 Suporte</h2>
          <p className="text-gray-700 mb-4">
            Precisa de ajuda? Entre em contato:
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="mailto:suporte@barberpro.com" className="text-blue-600 hover:underline">
              📧 suporte@barberpro.com
            </a>
            <a href="https://docs.base44.com" target="_blank" className="text-blue-600 hover:underline">
              📖 Documentação Base44
            </a>
          </div>
        </Card>
      </div>
    </div>
  );
}