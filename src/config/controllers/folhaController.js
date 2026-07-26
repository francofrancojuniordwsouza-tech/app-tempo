const { conectarBanco } = require('../database');

// ===== TABELAS DE CÁLCULO 2025 =====

// Tabela INSS 2025 (alíquotas progressivas)
function calcularINSS(salarioBruto) {
    let inss = 0;
    
    // Faixas do INSS 2025
    const faixas = [
        { limite: 1518.00, aliquota: 0.075 },      // 1ª faixa: 7,5%
        { limite: 2793.88, aliquota: 0.09 },        // 2ª faixa: 9%
        { limite: 4190.83, aliquota: 0.12 },        // 3ª faixa: 12%
        { limite: 8157.41, aliquota: 0.14 }         // 4ª faixa: 14%
    ];
    
    let salarioRestante = salarioBruto;
    let faixaAnterior = 0;
    
    for (const faixa of faixas) {
        if (salarioRestante <= 0) break;
        
        const baseCalculo = Math.min(salarioRestante, faixa.limite - faixaAnterior);
        inss += baseCalculo * faixa.aliquota;
        salarioRestante -= baseCalculo;
        faixaAnterior = faixa.limite;
    }
    
    // Teto do INSS
    const tetoINSS = 8157.41 * 0.14; // ~1142.04
    return Math.min(inss, tetoINSS);
}

// Tabela IRRF 2025 (com dedução por dependente)
function calcularIRRF(baseCalculo) {
    if (baseCalculo <= 0) return 0;
    
    const faixas = [
        { limite: 2259.20, aliquota: 0, deducao: 0 },
        { limite: 2826.65, aliquota: 0.075, deducao: 169.44 },
        { limite: 3751.05, aliquota: 0.15, deducao: 381.44 },
        { limite: 4664.68, aliquota: 0.225, deducao: 662.77 },
        { limite: Infinity, aliquota: 0.275, deducao: 896.00 }
    ];
    
    for (const faixa of faixas) {
        if (baseCalculo <= faixa.limite) {
            const imposto = (baseCalculo * faixa.aliquota) - faixa.deducao;
            return Math.max(0, imposto);
        }
    }
    
    return 0;
}

// ===== GERAR FOLHA DE PAGAMENTO =====

