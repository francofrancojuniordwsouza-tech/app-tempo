const { conectarBanco } = require('../database');

// Funções auxiliares
function formatarHoraMinuto(dataStr) {
    if (!dataStr) return null;
    // Se já veio no formato HH:MM, retorna direto
    if (/^\d{2}:\d{2}$/.test(dataStr)) return dataStr;
    // Se veio ISO, converte
    try {
        const d = new Date(dataStr);
        if (isNaN(d.getTime())) return dataStr;
        return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } catch {
        return dataStr;
    }
}

function calcularTotalMinutos(registro) {
    let totalMin = 0;

    // Período 1: Entrada → Saída Café
    if (registro.entrada && registro.saida_cafe) {
        totalMin += diffMinutosString(registro.entrada, registro.saida_cafe);
    }
    // Período 2: Volta Café → Saída Almoço
    if (registro.volta_cafe && registro.saida_almoco) {
        totalMin += diffMinutosString(registro.volta_cafe, registro.saida_almoco);
    }
    // Período 3: Volta Almoço → Saída Tarde
    if (registro.volta_almoco && registro.saida_tarde) {
        totalMin += diffMinutosString(registro.volta_almoco, registro.saida_tarde);
    }
    // Se não tem saída_tarde mas tem hora_extra_fim, usa até HE fim
    if (registro.volta_almoco && !registro.saida_tarde && registro.hora_extra_fim) {
        totalMin += diffMinutosString(registro.volta_almoco, registro.hora_extra_fim);
    }
    // Se só tem entrada e saída_tarde (caso simples sem intervalos)
    if (registro.entrada && registro.saida_tarde && !registro.saida_cafe && !registro.volta_almoco) {
        totalMin += diffMinutosString(registro.entrada, registro.saida_tarde);
    }

    return totalMin;
}

function diffMinutosString(horaInicio, horaFim) {
    if (!horaInicio || !horaFim) return 0;
    const [h1, m1] = horaInicio.split(':').map(Number);
    const [h2, m2] = horaFim.split(':').map(Number);
    return (h2 * 60 + m2) - (h1 * 60 + m1);
}

function formatarMinutos(min) {
    if (min <= 0) return '0h 0m';
    return `${Math.floor(min / 60)}h ${min % 60}m`;
}

function obterDiaSemana(dataStr) {
    const dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const d = new Date(dataStr + 'T12:00:00');
    return dias[d.getDay()];
}

function obterMes(dataStr) {
    const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const d = new Date(dataStr + 'T12:00:00');
    return meses[d.getMonth()];
}

// ========== CRUD ==========

