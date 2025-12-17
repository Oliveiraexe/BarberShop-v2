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
            Instalação Completa em VPS Ubuntu 24
          </h1>
          <p className="text-lg text-gray-600">
            Guia detalhado de instalação do BARBERPRO em servidor dedicado
          </p>
        </div>

        {/* Alert */}
        <Card className="p-6 border-0 shadow-sm mb-8 bg-gradient-to-br from-blue-50 to-cyan-50 border-l-4 border-l-blue-500">
          <h2 className="text-xl font-bold mb-3 text-blue-900">📋 Sobre este Guia</h2>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>✅ Instalação completa do zero em Ubuntu 24.04 LTS</li>
            <li>✅ Node.js 20, Nginx, PM2, SSL com Let's Encrypt</li>
            <li>✅ PostgreSQL para banco de dados</li>
            <li>✅ Comandos prontos para copiar e colar</li>
            <li>⚠️ Requer conhecimento básico de Linux e terminal</li>
          </ul>
        </Card>

        {/* Passo 0: Preparação */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <CheckCircle className="w-6 h-6 text-green-600" />
            Passo 0: Preparação da VPS
          </h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Requisitos Mínimos:</h3>
              <ul className="space-y-1 text-sm text-gray-700">
                <li>✅ VPS com Ubuntu 24.04 LTS</li>
                <li>✅ Mínimo 2GB RAM (recomendado 4GB)</li>
                <li>✅ 20GB de espaço em disco</li>
                <li>✅ Acesso root ou sudo</li>
                <li>✅ IP público</li>
                <li>✅ Domínio apontando para o IP (opcional mas recomendado)</li>
              </ul>
            </div>
            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
              <p className="text-green-400"># Conectar via SSH</p>
              <p>ssh root@seu-ip-da-vps</p>
              <p className="mt-2 text-green-400"># Ou com usuário não-root</p>
              <p>ssh usuario@seu-ip-da-vps</p>
            </div>
          </div>
        </Card>

        {/* Passo 1: Atualizar Sistema */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Terminal className="w-6 h-6 text-blue-600" />
            Passo 1: Atualizar Sistema
          </h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Atualizar pacotes do sistema</p>
            <p>sudo apt update && sudo apt upgrade -y</p>
            <p className="mt-4 text-green-400"># Instalar ferramentas essenciais</p>
            <p>sudo apt install -y curl wget git build-essential software-properties-common</p>
            <p className="mt-4 text-green-400"># Configurar firewall básico</p>
            <p>sudo ufw allow OpenSSH</p>
            <p>sudo ufw allow 80/tcp</p>
            <p>sudo ufw allow 443/tcp</p>
            <p>sudo ufw --force enable</p>
          </div>
        </Card>

        {/* Passo 2: Instalar Node.js 20 */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Code className="w-6 h-6 text-green-600" />
            Passo 2: Instalar Node.js 20 LTS
          </h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Adicionar repositório NodeSource</p>
            <p>curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -</p>
            <p className="mt-4 text-green-400"># Instalar Node.js e npm</p>
            <p>sudo apt install -y nodejs</p>
            <p className="mt-4 text-green-400"># Verificar instalação</p>
            <p>node --version  <span className="text-gray-500"># Deve mostrar v20.x.x</span></p>
            <p>npm --version   <span className="text-gray-500"># Deve mostrar 10.x.x</span></p>
            <p className="mt-4 text-green-400"># Instalar Yarn (opcional)</p>
            <p>sudo npm install -g yarn</p>
          </div>
        </Card>

        {/* Passo 3: Instalar PostgreSQL */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Server className="w-6 h-6 text-blue-600" />
            Passo 3: Instalar PostgreSQL 16
          </h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Adicionar repositório PostgreSQL</p>
            <p>sudo sh -c 'echo "deb http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" &gt; /etc/apt/sources.list.d/pgdg.list'</p>
            <p>wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | sudo apt-key add -</p>
            <p className="mt-4 text-green-400"># Instalar PostgreSQL</p>
            <p>sudo apt update</p>
            <p>sudo apt install -y postgresql-16 postgresql-contrib-16</p>
            <p className="mt-4 text-green-400"># Verificar status</p>
            <p>sudo systemctl status postgresql</p>
            <p className="mt-4 text-green-400"># Criar banco de dados e usuário</p>
            <p>sudo -u postgres psql</p>
            <p className="mt-2 text-yellow-400"># Dentro do psql, execute:</p>
            <p>CREATE DATABASE barberpro;</p>
            <p>CREATE USER barberuser WITH PASSWORD 'sua_senha_segura_aqui';</p>
            <p>GRANT ALL PRIVILEGES ON DATABASE barberpro TO barberuser;</p>
            <p>ALTER DATABASE barberpro OWNER TO barberuser;</p>
            <p>\q  <span className="text-gray-500"># Sair do psql</span></p>
          </div>
        </Card>

        {/* Passo 4: Clonar e Configurar Projeto */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Download className="w-6 h-6 text-purple-600" />
            Passo 4: Clonar e Configurar Projeto
          </h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Criar diretório para aplicações</p>
            <p>cd /var/www</p>
            <p>sudo mkdir barberpro</p>
            <p>sudo chown $USER:$USER barberpro</p>
            <p className="mt-4 text-green-400"># Clonar o projeto (ou fazer upload dos arquivos)</p>
            <p>cd barberpro</p>
            <p>git clone https://github.com/seu-usuario/barberpro.git .</p>
            <p className="mt-4 text-green-400"># OU fazer upload via SCP/SFTP dos arquivos locais</p>
            <p className="text-gray-500"># scp -r ./barberpro/* usuario@ip:/var/www/barberpro/</p>
            <p className="mt-4 text-green-400"># Instalar dependências</p>
            <p>npm install</p>
            <p className="mt-4 text-green-400"># Criar arquivo .env</p>
            <p>nano .env</p>
          </div>
          
          <div className="mt-4 bg-blue-900 text-blue-100 p-4 rounded-lg font-mono text-sm">
            <p className="text-blue-300"># Conteúdo do arquivo .env:</p>
            <p className="mt-2">VITE_BASE44_APP_ID=seu_app_id_aqui</p>
            <p>VITE_BASE44_API_URL=https://api.base44.com</p>
            <p className="mt-2 text-gray-400"># Se estiver usando Supabase:</p>
            <p>VITE_SUPABASE_URL=https://xxx.supabase.co</p>
            <p>VITE_SUPABASE_ANON_KEY=sua_chave_aqui</p>
            <p>DATABASE_URL=postgresql://barberuser:senha@localhost:5432/barberpro</p>
          </div>
        </Card>

        {/* Passo 5: Build Produção */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Code className="w-6 h-6 text-orange-600" />
            Passo 5: Build para Produção
          </h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Gerar build otimizado</p>
            <p>npm run build</p>
            <p className="mt-4 text-green-400"># Verificar se pasta dist foi criada</p>
            <p>ls -la dist/</p>
            <p className="mt-4 text-green-400"># Testar build localmente (opcional)</p>
            <p>npm run preview</p>
          </div>
          <p className="text-sm text-gray-600 mt-4">
            ✅ Arquivos de produção estarão em: <code className="bg-gray-100 px-2 py-1 rounded">/var/www/barberpro/dist/</code>
          </p>
        </Card>

        {/* Passo 6: Instalar e Configurar Nginx */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Server className="w-6 h-6 text-green-600" />
            Passo 6: Instalar e Configurar Nginx
          </h2>
          <div className="space-y-4">
            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
              <p className="text-green-400"># Instalar Nginx</p>
              <p>sudo apt install -y nginx</p>
              <p className="mt-4 text-green-400"># Iniciar e habilitar Nginx</p>
              <p>sudo systemctl start nginx</p>
              <p>sudo systemctl enable nginx</p>
              <p className="mt-4 text-green-400"># Criar configuração do site</p>
              <p>sudo nano /etc/nginx/sites-available/barberpro</p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Configuração Nginx (sem SSL ainda):</h3>
              <div className="bg-blue-900 text-blue-100 p-4 rounded-lg font-mono text-xs overflow-x-auto">
                <p>server {'{'}</p>
                <p>    listen 80;</p>
                <p>    server_name seudominio.com www.seudominio.com;</p>
                <p className="mt-2">    root /var/www/barberpro/dist;</p>
                <p>    index index.html;</p>
                <p className="mt-2">    # Gzip compression</p>
                <p>    gzip on;</p>
                <p>    gzip_types text/plain text/css application/json application/javascript;</p>
                <p className="mt-2">    location / {'{'}</p>
                <p>        try_files $uri $uri/ /index.html;</p>
                <p>    {'}'}</p>
                <p className="mt-2">    # Cache static assets</p>
                <p>    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {'{'}</p>
                <p>        expires 1y;</p>
                <p>        add_header Cache-Control "public, immutable";</p>
                <p>    {'}'}</p>
                <p>{'}'}</p>
              </div>
            </div>

            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
              <p className="text-green-400"># Ativar configuração</p>
              <p>sudo ln -s /etc/nginx/sites-available/barberpro /etc/nginx/sites-enabled/</p>
              <p className="mt-2 text-green-400"># Remover configuração default</p>
              <p>sudo rm /etc/nginx/sites-enabled/default</p>
              <p className="mt-2 text-green-400"># Testar configuração</p>
              <p>sudo nginx -t</p>
              <p className="mt-2 text-green-400"># Reiniciar Nginx</p>
              <p>sudo systemctl reload nginx</p>
            </div>
          </div>
        </Card>

        {/* Passo 7: Configurar SSL com Let's Encrypt */}
        <Card className="p-6 border-0 shadow-sm mb-8 bg-gradient-to-br from-green-50 to-emerald-50">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <CheckCircle className="w-6 h-6 text-green-600" />
            Passo 7: SSL Grátis com Let's Encrypt (HTTPS)
          </h2>
          <div className="space-y-4">
            <p className="text-sm text-gray-700">
              ⚠️ <strong>IMPORTANTE:</strong> Seu domínio deve estar apontando para o IP da VPS antes deste passo!
            </p>
            
            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
              <p className="text-green-400"># Instalar Certbot</p>
              <p>sudo apt install -y certbot python3-certbot-nginx</p>
              <p className="mt-4 text-green-400"># Obter certificado SSL (substitua seudominio.com)</p>
              <p>sudo certbot --nginx -d seudominio.com -d www.seudominio.com</p>
              <p className="mt-4 text-gray-500"># Siga as instruções:</p>
              <p className="text-gray-500"># 1. Digite seu email</p>
              <p className="text-gray-500"># 2. Aceite os termos (Y)</p>
              <p className="text-gray-500"># 3. Escolha redirecionar HTTP para HTTPS (2)</p>
              <p className="mt-4 text-green-400"># Testar renovação automática</p>
              <p>sudo certbot renew --dry-run</p>
            </div>

            <p className="text-sm text-green-700 font-semibold">
              ✅ Pronto! Seu site agora está com HTTPS e renovação automática configurada!
            </p>
          </div>
        </Card>

        {/* Passo 8: PM2 para Manter App Rodando */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Terminal className="w-6 h-6 text-purple-600" />
            Passo 8: PM2 - Manter Aplicação Rodando (Opcional)
          </h2>
          <p className="text-sm text-gray-700 mb-4">
            Se precisar rodar backend Node.js ou servidor de desenvolvimento sempre ativo:
          </p>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Instalar PM2 globalmente</p>
            <p>sudo npm install -g pm2</p>
            <p className="mt-4 text-green-400"># Iniciar aplicação (se tiver backend Node.js)</p>
            <p>pm2 start npm --name "barberpro" -- start</p>
            <p className="mt-4 text-green-400"># Salvar configuração</p>
            <p>pm2 save</p>
            <p>pm2 startup</p>
            <p className="mt-4 text-green-400"># Comandos úteis</p>
            <p>pm2 list          <span className="text-gray-500"># Ver apps rodando</span></p>
            <p>pm2 logs          <span className="text-gray-500"># Ver logs</span></p>
            <p>pm2 restart all   <span className="text-gray-500"># Reiniciar apps</span></p>
            <p>pm2 stop all      <span className="text-gray-500"># Parar apps</span></p>
          </div>
        </Card>

        {/* Passo 9: Configurações Finais de Segurança */}
        <Card className="p-6 border-0 shadow-sm mb-8 border-l-4 border-l-red-500 bg-red-50">
          <h2 className="text-2xl font-bold mb-4 text-red-900">Passo 9: Segurança Adicional</h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto mb-4">
            <p className="text-green-400"># Criar usuário não-root (se ainda não tiver)</p>
            <p>sudo adduser deploy</p>
            <p>sudo usermod -aG sudo deploy</p>
            <p className="mt-4 text-green-400"># Desabilitar login root via SSH (recomendado)</p>
            <p>sudo nano /etc/ssh/sshd_config</p>
            <p className="text-gray-500"># Alterar: PermitRootLogin no</p>
            <p>sudo systemctl restart sshd</p>
            <p className="mt-4 text-green-400"># Instalar fail2ban (proteção contra ataques)</p>
            <p>sudo apt install -y fail2ban</p>
            <p>sudo systemctl enable fail2ban</p>
            <p>sudo systemctl start fail2ban</p>
          </div>
          <ul className="space-y-2 text-red-900 text-sm">
            <li>⚠️ Nunca exponha credenciais de banco de dados</li>
            <li>⚠️ Use senhas fortes para PostgreSQL e usuários</li>
            <li>⚠️ Mantenha sistema sempre atualizado (apt update/upgrade)</li>
            <li>⚠️ Configure backups automáticos do banco de dados</li>
          </ul>
        </Card>

        {/* Passo 10: Automação de Deploy */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4">Passo 10: Script de Deploy Automático</h2>
          <p className="text-sm text-gray-700 mb-4">
            Crie um script para facilitar futuras atualizações:
          </p>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Criar script deploy.sh</p>
            <p>nano /var/www/barberpro/deploy.sh</p>
          </div>
          
          <div className="bg-blue-900 text-blue-100 p-4 rounded-lg font-mono text-xs overflow-x-auto mt-4">
            <p>#!/bin/bash</p>
            <p>echo "🚀 Iniciando deploy..."</p>
            <p className="mt-2"># Ir para diretório do projeto</p>
            <p>cd /var/www/barberpro</p>
            <p className="mt-2"># Puxar últimas mudanças do Git</p>
            <p>git pull origin main</p>
            <p className="mt-2"># Instalar dependências</p>
            <p>npm install</p>
            <p className="mt-2"># Build produção</p>
            <p>npm run build</p>
            <p className="mt-2"># Reiniciar Nginx</p>
            <p>sudo systemctl reload nginx</p>
            <p className="mt-2">echo "✅ Deploy concluído!"</p>
          </div>

          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto mt-4">
            <p className="text-green-400"># Dar permissão de execução</p>
            <p>chmod +x /var/www/barberpro/deploy.sh</p>
            <p className="mt-4 text-green-400"># Para fazer deploy, basta rodar:</p>
            <p>./deploy.sh</p>
          </div>
        </Card>

        {/* Troubleshooting */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4">🔧 Solução de Problemas Comuns</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-red-600 mb-1">❌ Site não abre (502 Bad Gateway)</h3>
              <div className="text-sm text-gray-700 space-y-1">
                <p>✅ Verifique se Nginx está rodando: <code className="bg-gray-100 px-2 py-1 rounded">sudo systemctl status nginx</code></p>
                <p>✅ Verifique logs: <code className="bg-gray-100 px-2 py-1 rounded">sudo tail -f /var/log/nginx/error.log</code></p>
                <p>✅ Teste configuração: <code className="bg-gray-100 px-2 py-1 rounded">sudo nginx -t</code></p>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold text-red-600 mb-1">❌ Não consigo conectar ao PostgreSQL</h3>
              <div className="text-sm text-gray-700 space-y-1">
                <p>✅ Verifique se está rodando: <code className="bg-gray-100 px-2 py-1 rounded">sudo systemctl status postgresql</code></p>
                <p>✅ Teste conexão: <code className="bg-gray-100 px-2 py-1 rounded">psql -U barberuser -d barberpro -h localhost</code></p>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold text-red-600 mb-1">❌ Mudanças não aparecem após deploy</h3>
              <div className="text-sm text-gray-700 space-y-1">
                <p>✅ Limpe cache do navegador (Ctrl+Shift+R)</p>
                <p>✅ Verifique se fez npm run build</p>
                <p>✅ Reinicie Nginx: <code className="bg-gray-100 px-2 py-1 rounded">sudo systemctl reload nginx</code></p>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-red-600 mb-1">❌ Let's Encrypt falha</h3>
              <div className="text-sm text-gray-700 space-y-1">
                <p>✅ Verifique se domínio aponta para IP correto (dig seudominio.com)</p>
                <p>✅ Verifique se portas 80 e 443 estão abertas</p>
                <p>✅ Tente novamente após 1 hora (limite de requisições)</p>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-red-600 mb-1">❌ Build muito lento ou falha</h3>
              <div className="text-sm text-gray-700 space-y-1">
                <p>✅ Aumente RAM da VPS (mínimo 2GB)</p>
                <p>✅ Ou faça build localmente e suba apenas a pasta dist/</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Backup */}
        <Card className="p-6 border-0 shadow-sm mb-8 bg-gradient-to-br from-yellow-50 to-orange-50">
          <h2 className="text-2xl font-bold mb-4 text-orange-900">💾 Backup Automático do Banco</h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <p className="text-green-400"># Criar script de backup</p>
            <p>sudo nano /usr/local/bin/backup-db.sh</p>
          </div>

          <div className="bg-blue-900 text-blue-100 p-4 rounded-lg font-mono text-xs overflow-x-auto mt-4">
            <p>#!/bin/bash</p>
            <p>BACKUP_DIR="/var/backups/postgresql"</p>
            <p>DATE=$(date +%Y-%m-%d_%H-%M-%S)</p>
            <p>mkdir -p $BACKUP_DIR</p>
            <p>pg_dump -U barberuser barberpro &gt; $BACKUP_DIR/barberpro_$DATE.sql</p>
            <p># Manter apenas últimos 7 dias</p>
            <p>find $BACKUP_DIR -name "*.sql" -mtime +7 -delete</p>
          </div>

          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto mt-4">
            <p className="text-green-400"># Dar permissão</p>
            <p>sudo chmod +x /usr/local/bin/backup-db.sh</p>
            <p className="mt-4 text-green-400"># Agendar backup diário às 2h da manhã</p>
            <p>sudo crontab -e</p>
            <p className="mt-2 text-gray-500"># Adicionar linha:</p>
            <p>0 2 * * * /usr/local/bin/backup-db.sh</p>
          </div>
        </Card>

        {/* Monitoramento */}
        <Card className="p-6 border-0 shadow-sm mb-8 bg-gradient-to-br from-purple-50 to-pink-50">
          <h2 className="text-2xl font-bold mb-4 text-purple-900">📊 Monitoramento (Opcional)</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Instalar htop para monitorar recursos:</h3>
              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm">
                <p>sudo apt install -y htop</p>
                <p>htop  <span className="text-gray-500"># Para ver uso de CPU/RAM</span></p>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Monitorar logs em tempo real:</h3>
              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm">
                <p className="text-green-400"># Logs do Nginx</p>
                <p>sudo tail -f /var/log/nginx/access.log</p>
                <p>sudo tail -f /var/log/nginx/error.log</p>
                <p className="mt-2 text-green-400"># Logs do PostgreSQL</p>
                <p>sudo tail -f /var/log/postgresql/postgresql-16-main.log</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Checklist Final */}
        <Card className="p-6 border-0 shadow-sm mb-8 bg-gradient-to-br from-green-50 to-emerald-50">
          <h2 className="text-2xl font-bold mb-4 text-green-900">✅ Checklist Final - Instalação Completa</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="bg-white p-3 rounded">✅ Sistema Ubuntu 24 atualizado</div>
            <div className="bg-white p-3 rounded">✅ Node.js 20 instalado</div>
            <div className="bg-white p-3 rounded">✅ PostgreSQL 16 rodando</div>
            <div className="bg-white p-3 rounded">✅ Banco barberpro criado</div>
            <div className="bg-white p-3 rounded">✅ Projeto clonado/enviado</div>
            <div className="bg-white p-3 rounded">✅ Dependências instaladas</div>
            <div className="bg-white p-3 rounded">✅ Arquivo .env configurado</div>
            <div className="bg-white p-3 rounded">✅ Build gerado (dist/)</div>
            <div className="bg-white p-3 rounded">✅ Nginx instalado</div>
            <div className="bg-white p-3 rounded">✅ Configuração Nginx OK</div>
            <div className="bg-white p-3 rounded">✅ SSL/HTTPS ativo</div>
            <div className="bg-white p-3 rounded">✅ Firewall configurado</div>
            <div className="bg-white p-3 rounded">✅ Backup automático</div>
            <div className="bg-white p-3 rounded">✅ Script deploy criado</div>
            <div className="bg-white p-3 rounded">✅ Site acessível via HTTPS</div>
            <div className="bg-white p-3 rounded">✅ Todas as páginas funcionando</div>
          </div>
        </Card>

        {/* Comandos Úteis */}
        <Card className="p-6 border-0 shadow-sm mb-8">
          <h2 className="text-2xl font-bold mb-4">🛠️ Comandos Úteis do Dia-a-Dia</h2>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-xs overflow-x-auto">
            <p className="text-green-400"># Ver status dos serviços</p>
            <p>sudo systemctl status nginx</p>
            <p>sudo systemctl status postgresql</p>
            <p className="mt-3 text-green-400"># Reiniciar serviços</p>
            <p>sudo systemctl restart nginx</p>
            <p>sudo systemctl restart postgresql</p>
            <p className="mt-3 text-green-400"># Ver uso de disco</p>
            <p>df -h</p>
            <p className="mt-3 text-green-400"># Ver uso de RAM</p>
            <p>free -h</p>
            <p className="mt-3 text-green-400"># Atualizar sistema</p>
            <p>sudo apt update && sudo apt upgrade -y</p>
            <p className="mt-3 text-green-400"># Ver logs</p>
            <p>sudo journalctl -xe  <span className="text-gray-500"># Logs do sistema</span></p>
            <p>sudo tail -f /var/log/nginx/error.log</p>
            <p className="mt-3 text-green-400"># Fazer backup manual do banco</p>
            <p>pg_dump -U barberuser barberpro &gt; backup_$(date +%Y%m%d).sql</p>
            <p className="mt-3 text-green-400"># Restaurar backup</p>
            <p>psql -U barberuser barberpro &lt; backup.sql</p>
          </div>
        </Card>

        {/* Support */}
        <Card className="p-6 border-0 shadow-sm text-center">
          <h2 className="text-2xl font-bold mb-4">🎉 Parabéns!</h2>
          <p className="text-gray-700 mb-4 text-lg">
            Seu BARBERPRO está rodando em produção na sua própria VPS!
          </p>
          <div className="bg-blue-50 p-4 rounded-lg inline-block">
            <p className="text-blue-900 font-semibold">Acesse: https://seudominio.com</p>
          </div>
        </Card>
      </div>
    </div>
  );
}