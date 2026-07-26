const express = require('express');
const router = express.Router();
const folhaController = require('../controllers/folhaController');
const { verificarToken } = require('../authMiddleware');

router.get('/meus-dados', verificarToken, folhaController.obterUsuario);
router.post('/atualizar-salario', verificarToken, folhaController.atualizarSalario);
router.post('/gerar', verificarToken, folhaController.gerarFolha);
router.get('/listar', verificarToken, folhaController.listarFolhas);
router.get('/detalhe/:id', verificarToken, folhaController.detalheFolha);
router.delete('/remover/:id', verificarToken, folhaController.removerFolha);

module.exports = router;

