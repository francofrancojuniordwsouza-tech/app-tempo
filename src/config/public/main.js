let usuarioLogado = null;
let meuGrafico = null;
let tokenSalvo = localStorage.getItem('token_ponto');
let nomeUsuario = localStorage.getItem('nome_usuario');

// Se o usuário já tiver um token salvo ao abrir a página, entra direto
if (tokenSalvo) {
    configurarTelaDashboard(nomeUsuario);
}

// ===== AUTENTICAÇÃO =====

async function cadastrar() {
    const email = document.getElementById('email').value;
    const senha = document.getElementById('senha').value;
    if (!email || !senha) {
        alert('Preencha email e senha!');
        return;
    }
    const res = await fetch('/api/auth/cadastro', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ nome: "Funcionário", email, senha })
    });
    const dados = await res.json();
    if (dados.success) {
        alert('Conta criada com sucesso! Faça login.');
    } else {
        alert(dados.error || 'Erro ao cadastrar');
    }
}

async function login() {
    const email = document.getElementById('email').value;
    const senha = document.getElementById('senha').value;
    if (!email || !senha) {
        alert('Preencha email e senha!');
        return;
    }
    const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ email, senha })
    });
    const dados = await res.json();
    if(dados.success) {
        localStorage.setItem('token_ponto', dados.token);
        localStorage.setItem('nome_usuario', dados.nome);
        tokenSalvo = dados.token;
        configurarTelaDashboard(dados.nome);
    } else {
        alert(dados.error || 'Erro ao fazer login');
    }
}

// ===== INICIALIZAÇÃO =====

function definirAgora() {
    const agora = new Date();
    const dataStr = agora.toISOString().split('T')[0]; // YYYY-MM-DD
    document.getElementById('input-data').value = dataStr;
    carregarRegistroPorData(dataStr);
}

function configurarTelaDashboard(nome) {
    document.getElementById('boas-vindas').innerText = `👋 Olá, ${nome}!`;
    document.getElementById('tela-auth').classList.add('escondido');
    document.getElementById('tela-dashboard').classList.remove('escondido');
    definirAgora();
    carregarDashboard();
}

function limparFormulario() {
    document.getElementById('input-data').value = '';
    document.getElementById('input-entrada').value = '';
    document.getElementById('input-saida-cafe').value = '';
    document.getElementById('input-volta-cafe').value = '';
    document.getElementById('input-saida-almoco').value = '';
    document.getElementById('input-volta-almoco').value = '';
    document.getElementById('input-saida-tarde').value = '';
    document.getElementById('input-he-inicio').value = '';
    document.getElementById('input-he-fim').value = '';
    document.getElementById('editando-id').value = '';
    document.getElementById('btn-deletar').classList.add('escondido');
    document.getElementById('titulo-formulario').innerText = '📝 Novo Registro';
    document.getElementById('btn-salvar').innerText = '💾 Salvar Registro';
}

// ===== CRUD - SALVAR (INSERT / UPDATE) =====

async function salvarRegistro() {
    const data = document.getElementById('input-data').value;
    if (!data) {
        alert('Selecione uma data!');
        return;
    }

    const body = {
        data: data,
        entrada: document.getElementById('input-entrada').value,
        saida_cafe: document.getElementById('input-saida-cafe').value,
        volta_cafe: document.getElementById('input-volta-cafe').value,
        saida_almoco: document.getElementById('input-saida-almoco').value,
        volta_almoco: document.getElementById('input-volta-almoco').value,
        saida_tarde: document.getElementById('input-saida-tarde').value,
        hora_extra_inicio: document.getElementById('input-he-inicio').value,
        hora_extra_fim: document.getElementById('input-he-fim').value
    };

    try {
        const res = await fetch('/api/ponto/salvar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tokenSalvo}`
            },
            body: JSON.stringify(body)
        });
        const dados = await res.json();

        if (dados.success) {
            alert('✅ ' + dados.message);
            limparFormulario();
            definirAgora(); // Recarrega o formulário com a data de hoje
            carregarDashboard();
        } else {
            alert(dados.error || 'Erro ao salvar');
        }
    } catch (err) {
        alert('Erro de conexão: ' + err.message);
    }
}

