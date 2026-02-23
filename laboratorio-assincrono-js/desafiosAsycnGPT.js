"use strict";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function gerarId(prefixo = "id") {
  return `${prefixo}_${Math.random().toString(36).slice(2, 10)}`;
}

// =========================================================
// DS1 - Simulador de API com delay
// =========================================================
function buscarUsuario(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id < 0) {
        reject(new Error("id invalido"));
        return;
      }

      resolve({ id, nome: "Luccas" });
    }, 2000);
  });
}

// =========================================================
// DS2 - Encadeamento inteligente
// =========================================================
const pedidosPorUsuario = new Map([
  [
    1,
    [
      { pedidoId: 1196, categoria: "tech", preco: 2000, produto: "system-painel" },
      { pedidoId: 1282, categoria: "tech", preco: 230, produto: "cam" },
      { pedidoId: 9219, categoria: "tech", preco: 321.9, produto: "notebook-samsung" },
    ],
  ],
  [
    2,
    [{ pedidoId: 4444, categoria: "books", preco: 90, produto: "clean-code" }],
  ],
]);

const detalhesPedido = new Map([
  [1196, { pedidoId: 1196, status: "enviado", frete: 30 }],
  [1282, { pedidoId: 1282, status: "separacao", frete: 20 }],
  [9219, { pedidoId: 9219, status: "entregue", frete: 0 }],
  [4444, { pedidoId: 4444, status: "processando", frete: 15 }],
]);

function buscarPedidos(usuarioId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const pedidos = pedidosPorUsuario.get(usuarioId);

      if (!pedidos) {
        reject(new Error("usuario sem pedidos"));
        return;
      }

      resolve(pedidos);
    }, 1000);
  });
}

function buscarDetalhesPedido(pedidoId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const detalhe = detalhesPedido.get(pedidoId);

      if (!detalhe) {
        reject(new Error("pedido nao encontrado"));
        return;
      }

      resolve(detalhe);
    }, 1200);
  });
}

async function fluxoEncadeado(usuarioId) {
  const usuario = await buscarUsuario(usuarioId);
  const pedidos = await buscarPedidos(usuario.id);

  if (pedidos.length === 0) {
    throw new Error("nenhum pedido encontrado");
  }

  const primeiroPedido = pedidos[0];
  const detalhe = await buscarDetalhesPedido(primeiroPedido.pedidoId);

  return { usuario, pedidos, detalhe };
}

// =========================================================
// DS3 - Promise.all na pratica
// =========================================================
const posts = new Map([[10, { id: 10, titulo: "Node async", autorId: 7 }]]);
const comentariosPorPost = new Map([
  [10, [{ id: 1, texto: "otimo post" }, { id: 2, texto: "muito bom" }]],
]);
const autores = new Map([[7, { id: 7, nome: "Ada Dev" }]]);

function buscarPost(postId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const post = posts.get(postId);
      if (!post) {
        reject(new Error("post nao encontrado"));
        return;
      }
      resolve(post);
    }, 600);
  });
}

function buscarComentarios(postId) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(comentariosPorPost.get(postId) || []);
    }, 700);
  });
}

function buscarAutor(autorId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const autor = autores.get(autorId);
      if (!autor) {
        reject(new Error("autor nao encontrado"));
        return;
      }
      resolve(autor);
    }, 500);
  });
}

async function carregarPostCompleto(postId) {
  const post = await buscarPost(postId);
  const [comentarios, autor] = await Promise.all([
    buscarComentarios(post.id),
    buscarAutor(post.autorId),
  ]);

  return { post, comentarios, autor };
}

// =========================================================
// DS4 - Promise.race e timeout manual
// =========================================================
function apiLenta() {
  return new Promise((resolve) => {
    setTimeout(() => resolve("API lenta respondeu"), 3000);
  });
}

function apiRapida() {
  return new Promise((resolve) => {
    setTimeout(() => resolve("API rapida respondeu"), 1000);
  });
}

