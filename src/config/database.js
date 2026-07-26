const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

let db;

async function conectarBanco() {
    if (!db) {
        db = await open({
            filename: './banco_ponto_pro.db',
            driver: sqlite3.Database
        });
        // Garante a criação das tabelas no início
        await db.exec(`
            CREATE TABLE IF NOT EXISTS usuarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT,
                email TEXT UNIQUE,
                senha TEXT
            );

            CREATE TABLE IF NOT EXISTS registros_diarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                usuario_id INTEGER,
                data TEXT NOT NULL,
                entrada TEXT,
                saida_cafe TEXT,
                volta_cafe TEXT,
                saida_almoco TEXT,
                volta_almoco TEXT,
                saida_tarde TEXT,
                hora_extra_inicio TEXT,
                hora_extra_fim TEXT,
                total_trabalhado REAL DEFAULT 0,
                hora_extra_total REAL DEFAULT 0,
                created_at TEXT DEFAULT (datetime('now')),
                updated_at TEXT DEFAULT (datetime('now')),
                FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
            );

            CREATE INDEX IF NOT EXISTS idx_registros_usuario_data ON registros_diarios(usuario_id, data);

            -- Tabela de Folha de Pagamento
            CREATE TABLE IF NOT EXISTS folhas_pagamento (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                usuario_id INTEGER,
                competencia TEXT NOT NULL,
                total_horas_normais REAL DEFAULT 0,
                total_horas_extras REAL DEFAULT 0,
                salario_bruto REAL DEFAULT 0,
                valor_hora REAL DEFAULT 0,
                valor_hora_extra REAL DEFAULT 0,
                inss REAL DEFAULT 0,
                irrf REAL DEFAULT 0,
                salario_liquido REAL DEFAULT 0,
                created_at TEXT DEFAULT (datetime('now')),
                FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
            );

            CREATE INDEX IF NOT EXISTS idx_folhas_usuario_competencia ON folhas_pagamento(usuario_id, competencia);
        `);

        // Migração: adicionar coluna salario_mensal se não existir na tabela usuarios
        try {
            await db.run(`ALTER TABLE usuarios ADD COLUMN salario_mensal REAL DEFAULT 0`);
        } catch (e) {
            // Coluna já existe, ignorar
        }
        try {
            await db.run(`ALTER TABLE usuarios ADD COLUMN cargo TEXT DEFAULT 'Funcionário'`);
        } catch (e) {
            // Coluna já existe, ignorar
        }

        // Migração: se a tabela pontos antiga existe e a nova está vazia, faz migração
        const countNew = await db.get('SELECT COUNT(*) as total FROM registros_diarios');
        const oldTable = await db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='pontos'");
        
        if (oldTable && countNew.total === 0) {
            console.log('🔄 Migrando dados da tabela "pontos" para "registros_diarios"...');
            const oldPontos = await db.all('SELECT * FROM pontos ORDER BY usuario_id, data, id');
            
            // Agrupa por usuario_id + data
            const grupos = {};
            oldPontos.forEach(p => {
                const key = p.usuario_id + '|' + p.data;
                if (!grupos[key]) {
                    grupos[key] = {
                        usuario_id: p.usuario_id,
                        data: p.data,
                        entrada: null,
                        saida_cafe: null,
                        volta_cafe: null,
                        saida_almoco: null,
                        volta_almoco: null,
                        saida_tarde: null,
                        hora_extra_inicio: null,
                        hora_extra_fim: null
                    };
                }
                grupos[key][p.tipo] = new Date(p.horario).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            });

            for (const key of Object.keys(grupos)) {
                const g = grupos[key];
                await db.run(
                    `INSERT INTO registros_diarios (usuario_id, data, entrada, saida_cafe, volta_cafe, saida_almoco, volta_almoco, saida_tarde, hora_extra_inicio, hora_extra_fim)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [g.usuario_id, g.data, g.entrada, g.saida_cafe, g.volta_cafe, g.saida_almoco, g.volta_almoco, g.saida_tarde, g.hora_extra_inicio, g.hora_extra_fim]
                );
            }
            console.log(`✅ Migrados ${Object.keys(grupos).length} registros!`);
        }
    }
    return db;
}

module.exports = { conectarBanco };