// ===== CRUD - CARREGAR REGISTRO POR DATA (para edição) =====

async function carregarRegistroPorData(data) {
    if (!data) return;
    
    try {
        const res = await fetch(`/api/ponto/buscar/${data}`, {
            headers: { 'Authorization': `Bearer ${tokenSalvo}` }
        });
        const dados = await res.json();

        if (dados.exists) {
            document.getElementById('input-entrada').value = dados.entrada || '';
            document.getElementById('input-saida-cafe').value = dados.saida_cafe || '';
            document.getElementById('input-volta-cafe').value = dados.volta_cafe || '';
            document.getElementById('input-saida-almoco').value = dados.saida_almoco || '';
            document.getElementById('input-volta-almoco').value = dados.volta_almoco || '';
            document.getElementById('input-saida-tarde').value = dados.saida_tarde || '';
            document.getElementById('input-he-inicio').value = dados.hora_extra_inicio || '';
            document.getElementById('input-he-fim').value = dados.hora_extra_fim || '';
            document.getElementById('editando-id').value = dados.id || '';
            document.getElementById('btn-deletar').classList.remove('escondido');
            document.getElementById('titulo-formulario').innerText = '✏️ Editando ' + data;
            document.getElementById('btn-salvar').innerText = '📝 Atualizar Registro';
        } else {
            limparFormulario();
            document.getElementById('input-data').value = data;
            document.getElementById('titulo-formulario').innerText = '📝 Novo Registro - ' + data;
            document.getElementById('btn-salvar').innerText = '💾 Salvar Registro';
        }
    } catch (err) {
        console.error('Erro ao buscar registro:', err);
    }
}

// ===== CRUD - DELETAR =====

async function deletarRegistro() {
    const id = document.getElementById('editando-id').value;
    if (!id) {
        alert('Nenhum registro selecionado para deletar.');
        return;
    }

    if (!confirm('Tem certeza que deseja deletar este registro?')) {
        return;
    }

    try {
        const res = await fetch(`/api/ponto/deletar/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${tokenSalvo}` }
        });
        const dados = await res.json();

        if (dados.success) {
            alert('🗑️ ' + dados.message);
            limparFormulario();
            definirAgora();
            carregarDashboard();
        } else {
            alert(dados.error || 'Erro ao deletar');
        }
    } catch (err) {
        alert('Erro de conexão: ' + err.message);
    }
}

// ===== CARREGAR DASHBOARD =====

async function carregarDashboard() {
    try {
        // Carregar lista de registros
        const res = await fetch('/api/ponto/listar', {
            headers: { 'Authorization': `Bearer ${tokenSalvo}` }
        });
        const dados = await res.json();

        const tbody = document.getElementById('tabela-dados');
        tbody.innerHTML = '';

        const datas = [];
        const horas = [];

        dados.forEach(item => {
            datas.push(item.data);
            horas.push(parseFloat(item.totalHoras));

            tbody.innerHTML += `<tr>
                <td>
                    <button class="btn-blue btn-acao" onclick="editarRegistro('${item.data}')" title="Editar">✏️</button>
                </td>
                <td><strong>${item.diaSemana}</strong></td>
                <td>${item.data}</td>
                <td>${item.mes}</td>
                <td>${item.entrada}</td>
                <td>${item.saida_cafe}</td>
                <td>${item.volta_cafe}</td>
                <td>${item.saida_almoco}</td>
                <td>${item.volta_almoco}</td>
                <td>${item.saida_tarde}</td>
                <td>${item.hora_extra_inicio}</td>
                <td>${item.hora_extra_fim}</td>
                <td><strong>${item.total}</strong></td>
                <td class="${item.horaExtra !== '-' ? 'hora-extra-positiva' : ''}">${item.horaExtra}</td>
            </tr>`;
        });

        // Se não há dados
        if (dados.length === 0) {
            tbody.innerHTML = '<tr><td colspan="14" style="text-align:center; padding:20px;">Nenhum registro encontrado. Crie um novo registro acima!</td></tr>';
        }

        // Atualiza gráfico
        if (meuGrafico) meuGrafico.destroy();
        const ctx = document.getElementById('graficoHoras').getContext('2d');
        meuGrafico = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: datas,
                datasets: [{
                    label: 'Horas Diárias',
                    data: horas,
                    backgroundColor: horas.map(h => h > 8 ? '#e74c3c' : '#3498db'),
                    borderRadius: 4
                }]
            },
            options: {
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Horas' }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.parsed.y.toFixed(2) + ' horas';
                            }
                        }
                    }
                }
            }
        });

        // Carregar banco de horas
        carregarBancoHoras();
        carregarSomatorio30Dias();

    } catch (err) {
        console.error('Erro ao carregar dashboard:', err);
    }
}

