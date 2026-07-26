# 🕐 App Tempo - Sistema de Registro de Ponto Eletrônico

> **Sistema completo para registro de ponto eletrônico, cálculo de banco de horas e geração de folha de pagamento.**

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js)
![Express](https://img.shields.io/badge/Express-5.2.1-000000?logo=express)
![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite)
![JWT](https://img.shields.io/badge/JWT-Auth-000000?logo=jsonwebtoken)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 📋 Sumário

- [Visão Geral](#-visão-geral)
- [Stack Tecnológica](#-stack-tecnológica)
- [Arquitetura do Projeto](#-arquitetura-do-projeto)
- [Funcionalidades](#-funcionalidades)
- [Pré-requisitos](#-pré-requisitos)
- [Instalação e Execução](#-instalação-e-execução)
- [API - Endpoints](#-api---endpoints)
- [Cálculos da Folha de Pagamento](#-cálculos-da-folha-de-pagamento)
- [Testes](#-testes)
- [Estrutura do Banco de Dados](#-estrutura-do-banco-de-dados)
- [Contribuição](#-contribuição)
- [Licença](#-licença)

---

## 🎯 Visão Geral

O **App Tempo** é uma aplicação web full-stack desenvolvida em **Node.js** que permite:

1. **Registro de ponto diário** com até 8 marcações (entrada, saída café, volta café, saída almoço, volta almoço, saída tarde, hora extra início/fim)
2. **Cálculo automático** de horas trabalhadas e horas extras
3. **Dashboard interativo** com gráficos e estatísticas
4. **Banco de horas** acumulado por mês
5. **Folha de pagamento** com cálculos de INSS e IRRF seguindo as tabelas vigentes (2025)
6. **Autenticação segura** via JWT (JSON Web Token)

---

## 🛠 Stack Tecnológica

### Backend

| Tecnologia | Versão | Finalidade |
|---|---|---|
| **Node.js** | 18+ | Runtime JavaScript |
| **Express.js** | 5.2.1 | Framework web para construção da API REST |
| **SQLite3** | 6.0.1 | Banco de dados relacional embarcado (sem necessidade de servidor) |
| **better-sqlite3 (wrapper)** | 5.1.1 | Interface assíncrona para SQLite |
| **jsonwebtoken** | 9.0.3 | Geração e verificação de tokens JWT para autenticação |
| **bcryptjs** | 3.0.3 | Hash e comparação de senhas (bcrypt com 10 rounds de salt) |
| **date-fns** | 4.4.0 | Manipulação e formatação de datas |

### Frontend

| Tecnologia | Finalidade |
|---|---|
| **HTML5** | Estrutura da interface |
| **CSS3** | Estilização responsiva |
| **JavaScript (Vanilla)** | Lógica do frontend (SPA) |
| **Chart.js** | Geração de gráficos de barras para horas diárias |

### Desenvolvimento & Testes

| Tecnologia | Versão | Finalidade |
|---|---|---|
| **Jest** | 30.4.2 | Framework de testes unitários e de integração |
| **Supertest** | 7.2.2 | Testes de requisições HTTP |
| **Nodemon** | 3.1.14 | Hot reload em ambiente de desenvolvimento |

---

## 🏗 Arquitetura do Projeto

```
app-tempo/
├── index.js                          # Entry point da aplicação
├── package.json                      # Dependências e scripts
├── banco_ponto_pro.db                # Banco SQLite (gerado automaticamente)
│
├── src/
│   └── config/
│       ├── index.js                  # Configuração do Express, middlewares e rotas
│       ├── database.js               # Conexão SQLite, schema e migrações
│       ├── authMiddleware.js         # Middleware de verificação JWT
│       │
│       ├── router/
│       │   ├── authRouters.js        # Rotas de autenticação (/api/auth)
│       │   ├── pontoRouters.js       # Rotas de ponto (/api/ponto)
│       │   └── folhaRouters.js       # Rotas de folha (/api/folha)
│       │
│       ├── controllers/
│       │   ├── authController.js     # Lógica de cadastro, login e alteração de senha
│       │   ├── pontoController.js    # CRUD de registros de ponto + banco de horas
│       │   └── folhaController.js    # Geração de folha com cálculos INSS/IRRF
│       │
│       └── public/
│           ├── index.html            # Interface SPA do usuário
│           ├── main.js               # Lógica frontend (fetch API, Chart.js)
│           └── style.css             # Estilos responsivos
│
└── tests/
    └── auth.test.js                  # Testes de autenticação
```

### Fluxo de Dados

```
Cliente (Browser)
    │
    ├── HTTP Request (JSON)
    │       │
    ▼       ▼
Express.js (src/config/index.js)
    │
    ├── Middleware JSON
    ├── Static Files (public/)
    │
    ├── /api/auth  → authRouters → authController → database.js → SQLite
    ├── /api/ponto → pontoRouters → pontoController → database.js → SQLite
    └── /api/folha → folhaRouters → folhaController → database.js → SQLite
    │
    └── HTTP Response (JSON)
            │
            ▼
    Cliente (Browser) ← renderiza via JS Vanilla
```

---

## ✨ Funcionalidades

### 🔐 Autenticação
- **Cadastro** de novos usuários com nome, e-mail e senha (criptografada com bcrypt)
- **Login** com geração de token JWT (válido por 8 horas)
- **Alteração de senha** (rota protegida, requer senha antiga)
- Sessão mantida no `localStorage` do navegador

### 📝 Registro de Ponto
- **CRUD completo** de registros diários (Create, Read, Update, Delete)
- **8 marcações** por dia: entrada, saída café, volta café, saída almoço, volta almoço, saída tarde, hora extra início, hora extra fim
- **Cálculo automático** do total de horas trabalhadas (considerando intervalos)
- **Cálculo de horas extras** (acima de 8h/dia)
- Formulário com inputs tipo `time` e `date`
- Botão "Hoje" para preenchimento rápido

### 📊 Dashboard Interativo
- **Tabela completa** com histórico de todos os registros
- **Gráfico de barras** (Chart.js) com horas diárias
  - Barras azuis para dias normais (≤ 8h)
  - Barras vermelhas para dias com hora extra (> 8h)
- **Cards de estatísticas** dos últimos 30 dias:
  - Total de horas trabalhadas
  - Média de horas por dia
  - Total de horas extras
  - Dias registrados / dias úteis

### 🏦 Banco de Horas
- Acumulado de horas extras **agrupado por mês**
- Total geral de horas extras acumuladas
- Badge com gradiente mostrando o total

### 💰 Folha de Pagamento
- **Configuração de salário mensal e cargo** do usuário
- Cálculo automático do **valor da hora** (salário / 220h)
- Cálculo do **valor da hora extra** (acréscimo de 50%)
- **Geração da folha** por competência (mês/ano)
- **Cálculos fiscais completos**:
  - **INSS 2025** (tabela progressiva com 4 faixas: 7,5% a 14%)
  - **IRRF 2025** (tabela progressiva com 5 faixas: 0% a 27,5%, com deduções)
- **Histórico** de folhas geradas com valores de bruto, descontos e líquido
- **Modal de detalhes** com breakdown completo dos cálculos
- Remoção de folhas existentes

### 📱 Responsividade
- Interface adaptável para mobile e desktop
- Tabelas com scroll horizontal em dispositivos menores
- Grid responsivo para formulários e cards

---

## 📦 Pré-requisitos

- **Node.js** (versão 18 ou superior)
- **npm** (gerenciador de pacotes do Node.js)
- **Git** (para versionamento - opcional para execução local)

---

## 🚀 Instalação e Execução

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/app-tempo.git
cd app-tempo
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Execute o servidor

```bash
# Modo desenvolvimento (com nodemon - hot reload)
npm start

# Ou modo produção
npm run dev
```

### 4. Acesse a aplicação

Abra o navegador em: [http://localhost:3000](http://localhost:3000)

### 5. Primeiros passos

1. Crie uma conta clicando em **"Criar Nova Conta"**
2. Faça login com e-mail e senha cadastrados
3. Registre seu ponto diário usando o formulário
4. Configure seu salário em **⚙️ Configurar Salário**
5. Selecione a competência e clique em **📄 Gerar Folha**

---

## 🌐 API - Endpoints

### Autenticação (`/api/auth`)

| Método | Rota | Descrição | Autenticação |
|--------|------|-----------|:---:|
| `POST` | `/api/auth/cadastro` | Cadastrar novo usuário | ❌ |
| `POST` | `/api/auth/login` | Realizar login (retorna JWT) | ❌ |
| `PUT` | `/api/auth/alterar-senha` | Alterar senha do usuário | ✅ |

### Ponto (`/api/ponto`)

| Método | Rota | Descrição | Autenticação |
|--------|------|-----------|:---:|
| `POST` | `/api/ponto/salvar` | Criar ou atualizar registro do dia | ✅ |
| `GET` | `/api/ponto/listar` | Listar todos os registros do usuário | ✅ |
| `GET` | `/api/ponto/buscar/:data` | Buscar registro por data (YYYY-MM-DD) | ✅ |
| `DELETE` | `/api/ponto/deletar/:id` | Deletar um registro | ✅ |
| `GET` | `/api/ponto/banco-horas` | Obter banco de horas acumulado | ✅ |
| `GET` | `/api/ponto/somatorio-30-dias` | Obter estatísticas dos últimos 30 dias | ✅ |

### Folha de Pagamento (`/api/folha`)

| Método | Rota | Descrição | Autenticação |
|--------|------|-----------|:---:|
| `GET` | `/api/folha/meus-dados` | Obter dados do usuário (salário, cargo) | ✅ |
| `POST` | `/api/folha/atualizar-salario` | Atualizar salário e cargo | ✅ |
| `POST` | `/api/folha/gerar` | Gerar folha de pagamento de uma competência | ✅ |
| `GET` | `/api/folha/listar` | Listar histórico de folhas geradas | ✅ |
| `GET` | `/api/folha/detalhe/:id` | Obter detalhes completos de uma folha | ✅ |
| `DELETE` | `/api/folha/remover/:id` | Remover uma folha de pagamento | ✅ |

### Exemplo de requisição (Login)

```json
POST /api/auth/login
Content-Type: application/json

{
  "email": "usuario@email.com",
  "senha": "minhaSenha123"
}
```

### Exemplo de resposta (Login)

```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "usuarioId": 1,
  "nome": "Usuário Teste"
}
```

---

## 🧮 Cálculos da Folha de Pagamento

### Carga Horária
- **Base:** 220 horas mensais (carga horária padrão CLT)

### Valor da Hora
```
valorHora = salarioMensal / 220
```

### Hora Extra (50%)
```
valorHoraExtra = valorHora * 1.5
```

### INSS 2025 (Tabela Progressiva)

| Faixa | Salário (R$) | Alíquota |
|:---:|---|:---:|
| 1ª | Até 1.518,00 | 7,5% |
| 2ª | De 1.518,01 até 2.793,88 | 9% |
| 3ª | De 2.793,89 até 4.190,83 | 12% |
| 4ª | De 4.190,84 até 8.157,41 | 14% |

> O cálculo é progressivo: cada faixa é calculada separadamente sobre o valor que excede o limite anterior. Teto de contribuição: R$ 8.157,41.

### IRRF 2025 (Tabela Progressiva)

| Faixa | Base de Cálculo (R$) | Alíquota | Dedução |
|:---:|---|:---:|:---:|
| 1ª | Até 2.259,20 | Isento | R$ 0,00 |
| 2ª | De 2.259,21 até 2.826,65 | 7,5% | R$ 169,44 |
| 3ª | De 2.826,66 até 3.751,05 | 15% | R$ 381,44 |
| 4ª | De 3.751,06 até 4.664,68 | 22,5% | R$ 662,77 |
| 5ª | Acima de 4.664,68 | 27,5% | R$ 896,00 |

> A base de cálculo do IRRF é: Salário Bruto - INSS.

### Salário Líquido
```
baseIRRF = salarioBruto - inss
irrf = calcularIRRF(baseIRRF)
salarioLiquido = salarioBruto - inss - irrf
```

---

## 🧪 Testes

```bash
# Executar testes
npm test
```

Os testes utilizam **Jest** + **Supertest** e cobrem:

- ✅ Cadastro de usuário com sucesso
- ✅ Falha no login com senha incorreta
- O banco de dados de teste é limpo antes da execução

Para adicionar novos testes, edite o arquivo `tests/auth.test.js` ou crie novos arquivos na pasta `tests/`.

---

## 🗄 Estrutura do Banco de Dados

### Tabela: `usuarios`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `id` | INTEGER PK | Identificador único |
| `nome` | TEXT | Nome do usuário |
| `email` | TEXT UNIQUE | E-mail (login) |
| `senha` | TEXT | Hash bcrypt da senha |
| `salario_mensal` | REAL | Salário mensal (default 0) |
| `cargo` | TEXT | Cargo do funcionário |

### Tabela: `registros_diarios`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `id` | INTEGER PK | Identificador único |
| `usuario_id` | INTEGER FK | Referência ao usuário |
| `data` | TEXT | Data do registro (YYYY-MM-DD) |
| `entrada` | TEXT | Horário de entrada (HH:MM) |
| `saida_cafe` | TEXT | Saída para café |
| `volta_cafe` | TEXT | Volta do café |
| `saida_almoco` | TEXT | Saída para almoço |
| `volta_almoco` | TEXT | Volta do almoço |
| `saida_tarde` | TEXT | Saída da tarde |
| `hora_extra_inicio` | TEXT | Início da hora extra |
| `hora_extra_fim` | TEXT | Fim da hora extra |
| `total_trabalhado` | REAL | Total de horas trabalhadas |
| `hora_extra_total` | REAL | Total de horas extras |
| `created_at` | TEXT | Data de criação |
| `updated_at` | TEXT | Data de atualização |

**Índice:** `idx_registros_usuario_data` (usuario_id, data)

### Tabela: `folhas_pagamento`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `id` | INTEGER PK | Identificador único |
| `usuario_id` | INTEGER FK | Referência ao usuário |
| `competencia` | TEXT | Mês/ano da folha (YYYY-MM) |
| `total_horas_normais` | REAL | Total de horas normais no mês |
| `total_horas_extras` | REAL | Total de horas extras no mês |
| `salario_bruto` | REAL | Salário bruto calculado |
| `valor_hora` | REAL | Valor da hora normal |
| `valor_hora_extra` | REAL | Valor da hora extra (com 50%) |
| `inss` | REAL | Desconto do INSS |
| `irrf` | REAL | Desconto do IRRF |
| `salario_liquido` | REAL | Salário líquido final |
| `created_at` | TEXT | Data de emissão |

**Índice:** `idx_folhas_usuario_competencia` (usuario_id, competencia)

---

## 🤝 Contribuição

1. Faça um **fork** do projeto
2. Crie uma **branch** para sua feature (`git checkout -b feature/nova-funcionalidade`)
3. Faça **commit** das alterações (`git commit -m 'Adiciona nova funcionalidade'`)
4. Faça **push** para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um **Pull Request**

---

## 📄 Licença

Este projeto está licenciado sob a licença **MIT**. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.

---

<p align="center">
  Desenvolvido com ❤️ por <a href="https://github.com/seu-usuario">Seu Nome</a>
</p>

