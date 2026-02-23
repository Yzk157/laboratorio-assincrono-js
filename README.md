# laboratorio-assincrono-js

Projeto de estudos em JavaScript focado em programação assíncrona, com desafios progressivos do nível básico ao avançado.

Neste projeto foram implementados os desafios `DS1` a `DS10` e um desafio **Master**, simulando comportamentos reais de backend como retry, timeout, fila de processamento, limite de concorrência e tratamento de erros.

## O que foi praticado

- Criação e consumo de `Promise`
- `async/await` e encadeamento de operações
- `Promise.all` e `Promise.race`
- Timeout manual
- Retry automático
- Fila assíncrona
- Limite de concorrência (2 tarefas simultâneas)
- Cancelamento manual de requisição
- `promisify` (callback para Promise)
- Logs assíncronos resilientes

## Desafio Master

Simulação de uma plataforma de cursos com:

- Cadastro e login de usuário
- Busca e compra de cursos
- Liberação de acesso
- Histórico e logs de operações
- Controle de requisições simultâneas
- Simulação de falhas com retry + timeout

## Como executar

```bash
node desafiosAsycnGPT.js