// ===== EDITAR REGISTRO (clicar na tabela) =====

function editarRegistro(data) {
    document.getElementById('input-data').value = data;
    carregarRegistroPorData(data);
    // Rolar até o formulário
    document.getElementById('card-formulario').scrollIntoView({ behavior: 'smooth' });
}

// ===== BANCO DE HORAS =====

async function carregarBancoHoras() {
    try {
        const res = await fetch('/api/ponto/banco-horas', {
            headers: { 'Authorization': `Bearer ${tokenSalvo}` }
        });
        const dados = await res.json();

        const container = document.getElementById('banco-horas-content');

        if (!dados.meses || dados.meses.length === 0) {
            container.innerHTML = '<p>Nenhum registro encontrado.</p>';
            return;
        }

        let html = `
            <div class="banco-horas-total">
                <span class="badge-total">Total Acumulado: <strong>${dados.totalGeral.formatado}</strong></span>
            </div>
            <table class="tabela-banco-horas">
                <thead>
                    <tr>
                        <th>Mês</th>
                        <th>Dias</th>
                        <th>Horas Extras</th>
                    </tr>
                </thead>
                <tbody>
        `;

        dados.meses.forEach(m => {
            const extraClass = parseFloat(m.horasExtras) > 0 ? 'hora-extra-positiva' : '';
            html += `<tr>
                <td>${m.mesAno}</td>
                <td>${m.dias}</td>
                <td class="${extraClass}">${m.horasExtrasFormatado}</td>
            </tr>`;
        });

        html += '</tbody></table>';
        container.innerHTML = html;

    } catch (err) {
        console.error('Erro ao carregar banco de horas:', err);
        document.getElementById('banco-horas-content').innerHTML = '<p>Erro ao carregar banco de horas.</p>';
    }
}

// ===== LOGOUT =====

function logout() {
    localStorage.clear();
    location.reload();
}

// ===== SOMATÓRIO 30 DIAS =====