function timeoutPromise(ms, mensagem = "timeout excedido") {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(mensagem)), ms);
  });
}

function comTimeout(promise, ms, mensagem) {
  return Promise.race([promise, timeoutPromise(ms, mensagem)]);
}

// =========================================================
// DS5 - Retry automatico
// =========================================================
async function buscarComRetry(fn, tentativas = 2, intervaloMs = 200) {
  let erroFinal;

  for (let tentativaAtual = 1; tentativaAtual <= tentativas; tentativaAtual += 1) {
    try {
      return await fn(tentativaAtual);
    } catch (erro) {
      erroFinal = erro;
      if (tentativaAtual < tentativas) {
        await sleep(intervaloMs);
      }
    }
  }

  throw erroFinal;
}

function criarApiInstavel(falhasAntesDoSucesso = 1) {
  let chamadas = 0;

  return async () => {
    chamadas += 1;
    await sleep(200);

    if (chamadas <= falhasAntesDoSucesso) {
      const erro = new Error(`falha de rede na tentativa ${chamadas}`);
      erro.code = "ECONNRESET";
      throw erro;
    }

    return { ok: true, chamadas };
  };
}

// =========================================================
// DS6 - Fila assincrona
// =========================================================
class FilaAssincrona {
  constructor() {
    this._fila = Promise.resolve();
  }

  adicionar(tarefa) {
    const executar = () => Promise.resolve().then(tarefa);
    const resultado = this._fila.then(executar, executar);

    // Mantem a fila viva mesmo quando alguma tarefa falha.
    this._fila = resultado.catch(() => {});
    return resultado;
  }
}

function criarTarefa(nome, tempoMs, valorRetorno = nome) {
  return async () => {
    await sleep(tempoMs);
    console.log(`[fila] ${nome} finalizada`);
    return valorRetorno;
  };
}

async function demoFilaAssincrona() {
  const fila = new FilaAssincrona();
  const tarefas = [
    criarTarefa("Tarefa 1", 300),
    criarTarefa("Tarefa 2", 200),
    criarTarefa("Tarefa 3", 250),
    criarTarefa("Tarefa 4", 150),
    criarTarefa("Tarefa 5", 100),
  ];

  const promessas = tarefas.map((tarefa) => fila.adicionar(tarefa));
  return Promise.all(promessas);
}

// =========================================================
// DS7 - Limite de concorrencia (maximo 2)
// =========================================================
async function executarComLimite(tarefas, limite = 2) {
  if (!Array.isArray(tarefas) || tarefas.length === 0) {
    return [];
  }

  const resultados = new Array(tarefas.length);
  let proximoIndice = 0;

  async function worker() {
    while (true) {
      const indiceAtual = proximoIndice;
      proximoIndice += 1;

      if (indiceAtual >= tarefas.length) {
        break;
      }

      resultados[indiceAtual] = await tarefas[indiceAtual]();
    }
  }

  const totalWorkers = Math.min(limite, tarefas.length);
  await Promise.all(Array.from({ length: totalWorkers }, () => worker()));
  return resultados;
}

function criarTarefaConcorrente(nome, tempoMs) {
  return async () => {
    console.log(`[concorrencia] inicio ${nome}`);
    await sleep(tempoMs);
    console.log(`[concorrencia] fim ${nome}`);
    return nome;
  };
}

// =========================================================
// DS8 - Cancelamento manual
// =========================================================
function fazerRequisicaoCancelavel(nome, tempoMs = 1000) {
  let finalizada = false;
  let timeoutId = null;
  let rejectPromise = null;

  const promise = new Promise((resolve, reject) => {
    rejectPromise = reject;
    timeoutId = setTimeout(() => {
      if (finalizada) {
        return;
      }
      finalizada = true;
      resolve({ nome, status: "ok" });
    }, tempoMs);
  });

  function cancelar() {
    if (finalizada) {
      return;
    }

    finalizada = true;
    clearTimeout(timeoutId);
    const erro = new Error(`requisicao "${nome}" cancelada`);
    erro.code = "ERR_CANCELLED";
    rejectPromise(erro);
  }

  return { promise, cancelar };
}

