const path = require('path');
const express = require('express');
const authRoutes = require('./router/authRouters');
const pontoRoutes = require('./router/pontoRouters');
const folhaRoutes = require('./router/folhaRouters');
const { conectarBanco } = require('./database');

const app = express();
app.use(express.json());

// Serve o arquivo HTML da pasta public de forma automática
app.use(express.static(path.join(__dirname, 'public')));

// Acoplamento de Rotas estruturadas
app.use('/api/auth', authRoutes);
app.use('/api/ponto', pontoRoutes);
app.use('/api/folha', folhaRoutes);

const PORT = 3000;

// Inicializa o banco de dados SQLite na inicialização (apenas se não estiver em teste)
if (process.env.NODE_ENV !== 'test') {
    conectarBanco().then(() => {
        console.log('✅ Banco de dados SQLite conectado!');
        app.listen(PORT, () => {
            console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
        });
    }).catch(err => {
        console.error('❌ Erro ao conectar banco:', err);
    });
}

module.exports = app;