async function gerarFolha(req, res) {
    const usuarioId = req.usuario.id;
    const { competencia } = req.body; // Formato: "2025-05"
    
    if (!competencia || !/^\d{4}-\d{2}$/.test(competencia)) {
        return res.status(400).json({ error: 'Competência inválida! Use o formato YYYY-MM (ex: 2025-05)' });
    }
    
    try {
        const db = await conectarBanco();
        
        // Buscar dados do usuário (salário)
        const usuario = await db.get('SELECT * FROM usuarios WHERE id = ?', [usuarioId]);
        if (!usuario) {
            return res.status(404).json({ error: 'Usuário não encontrado!' });
        }
        
        const salarioMensal = usuario.salario_mensal || 0;
        if (salarioMensal <= 0) {
            return res.status(400).json({ error: 'Salário mensal não definido! Configure seu salário primeiro.' });
        }
        
        // Verificar se já existe folha para esta competência
        const existente = await db.get(
            'SELECT id FROM folhas_pagamento WHERE usuario_id = ? AND competencia = ?',
            [usuarioId, competencia]
        );
        
        if (existente) {
            return res.status(400).json({ error: `Já existe uma folha gerada para ${competencia}. Remova a existente para gerar novamente.` });
        }
        
        // Determinar o período da competência
        const [ano, mes] = competencia.split('-').map(Number);
        const primeiroDia = `${competencia}-01`;
        const ultimoDia = new Date(ano, mes, 0).toISOString().split('T')[0]; // Último dia do mês
        
        // Buscar registros de ponto do período
        const registros = await db.all(
            `SELECT * FROM registros_diarios 
             WHERE usuario_id = ? AND data >= ? AND data <= ?
             ORDER BY data ASC`,
            [usuarioId, primeiroDia, ultimoDia]
        );
        
        if (registros.length === 0) {
            return res.status(400).json({ error: `Nenhum registro de ponto encontrado para ${competencia}.` });
        }
        
        // Calcular totais
        let totalHorasNormais = 0;
        let totalHorasExtras = 0;
        
        registros.forEach(r => {
            // total_trabalhado e hora_extra_total já vêm calculados do controller de ponto
            totalHorasNormais += r.total_trabalhado || 0;
            totalHorasExtras += r.hora_extra_total || 0;
        });
        
        // Valor da hora (220h = carga horária mensal padrão)
        const valorHora = salarioMensal / 220;
        
        // Hora extra com acréscimo de 50%
        const valorHoraExtra = valorHora * 1.5;
        
        // Salário bruto = horas normais * valor hora + horas extras * valor hora extra
        const salarioBruto = (totalHorasNormais * valorHora) + (totalHorasExtras * valorHoraExtra);
        
        // Descontos
        const inss = calcularINSS(salarioBruto);
        const baseIRRF = salarioBruto - inss;
        const irrf = calcularIRRF(baseIRRF);
        const salarioLiquido = salarioBruto - inss - irrf;
        
        // Salvar no banco
        const result = await db.run(
            `INSERT INTO folhas_pagamento 
                (usuario_id, competencia, total_horas_normais, total_horas_extras, 
                 salario_bruto, valor_hora, valor_hora_extra, inss, irrf, salario_liquido)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [usuarioId, competencia, 
             parseFloat(totalHorasNormais.toFixed(2)), parseFloat(totalHorasExtras.toFixed(2)),
             parseFloat(salarioBruto.toFixed(2)), parseFloat(valorHora.toFixed(2)), 
             parseFloat(valorHoraExtra.toFixed(2)),
             parseFloat(inss.toFixed(2)), parseFloat(irrf.toFixed(2)), 
             parseFloat(salarioLiquido.toFixed(2))]
        );
        
        res.json({
            success: true,
            message: `✅ Folha de pagamento gerada para ${competencia}!`,
            folha: {
                id: result.lastID,
                competencia,
                totalHorasNormais: parseFloat(totalHorasNormais.toFixed(2)),
                totalHorasExtras: parseFloat(totalHorasExtras.toFixed(2)),
                valorHora: parseFloat(valorHora.toFixed(2)),
                valorHoraExtra: parseFloat(valorHoraExtra.toFixed(2)),
                salarioBruto: parseFloat(salarioBruto.toFixed(2)),
                inss: parseFloat(inss.toFixed(2)),
                irrf: parseFloat(irrf.toFixed(2)),
                salarioLiquido: parseFloat(salarioLiquido.toFixed(2)),
                diasTrabalhados: registros.length
            }
        });
        
    } catch (err) {
        console.error('Erro ao gerar folha:', err);
        res.status(500).json({ error: 'Erro ao gerar folha de pagamento: ' + err.message });
    }
}

// ===== LISTAR FOLHAS =====

async function listarFolhas(req, res) {
    const usuarioId = req.usuario.id;
    const db = await conectarBanco();
    
    const folhas = await db.all(
        `SELECT * FROM folhas_pagamento 
         WHERE usuario_id = ?
         ORDER BY competencia DESC`,
        [usuarioId]
    );
    
    const resultado = folhas.map(f => ({
        id: f.id,
        competencia: f.competencia,
        salarioBruto: f.salario_bruto,
        inss: f.inss,
        irrf: f.irrf,
        salarioLiquido: f.salario_liquido,
        totalHorasNormais: f.total_horas_normais,
        totalHorasExtras: f.total_horas_extras,
        createdAt: f.created_at
    }));
    
    res.json(resultado);
}

// ===== DETALHE DA FOLHA =====

async function detalheFolha(req, res) {
    const { id } = req.params;
    const usuarioId = req.usuario.id;
    const db = await conectarBanco();
    
    const folha = await db.get(
        'SELECT * FROM folhas_pagamento WHERE id = ? AND usuario_id = ?',
        [id, usuarioId]
    );
    
    if (!folha) {
        return res.status(404).json({ error: 'Folha de pagamento não encontrada!' });
    }
    
    // Buscar registros de ponto do período para mostrar detalhes
    const [ano, mes] = folha.competencia.split('-').map(Number);
    const primeiroDia = `${folha.competencia}-01`;
    const ultimoDia = new Date(ano, mes, 0).toISOString().split('T')[0];
    
    const registros = await db.all(
        `SELECT data, total_trabalhado, hora_extra_total FROM registros_diarios 
         WHERE usuario_id = ? AND data >= ? AND data <= ?
         ORDER BY data ASC`,
        [usuarioId, primeiroDia, ultimoDia]
    );
    
    res.json({
        folha: {
            id: folha.id,
            competencia: folha.competencia,
            totalHorasNormais: folha.total_horas_normais,
            totalHorasExtras: folha.total_horas_extras,
            valorHora: folha.valor_hora,
            valorHoraExtra: folha.valor_hora_extra,
            salarioBruto: folha.salario_bruto,
            inss: folha.inss,
            irrf: folha.irrf,
            salarioLiquido: folha.salario_liquido,
            createdAt: folha.created_at
        },
        registros: registros.map(r => ({
            data: r.data,
            horasNormais: r.total_trabalhado,
            horasExtras: r.hora_extra_total
        }))
    });
}

// ===== ATUALIZAR SALÁRIO DO USUÁRIO =====

async function atualizarSalario(req, res) {
    const usuarioId = req.usuario.id;
    const { salarioMensal, cargo } = req.body;
    
    if (!salarioMensal || salarioMensal <= 0) {
        return res.status(400).json({ error: 'Salário mensal deve ser maior que zero!' });
    }
    
    try {
        const db = await conectarBanco();
        await db.run(
            'UPDATE usuarios SET salario_mensal = ?, cargo = ? WHERE id = ?',
            [salarioMensal, cargo || 'Funcionário', usuarioId]
        );
        
        res.json({ 
            success: true, 
            message: '✅ Salário atualizado com sucesso!',
            salarioMensal,
            cargo: cargo || 'Funcionário'
        });
    } catch (err) {
        res.status(500).json({ error: 'Erro ao atualizar salário: ' + err.message });
    }
}

// ===== REMOVER FOLHA =====

async function removerFolha(req, res) {
    const { id } = req.params;
    const usuarioId = req.usuario.id;
    const db = await conectarBanco();
    
    const folha = await db.get(
        'SELECT id FROM folhas_pagamento WHERE id = ? AND usuario_id = ?',
        [id, usuarioId]
    );
    
    if (!folha) {
        return res.status(404).json({ error: 'Folha não encontrada!' });
    }
    
    await db.run('DELETE FROM folhas_pagamento WHERE id = ?', [id]);
    res.json({ success: true, message: '🗑️ Folha removida com sucesso!' });
}

// ===== OBTER DADOS DO USUÁRIO (SALÁRIO, CARGO) =====

async function obterUsuario(req, res) {
    const usuarioId = req.usuario.id;
    const db = await conectarBanco();
    
    const usuario = await db.get(
        'SELECT id, nome, email, salario_mensal, cargo FROM usuarios WHERE id = ?',
        [usuarioId]
    );
    
    if (!usuario) {
        return res.status(404).json({ error: 'Usuário não encontrado!' });
    }
    
    res.json({
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        salarioMensal: usuario.salario_mensal || 0,
        cargo: usuario.cargo || 'Funcionário'
    });
}

module.exports = {
    gerarFolha,
    listarFolhas,
    detalheFolha,
    atualizarSalario,
    removerFolha,
    obterUsuario
};