// =========================================================
// DS9 - Promisify
// =========================================================
function buscarDadosCallback(callback) {
  setTimeout(() => {
    callback(null, "dados");
  }, 1000);
}

function promisify(fnCallback) {
  return (...args) =>
    new Promise((resolve, reject) => {
      fnCallback(...args, (erro, resultado) => {
        if (erro) {
          reject(erro);
          return;
        }
        resolve(resultado);
      });
    });
}

const buscarDadosPromise = promisify(buscarDadosCallback);

// =========================================================
// DS10 - Sistema de logs assincronos
// =========================================================
class SistemaLogsAssincronos {
  constructor() {
    this._logs = [];
    this._fila = Promise.resolve();
  }

  registrar(level, mensagem, meta = {}) {
    const entrada = {
      id: gerarId("log"),
      level,
      mensagem,
      meta,
      em: new Date().toISOString(),
    };

    const gravacao = this._fila.then(async () => {
      await sleep(80);
      this._logs.push(entrada);
      return entrada;
    });

    // Mesmo com erro em uma gravacao, a fila segue.
    this._fila = gravacao.catch(() => {});
    return gravacao;
  }

  listar() {
    return [...this._logs];
  }
}

async function executarComLog(logger, nomeAcao, acao) {
  try {
    const resultado = await acao();
    await logger.registrar("INFO", `${nomeAcao} executada`, { ok: true });
    return resultado;
  } catch (erro) {
    await logger.registrar("ERROR", erro.message, { acao: nomeAcao });
    throw erro;
  }
}

// =========================================================
// DESAFIO MASTER - Plataforma de cursos
// =========================================================
class PlataformaCursos {
  constructor({ limiteRequisicoes = 2, taxaFalha = 0.2, logger } = {}) {
    this._usuarios = new Map();
    this._credenciais = new Map();
    this._sessoes = new Map();
    this._acessos = new Map();
    this._historico = [];
    this._filaCompras = new FilaAssincrona();
    this._logger = logger || new SistemaLogsAssincronos();
    this._requisicoesAtivas = 0;
    this._limiteRequisicoes = limiteRequisicoes;
    this._taxaFalha = taxaFalha;
    this._catalogo = new Map([
      ["c1", { id: "c1", titulo: "Node.js API", preco: 297 }],
      ["c2", { id: "c2", titulo: "SQL para backend", preco: 197 }],
      ["c3", { id: "c3", titulo: "Arquitetura limpa", preco: 247 }],
    ]);
  }

  async _comLimite(operacao, fn) {
    if (this._requisicoesAtivas >= this._limiteRequisicoes) {
      const erro = new Error("limite de requisicoes simultaneas atingido");
      erro.code = "ERR_RATE_LIMIT";
      await this._logger.registrar("WARN", erro.message, { operacao });
      throw erro;
    }

    this._requisicoesAtivas += 1;
    try {
      await sleep(120);
      return await fn();
    } finally {
      this._requisicoesAtivas -= 1;
    }
  }

  _talvezFalhar(operacao) {
    if (this._taxaFalha > 0 && Math.random() < this._taxaFalha) {
      const erro = new Error(`falha temporaria em ${operacao}`);
      erro.code = "E_SERVER_TEMP";
      throw erro;
    }
  }

  _validarToken(token) {
    const sessao = this._sessoes.get(token);
    if (!sessao) {
      const erro = new Error("token invalido");
      erro.code = "ERR_TOKEN";
      throw erro;
    }
    return sessao.usuario;
  }

  _liberarAcesso(usuarioId, cursoId) {
    const acessos = this._acessos.get(usuarioId) || new Set();
    acessos.add(cursoId);
    this._acessos.set(usuarioId, acessos);
  }