async function carregarSomatorio30Dias() {
    try {
        const res = await fetch('/api/ponto/somatorio-30-dias', {
            headers: { 'Authorization': `Bearer ${tokenSalvo}` }
        });
        const dados = await res.json();

        const container = document.getElementById('somatorio-30-dias-content');

        if (!dados.detalhes || dados.detalhes.length === 0) {
            container.innerHTML = '<p>Nenhum registro nos últimos 30 dias.</p>';
            return;
        }

        let html = `
            <div class="somatorio-cards">
                <div class="stat-card">
                    <span class="stat-label">Total de Horas</span>
                    <span class="stat-value">${dados.total.formatado}</span>
                </div>
                <div class="stat-card">
                    <span class="stat-label">Média / Dia</span>
                    <span class="stat-value">${dados.media.formatado}</span>
                </div>
                <div class="stat-card">
                    <span class="stat-label">Horas Extras</span>
                    <span class="stat-value hora-extra-positiva">${dados.extras.formatado}</span>
                </div>
                <div class="stat-card">
                    <span class="stat-label">Dias Registrados</span>
                    <span class="stat-value">${dados.dias.total}/${dados.dias.uteis} úteis</span>
                </div>
            </div>
            <div style="margin-top: 10px; font-size: 0.85em; color: #888; text-align: center;">
                Período: ${dados.periodo.inicio} até ${dados.periodo.fim}
            </div>
        `;

        // Se mais de 1 dia, mostrar tabela resumo dos últimos 7
        if (dados.detalhes.length > 1) {
            html += `<h4 style="margin: 15px 0 5px 0;">Últimos dias</h4>
            <table class="tabela-banco-horas">
                <thead><tr><th>Data</th><th>Dia</th><th>Horas</th><th>Extra</th></tr></thead>
                <tbody>`;
            dados.detalhes.slice(0, 7).forEach(d => {
                html += `<tr>
                    <td>${d.data}</td>
                    <td>${d.diaSemana}</td>
                    <td>${d.formatado}</td>
                    <td class="${d.extra !== '-' ? 'hora-extra-positiva' : ''}">${d.extra}</td>
                </tr>`;
            });
            html += '</tbody></table>';
        }

        container.innerHTML = html;

    } catch (err) {
        console.error('Erro ao carregar somatório 30 dias:', err);
        document.getElementById('somatorio-30-dias-content').innerHTML = '<p>Erro ao carregar dados.</p>';
    }
}

// ===== FOLHA DE PAGAMENTO =====

// Configurar mês atual no input de competência
function configurarCompetenciaAtual() {
    const agora = new Date();
    const mesAno = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}`;
    document.getElementById('input-competencia').value = mesAno;
}

// Abrir/Fechar configuração de salário
function abrirModalSalario() {
    document.getElementById('config-salario').classList.remove('escondido');
    carregarDadosSalario();
}

function fecharModalSalario() {
    document.getElementById('config-salario').classList.add('escondido');
}

// Carregar dados do salário
async function carregarDadosSalario() {
    try {
        const res = await fetch('/api/folha/meus-dados', {
            headers: { 'Authorization': `Bearer ${tokenSalvo}` }
        });
        const dados = await res.json();

        if (dados.salarioMensal > 0) {
            document.getElementById('input-salario').value = dados.salarioMensal;
            document.getElementById('input-cargo').value = dados.cargo || 'Funcionário';

            const valorHora = dados.salarioMensal / 220;
            document.getElementById('info-salario').innerHTML = `
                <div class="salario-info-cards">
                    <div class="stat-card">
                        <span class="stat-label">Salário Mensal</span>
                        <span class="stat-value">R$ ${dados.salarioMensal.toFixed(2)}</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-label">Cargo</span>
                        <span class="stat-value" style="font-size:1em;">${dados.cargo || 'Funcionário'}</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-label">Valor Hora</span>
                        <span class="stat-value">R$ ${valorHora.toFixed(2)}</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-label">Valor Hora Extra (50%)</span>
                        <span class="stat-value hora-extra-positiva">R$ ${(valorHora * 1.5).toFixed(2)}</span>
                    </div>
                </div>
            `;
        } else {
            document.getElementById('info-salario').innerHTML = `
                <div class="alerta">
                    ⚠️ Salário ainda não configurado! Clique em "⚙️ Configurar Salário" para definir.
                </div>
            `;
        }
    } catch (err) {
        console.error('Erro ao carregar dados salariais:', err);
        document.getElementById('info-salario').innerHTML = '<p>Erro ao carregar dados.</p>';
    }
}

// Salvar salário
async function salvarSalario() {
    const salarioMensal = parseFloat(document.getElementById('input-salario').value);
    const cargo = document.getElementById('input-cargo').value || 'Funcionário';

    if (!salarioMensal || salarioMensal <= 0) {
        alert('Informe um salário válido!');
        return;
    }

    try {
        const res = await fetch('/api/folha/atualizar-salario', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tokenSalvo}`
            },
            body: JSON.stringify({ salarioMensal, cargo })
        });
        const dados = await res.json();

        if (dados.success) {
            alert('✅ ' + dados.message);
            fecharModalSalario();
            carregarDadosSalario();
            carregarFolhas();
        } else {
            alert(dados.error || 'Erro ao salvar');
        }
    } catch (err) {
        alert('Erro de conexão: ' + err.message);
    }
}

