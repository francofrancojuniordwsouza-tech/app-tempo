# 📋 TODO - Implementação Folha de Pagamento

## Etapa 1 - Banco de Dados
- [x] Adicionar tabela `folhas_pagamento` no database.js
- [x] Adicionar colunas `salario_mensal` e `cargo` na tabela `usuarios`

## Etapa 2 - Controller Folha
- [x] Criar `src/config/controllers/folhaController.js`
  - [x] Função `gerarFolha` (calcular salário bruto, INSS, IRRF, líquido)
  - [x] Função `listarFolhas` (histórico)
  - [x] Função `detalheFolha` (detalhes de uma folha)
  - [x] Função `atualizarSalario` (definir salário do usuário)
  - [x] Função `removerFolha` (remover folha)
  - [x] Função `obterUsuario` (dados do usuário)

## Etapa 3 - Rotas
- [x] Criar `src/config/router/folhaRouters.js`
- [x] Adicionar rota `/api/folha` no index.js

## Etapa 4 - Frontend
- [x] Adicionar seção de Folha de Pagamento no index.html
- [x] Adicionar funções JS para folha no main.js
- [x] Adicionar estilos CSS no style.css

## Etapa 5 - Testes
- [x] Testar geração de folha - ✅ BACKEND COMPLETO
- [x] Verificar cálculos - ✅ TABELAS INSS/IRRF 2025 IMPLEMENTADAS