  _registrarHistorico(usuarioId, acao, detalhes = {}) {
    this._historico.push({
      id: gerarId("hist"),
      usuarioId,
      acao,
      detalhes,
      em: new Date().toISOString(),
    });
  }

  async cadastrarUsuario({ nome, email, senha }) {
    return this._comLimite("cadastrarUsuario", async () => {
      if (!nome || !email || !senha) {
        throw new Error("nome, email e senha sao obrigatorios");
      }
      if (this._credenciais.has(email)) {
        throw new Error("email ja cadastrado");
      }

      const usuario = { id: gerarId("usr"), nome, email };
      this._usuarios.set(usuario.id, usuario);
      this._credenciais.set(email, { usuarioId: usuario.id, senha });

      this._registrarHistorico(usuario.id, "CADASTRO");
      await this._logger.registrar("INFO", "usuario cadastrado", {
        usuarioId: usuario.id,
      });
      return usuario;
    });
  }

  async login(email, senha) {
    return this._comLimite("login", async () => {
      const credencial = this._credenciais.get(email);
      if (!credencial || credencial.senha !== senha) {
        throw new Error("credenciais invalidas");
      }

      const usuario = this._usuarios.get(credencial.usuarioId);
      const token = gerarId("token");
      this._sessoes.set(token, { usuario });
      this._registrarHistorico(usuario.id, "LOGIN");
      await this._logger.registrar("INFO", "login efetuado", { usuarioId: usuario.id });

      return token;
    });
  }

  async buscarCursos(token) {
    return this._comLimite("buscarCursos", async () => {
      const usuario = this._validarToken(token);
      this._talvezFalhar("buscarCursos");

      const lista = [...this._catalogo.values()].map((curso) => ({
        id: curso.id,
        titulo: curso.titulo,
        preco: curso.preco,
      }));

      await this._logger.registrar("INFO", "cursos consultados", { usuarioId: usuario.id });
      return lista;
    });
  }

  async listarMeusCursos(token) {
    return this._comLimite("listarMeusCursos", async () => {
      const usuario = this._validarToken(token);
      const ids = [...(this._acessos.get(usuario.id) || new Set())];
      return ids.map((id) => this._catalogo.get(id)).filter(Boolean);
    });
  }

  async comprarCurso(token, cursoId) {
    return this._filaCompras
      .adicionar(() =>
        buscarComRetry(
          () =>
            comTimeout(
              this._comLimite("comprarCurso", async () => {
                const usuario = this._validarToken(token);
                const curso = this._catalogo.get(cursoId);

                if (!curso) {
                  const erro = new Error("curso nao encontrado");
                  erro.code = "ERR_CURSO";
                  throw erro;
                }

                this._talvezFalhar("comprarCurso");
                this._liberarAcesso(usuario.id, curso.id);
                this._registrarHistorico(usuario.id, "COMPRA", { cursoId: curso.id });
                await this._logger.registrar("INFO", "compra concluida", {
                  usuarioId: usuario.id,
                  cursoId: curso.id,
                });

                return {
                  usuarioId: usuario.id,
                  cursoId: curso.id,
                  status: "acesso-liberado",
                };
              }),
              1000,
              "timeout na compra"
            ),
          2,
          150
        )
      )
      .catch(async (erro) => {
        await this._logger.registrar("ERROR", erro.message, { operacao: "comprarCurso" });
        throw erro;
      });
  }

  async painel(token) {
    const [catalogo, meusCursos] = await Promise.all([
      this.buscarCursos(token),
      this.listarMeusCursos(token),
    ]);

    return { catalogo, meusCursos };
  }

  getHistorico() {
    return [...this._historico];
  }

  getLogs() {
    return this._logger.listar();
  }
}

// =========================================================
// Demos
// =========================================================
async function executarDemo(nome, fn) {
  console.log(`\n=== ${nome} ===`);
  try {
    const resultado = await fn();
    if (resultado !== undefined) {
      console.log(resultado);
    }
  } catch (erro) {
    console.error(`[${nome}] erro:`, erro.message);
  }
}