// Gerar folha de pagamento
async function gerarFolha() {
    const competencia = document.getElementById('input-competencia').value;
    if (!competencia) {
        alert('Selecione a competência (mês/ano)!');
        return;
    }

    if (!confirm(`Deseja gerar a folha de pagamento para ${competencia}?`)) {
        return;
    }

    try {
        const res = await fetch('/api/folha/gerar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tokenSalvo}`
            },
            body: JSON.stringify({ competencia })
        });
        const dados = await res.json();

        if (dados.success) {
            alert('✅ ' + dados.message);
            carregarFolhas();

            // Mostrar resumo rápido
            const f = dados.folha;
            alert(
                `📄 RESUMO DA FOLHA ${f.competencia}\n\n` +
                `Horas Normais: ${f.totalHorasNormais}h\n` +
                `Horas Extras: ${f.totalHorasExtras}h\n` +
                `Salário Bruto: R$ ${f.salarioBruto.toFixed(2)}\n` +
                `INSS: -R$ ${f.inss.toFixed(2)}\n` +
                `IRRF: -R$ ${f.irrf.toFixed(2)}\n` +
                `\n💰 Salário Líquido: R$ ${f.salarioLiquido.toFixed(2)}`
            );
        } else {
            alert(dados.error || 'Erro ao gerar folha');
        }
    } catch (err) {
        alert('Erro de conexão: ' + err.message);
    }
}

// Carregar histórico de folhas
async function carregarFolhas() {
    try {
        const res = await fetch('/api/folha/listar', {
            headers: { 'Authorization': `Bearer ${tokenSalvo}` }
        });
        const folhas = await res.json();

        const tbody = document.getElementById('tabela-folhas');
        tbody.innerHTML = '';

        if (folhas.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:20px;">Nenhuma folha gerada. Configure seu salário e gere a primeira folha!</td></tr>';
            return;
        }

        folhas.forEach(f => {
            tbody.innerHTML += `
                <tr>
                    <td>
                        <button class="btn-blue btn-acao" onclick="verDetalheFolha(${f.id})" title="Ver Detalhes">👁️</button>
                        <button class="btn-red btn-acao" onclick="removerFolha(${f.id})" title="Remover">🗑️</button>
                    </td>
                    <td><strong>${f.competencia}</strong></td>
                    <td>${f.totalHorasNormais}h</td>
                    <td class="${f.totalHorasExtras > 0 ? 'hora-extra-positiva' : ''}">${f.totalHorasExtras}h</td>
                    <td>R$ ${f.salarioBruto.toFixed(2)}</td>
                    <td class="desconto">-R$ ${f.inss.toFixed(2)}</td>
                    <td class="desconto">-R$ ${f.irrf.toFixed(2)}</td>
                    <td style="font-weight: bold; color: #2ecc71;">R$ ${f.salarioLiquido.toFixed(2)}</td>
                </tr>
            `;
        });
    } catch (err) {
        console.error('Erro ao carregar folhas:', err);
        document.getElementById('tabela-folhas').innerHTML = '<tr><td colspan="8" style="text-align:center; padding:20px;">Erro ao carregar folhas.</td></tr>';
    }
}

