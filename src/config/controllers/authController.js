const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { conectarBanco } = require('../database');
const { SECRET_KEY } = require('../authMiddleware');

async function cadastrar(req, res) {
    const { nome, email, senha } = req.body;
    try {
        const db = await conectarBanco();
        const senhaCripto = await bcrypt.hash(senha, 10);
        await db.run('INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)', [nome, email, senhaCripto]);
        res.json({ success: true, message: 'Usuário cadastrado com sucesso!' });
    } catch (err) {
        res.status(400).json({ error: 'Erro ao cadastrar usuário: ' + err.message });
    }
}

async function login(req, res) {
    const { email, senha } = req.body;

    try {
        const db = await conectarBanco();
        const usuario = await db.get('SELECT * FROM usuarios WHERE email = ?', [email]);

        if (usuario && (await bcrypt.compare(senha, usuario.senha))) {
            const token = jwt.sign({ id: usuario.id, nome: usuario.nome }, SECRET_KEY, { expiresIn: '8h' });
            res.json({ success: true, token, usuarioId: usuario.id, nome: usuario.nome });
        } else {
            res.status(401).json({ error: 'E-mail ou senha inválidos.' });
        }
    } catch (err) {
        res.status(500).json({ error: 'Erro interno do servidor.' });
    }
}

async function alterarSenha(req, res) {
    const { senhaAntiga, novaSenha } = req.body;
    const usuarioId = req.usuario.id;

    try {
        const db = await conectarBanco();
        const usuario = await db.get('SELECT * FROM usuarios WHERE id = ?', [usuarioId]);

        if (usuario && (await bcrypt.compare(senhaAntiga, usuario.senha))) {
            const novaSenhaCripto = await bcrypt.hash(novaSenha, 10);
            await db.run('UPDATE usuarios SET senha = ? WHERE id = ?', [novaSenhaCripto, usuarioId]);
            res.json({ success: true, message: 'Senha alterada com sucesso!' });
        } else {
            res.status(401).json({ error: 'Senha antiga incorreta.' });
        }
    } catch (err) {
        res.status(500).json({ error: 'Erro ao alterar senha.' });
    }
}

module.exports = { cadastrar, login, alterarSenha };


    