async function runAll() {
  await executarDemo("DS1", async () => buscarUsuario(1));

  await executarDemo("DS2", async () => fluxoEncadeado(1));

  await executarDemo("DS3", async () => carregarPostCompleto(10));

  await executarDemo("DS4", async () => {
    const primeira = await Promise.race([apiLenta(), apiRapida()]);
    const comTempo = await comTimeout(apiRapida(), 1500, "timeout na API rapida");
    return { primeira, comTempo };
  });

  await executarDemo("DS5", async () => {
    const apiInstavel = criarApiInstavel(1);
    return buscarComRetry(apiInstavel, 2, 100);
  });

  await executarDemo("DS6", async () => demoFilaAssincrona());

  await executarDemo("DS7", async () => {
    const tarefas = [
      criarTarefaConcorrente("A", 400),
      criarTarefaConcorrente("B", 300),
      criarTarefaConcorrente("C", 250),
      criarTarefaConcorrente("D", 200),
      criarTarefaConcorrente("E", 150),
      criarTarefaConcorrente("F", 100),
    ];
    return executarComLimite(tarefas, 2);
  });

  await executarDemo("DS8", async () => {
    const requisicao = fazerRequisicaoCancelavel("buscar-relatorio", 800);
    setTimeout(() => requisicao.cancelar(), 250);
    return requisicao.promise;
  });

  await executarDemo("DS9", async () => buscarDadosPromise());

  await executarDemo("DS10", async () => {
    const logger = new SistemaLogsAssincronos();

    await executarComLog(logger, "acao-ok", async () => {
      await sleep(80);
      return "ok";
    });

    try {
      await executarComLog(logger, "acao-falha", async () => {
        await sleep(50);
        throw new Error("falha simulada");
      });
    } catch (_erro) {
      // Erro esperado para demonstrar log resiliente.
    }

    await executarComLog(logger, "acao-final", async () => "continuou");
    return logger.listar();
  });

  await executarDemo("MASTER", async () => {
    const plataforma = new PlataformaCursos({
      limiteRequisicoes: 2,
      taxaFalha: 0, // Altere para > 0 se quiser testar falha temporaria real.
    });

    const usuario = await plataforma.cadastrarUsuario({
      nome: "Lucas",
      email: "lucas@email.com",
      senha: "123456",
    });

    const token = await plataforma.login("lucas@email.com", "123456");
    const painelAntes = await plataforma.painel(token);
    const cursoParaComprar = painelAntes.catalogo[0];
    const compra = await plataforma.comprarCurso(token, cursoParaComprar.id);
    const painelDepois = await plataforma.painel(token);

    return {
      usuario,
      compra,
      meusCursos: painelDepois.meusCursos.map((curso) => curso.titulo),
      historicoTotal: plataforma.getHistorico().length,
      logsTotal: plataforma.getLogs().length,
    };
  });
}

if (require.main === module) {
  runAll().catch((erro) => {
    console.error("erro geral:", erro.message);
  });
}

module.exports = {
  // DS1
  buscarUsuario,
  // DS2
  buscarPedidos,
  buscarDetalhesPedido,
  fluxoEncadeado,
  // DS3
  buscarPost,
  buscarComentarios,
  buscarAutor,
  carregarPostCompleto,
  // DS4
  apiLenta,
  apiRapida,
  timeoutPromise,
  comTimeout,
  // DS5
  buscarComRetry,
  criarApiInstavel,
  // DS6
  FilaAssincrona,
  criarTarefa,
  demoFilaAssincrona,
  // DS7
  executarComLimite,
  criarTarefaConcorrente,
  // DS8
  fazerRequisicaoCancelavel,
  // DS9
  buscarDadosCallback,
  buscarDadosPromise,
  promisify,
  // DS10
  SistemaLogsAssincronos,
  executarComLog,
  // Master
  PlataformaCursos,
  // Runner
  runAll,
};