// Ver detalhe da folha
async function verDetalheFolha(id) {
    try {
        const res = await fetch(`/api/folha/detalhe/${id}`, {
            headers: { 'Authorization': `Bearer ${tokenSalvo}` }
        });
        const dados = await res.json();

        const f = dados.folha;
        const registros = dados.registros || [];

        let html = `
            <div class="detalhe-folha">
                <div class="folha-header">
                    <div class="folha-competencia">📅 ${f.competencia}</div>
                    <div class="folha-data">Emitida em: ${new Date(f.createdAt).toLocaleString('pt-BR')}</div>
                </div>

                <div class="folha-tabela-valores">
                    <div class="folha-linha">
                        <span>Salário Bruto</span>
                        <span class="valor-positivo">R$ ${f.salarioBruto.toFixed(2)}</span>
                    </div>
                    <div class="folha-linha">
                        <span>Horas Normais (${f.totalHorasNormais}h x R$ ${f.valorHora.toFixed(2)})</span>
                        <span class="valor-positivo">R$ ${(f.totalHorasNormais * f.valorHora).toFixed(2)}</span>
                    </div>
                    <div class="folha-linha">
                        <span>Horas Extras (${f.totalHorasExtras}h x R$ ${f.valorHoraExtra.toFixed(2)})</span>
                        <span class="valor-positivo">R$ ${(f.totalHorasExtras * f.valorHoraExtra).toFixed(2)}</span>
                    </div>
                    <div class="folha-divisor"></div>
                    <div class="folha-linha">
                        <span>INSS</span>
                        <span class="valor-negativo">-R$ ${f.inss.toFixed(2)}</span>
                    </div>
                    <div class="folha-linha">
                        <span>IRRF</span>
                        <span class="valor-negativo">-R$ ${f.irrf.toFixed(2)}</span>
                    </div>
                    <div class="folha-divisor"></div>
                    <div class="folha-linha folha-total">
                        <span>💰 Salário Líquido</span>
                        <span class="valor-liquido">R$ ${f.salarioLiquido.toFixed(2)}</span>
                    </div>
                </div>

                <details class="folha-detalhe-registros">
                    <summary style="cursor:pointer; font-weight:600; margin-top:15px;">
                        📋 Ver detalhamento de dias (${registros.length} dias)
                    </summary>
                    <div class="overflow-x-auto" style="margin-top:10px;">
                        <table>
                            <thead>
                                <tr>
                                    <th>Data</th>
                                    <th>Horas Normais</th>
                                    <th>Horas Extras</th>
                                </tr>
                            </thead>
                            <tbody>
        `;

        registros.forEach(r => {
            html += `<tr>
                <td>${r.data}</td>
                <td>${r.horasNormais.toFixed(2)}h</td>
                <td class="${r.horasExtras > 0 ? 'hora-extra-positiva' : ''}">${r.horasExtras.toFixed(2)}h</td>
            </tr>`;
        });

        html += `
                            </tbody>
                        </table>
                    </div>
                </details>
            </div>
        `;

        document.getElementById('detalhe-folha-content').innerHTML = html;
        document.getElementById('modal-detalhe-folha').classList.remove('escondido');

    } catch (err) {
        console.error('Erro ao carregar detalhe da folha:', err);
        alert('Erro ao carregar detalhes da folha.');
    }
}

// Fechar modal detalhe
function fecharModalDetalhe() {
    document.getElementById('modal-detalhe-folha').classList.add('escondido');
}

// Remover folha
async function removerFolha(id) {
    if (!confirm('Tem certeza que deseja remover esta folha de pagamento?')) {
        return;
    }

    try {
        const res = await fetch(`/api/folha/remover/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${tokenSalvo}` }
        });
        const dados = await res.json();

        if (dados.success) {
            alert('🗑️ ' + dados.message);
            carregarFolhas();
        } else {
            alert(dados.error || 'Erro ao remover');
        }
    } catch (err) {
        alert('Erro de conexão: ' + err.message);
    }
}