// CREATE / UPDATE - Inserir ou atualizar registro de um dia
async function salvarRegistro(req, res) {
    const { data, entrada, saida_cafe, volta_cafe, saida_almoco, volta_almoco, saida_tarde, hora_extra_inicio, hora_extra_fim } = req.body;
    const usuarioId = req.usuario.id;

    if (!data) {
        return res.status(400).json({ error: 'Data é obrigatória!' });
    }

    const db = await conectarBanco();

    // Verifica se já existe registro para este dia
    const existente = await db.get(
        'SELECT id FROM registros_diarios WHERE usuario_id = ? AND data = ?',
        [usuarioId, data]
    );

    // Prepara os valores (formata hora se necessário)
    const vals = {
        entrada: formatarHoraMinuto(entrada),
        saida_cafe: formatarHoraMinuto(saida_cafe),
        volta_cafe: formatarHoraMinuto(volta_cafe),
        saida_almoco: formatarHoraMinuto(saida_almoco),
        volta_almoco: formatarHoraMinuto(volta_almoco),
        saida_tarde: formatarHoraMinuto(saida_tarde),
        hora_extra_inicio: formatarHoraMinuto(hora_extra_inicio),
        hora_extra_fim: formatarHoraMinuto(hora_extra_fim)
    };

    // Calcula totais
    const totalMin = calcularTotalMinutos(vals);
    const extraMin = Math.max(0, totalMin - 480); // > 8h = 480min
    const totalHoras = (totalMin / 60);
    const extraHoras = (extraMin / 60);

    if (existente) {
        // UPDATE
        await db.run(
            `UPDATE registros_diarios SET 
                entrada = ?, saida_cafe = ?, volta_cafe = ?, saida_almoco = ?, 
                volta_almoco = ?, saida_tarde = ?, hora_extra_inicio = ?, hora_extra_fim = ?,
                total_trabalhado = ?, hora_extra_total = ?, updated_at = datetime('now')
             WHERE id = ?`,
            [vals.entrada, vals.saida_cafe, vals.volta_cafe, vals.saida_almoco,
             vals.volta_almoco, vals.saida_tarde, vals.hora_extra_inicio, vals.hora_extra_fim,
             totalHoras, extraHoras, existente.id]
        );
        res.json({ success: true, message: 'Registro atualizado com sucesso!', id: existente.id });
    } else {
        // INSERT
        const result = await db.run(
            `INSERT INTO registros_diarios 
                (usuario_id, data, entrada, saida_cafe, volta_cafe, saida_almoco, 
                 volta_almoco, saida_tarde, hora_extra_inicio, hora_extra_fim,
                 total_trabalhado, hora_extra_total)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [usuarioId, data, vals.entrada, vals.saida_cafe, vals.volta_cafe, vals.saida_almoco,
             vals.volta_almoco, vals.saida_tarde, vals.hora_extra_inicio, vals.hora_extra_fim,
             totalHoras, extraHoras]
        );
        res.json({ success: true, message: 'Registro criado com sucesso!', id: result.lastID });
    }
}

// READ - Listar todos os registros
async function listarRegistros(req, res) {
    const usuarioId = req.usuario.id;
    const db = await conectarBanco();

    const registros = await db.all(
        `SELECT * FROM registros_diarios 
         WHERE usuario_id = ? 
         ORDER BY data DESC`,
        [usuarioId]
    );

    const resultado = registros.map(r => {
        const totalMin = calcularTotalMinutos(r);
        const extraMin = Math.max(0, totalMin - 480);
        const totalFormatado = formatarMinutos(totalMin);
        const extraFormatado = extraMin > 0 ? formatarMinutos(extraMin) : '-';

        return {
            id: r.id,
            data: r.data,
            diaSemana: obterDiaSemana(r.data),
            mes: obterMes(r.data),
            entrada: r.entrada || '-',
            saida_cafe: r.saida_cafe || '-',
            volta_cafe: r.volta_cafe || '-',
            saida_almoco: r.saida_almoco || '-',
            volta_almoco: r.volta_almoco || '-',
            saida_tarde: r.saida_tarde || '-',
            hora_extra_inicio: r.hora_extra_inicio || '-',
            hora_extra_fim: r.hora_extra_fim || '-',
            total: totalFormatado,
            totalHoras: (totalMin / 60).toFixed(2),
            horaExtra: extraFormatado,
            horaExtraDecimal: extraMin > 0 ? (extraMin / 60).toFixed(2) : 0
        };
    });

    res.json(resultado);
}

// READ - Buscar um registro específico por data
async function buscarRegistro(req, res) {
    const { data } = req.params;
    const usuarioId = req.usuario.id;
    const db = await conectarBanco();

    const registro = await db.get(
        'SELECT * FROM registros_diarios WHERE usuario_id = ? AND data = ?',
        [usuarioId, data]
    );

    if (!registro) {
        return res.json({ exists: false, data: data });
    }

    res.json({
        exists: true,
        id: registro.id,
        data: registro.data,
        entrada: registro.entrada || '',
        saida_cafe: registro.saida_cafe || '',
        volta_cafe: registro.volta_cafe || '',
        saida_almoco: registro.saida_almoco || '',
        volta_almoco: registro.volta_almoco || '',
        saida_tarde: registro.saida_tarde || '',
        hora_extra_inicio: registro.hora_extra_inicio || '',
        hora_extra_fim: registro.hora_extra_fim || ''
    });
}

// DELETE - Deletar um registro
async function deletarRegistro(req, res) {
    const { id } = req.params;
    const usuarioId = req.usuario.id;
    const db = await conectarBanco();

    const registro = await db.get(
        'SELECT id FROM registros_diarios WHERE id = ? AND usuario_id = ?',
        [id, usuarioId]
    );

    if (!registro) {
        return res.status(404).json({ error: 'Registro não encontrado!' });
    }

    await db.run('DELETE FROM registros_diarios WHERE id = ?', [id]);
    res.json({ success: true, message: 'Registro deletado com sucesso!' });
}

// SOMATÓRIO 30 DIAS - Calcular total de horas trabalhadas nos últimos 30 dias
async function buscarSomatorio30Dias(req, res) {
    const usuarioId = req.usuario.id;
    const db = await conectarBanco();

    // Calcula a data de 30 dias atrás
    const hoje = new Date();
    const trintaDiasAtras = new Date(hoje);
    trintaDiasAtras.setDate(trintaDiasAtras.getDate() - 30);
    const dataLimite = trintaDiasAtras.toISOString().split('T')[0]; // YYYY-MM-DD

    const registros = await db.all(
        `SELECT * FROM registros_diarios 
         WHERE usuario_id = ? AND data >= ? 
         ORDER BY data ASC`,
        [usuarioId, dataLimite]
    );

    let totalMinutos = 0;
    let totalExtrasMin = 0;
    let diasComRegistro = 0;
    let diasUteis = 0;
    const diasSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

    const detalhes = registros.map(r => {
        const min = calcularTotalMinutos(r);
        const extraMin = Math.max(0, min - 480);
        const d = new Date(r.data + 'T12:00:00');
        const diaSemana = diasSemana[d.getDay()];
        
        totalMinutos += min;
        totalExtrasMin += extraMin;
        diasComRegistro++;
        if (d.getDay() >= 1 && d.getDay() <= 5) diasUteis++;

        return {
            data: r.data,
            diaSemana,
            minutos: min,
            formatado: formatarMinutos(min),
            extra: extraMin > 0 ? formatarMinutos(extraMin) : '-'
        };
    });

    const mediaMinutos = diasComRegistro > 0 ? totalMinutos / diasComRegistro : 0;
    const mediaHoras = (mediaMinutos / 60);

    res.json({
        periodo: {
            inicio: dataLimite,
            fim: hoje.toISOString().split('T')[0],
            label: `${dataLimite} até ${hoje.toISOString().split('T')[0]}`
        },
        total: {
            minutos: totalMinutos,
            horas: (totalMinutos / 60).toFixed(2),
            formatado: formatarMinutos(totalMinutos)
        },
        media: {
            minutos: Math.round(mediaMinutos),
            horas: mediaHoras.toFixed(2),
            formatado: formatarMinutos(Math.round(mediaMinutos))
        },
        extras: {
            minutos: totalExtrasMin,
            horas: (totalExtrasMin / 60).toFixed(2),
            formatado: formatarMinutos(totalExtrasMin)
        },
        dias: {
            total: diasComRegistro,
            uteis: diasUteis
        },
        detalhes: detalhes.reverse() // Mais recentes primeiro
    });
}

// BANCO DE HORAS - Calcular banco de horas acumulado
async function buscarBancoHoras(req, res) {
    const usuarioId = req.usuario.id;
    const db = await conectarBanco();

    const registros = await db.all(
        'SELECT * FROM registros_diarios WHERE usuario_id = ? ORDER BY data ASC',
        [usuarioId]
    );

    // Agrupa por mês-ano
    const meses = {};
    registros.forEach(r => {
        const d = new Date(r.data + 'T12:00:00');
        const mesAno = `${d.getMonth() + 1}/${d.getFullYear()}`;
        if (!meses[mesAno]) meses[mesAno] = { totalMin: 0, dias: 0 };

        const totalMin = calcularTotalMinutos(r);
        const extraMin = Math.max(0, totalMin - 480);
        meses[mesAno].totalMin += extraMin;
        meses[mesAno].dias++;
    });

    const resultadoMeses = Object.keys(meses).sort().map(mesAno => {
        const m = meses[mesAno];
        return {
            mesAno,
            dias: m.dias,
            horasExtras: (m.totalMin / 60).toFixed(2),
            horasExtrasFormatado: formatarMinutos(m.totalMin)
        };
    });

    let totalGeralMin = 0;
    resultadoMeses.forEach(m => {
        totalGeralMin += parseFloat(m.horasExtras) * 60;
    });

    res.json({
        meses: resultadoMeses,
        totalGeral: {
            horas: (totalGeralMin / 60).toFixed(2),
            formatado: formatarMinutos(totalGeralMin)
        }
    });
}

module.exports = {
    salvarRegistro,
    listarRegistros,
    buscarRegistro,
    deletarRegistro,
    buscarSomatorio30Dias,
    buscarBancoHoras
};

