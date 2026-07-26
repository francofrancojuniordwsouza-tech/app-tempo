const request = require('supertest');
const app = require('../index'); // Importa nossa API configurada acima
const { conectarBanco } = require('../src/config/database');

describe('Testes de Autenticação', () => {
    // Limpa ou prepara o banco de testes antes de rodar
    beforeAll(async () => {
        const db = await conectarBanco();
        await db.run('DELETE FROM usuarios WHERE email = "teste@email.com"');
    });

    it('Deve cadastrar um novo usuário com sucesso', async () => {
        const res = await request(app)
            .post('/api/auth/cadastro')
            .send({
                nome: "Usuário Teste",
                email: "teste@email.com",
                senha: "senha123"
            });
        
        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('success', true);
    });

    it('Deve falhar ao tentar logar com senha errada', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({
                email: "teste@email.com",
                senha: "senha_errada"
            });
        
        expect(res.statusCode).toEqual(401);
        expect(res.body).toHaveProperty('error');
    });
});