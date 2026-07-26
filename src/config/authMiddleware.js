const jwt = require('jsonwebtoken');
const SECRET_KEY = 'SUA_CHAVE_SECRETA_MUITO_SEGURA'; // Use variáveis de ambiente em produção

function verificarToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Padrão "Bearer TOKEN"

    if (!token) {
        return res.status(401).json({ error: 'Acesso negado. Token não fornecido.' });
    }

    try {
        const verificado = jwt.verify(token, SECRET_KEY);
        req.usuario = verificado; // Injeta os dados do usuário logado na requisição
        next(); // Autoriza a execução da rota
    } catch (err) {
        res.status(403).json({ error: 'Token inválido ou expirado.' });
    }
}

module.exports = { verificarToken, SECRET_KEY };
