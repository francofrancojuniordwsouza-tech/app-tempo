const express = require('express');
const router = express.Router();
const pontoController = require('../controllers/pontoController');
const { verificarToken } = require('../authMiddleware');

// CRUD - Registros Diários
router.post('/salvar', verificarToken, pontoController.salvarRegistro);     // CREATE / UPDATE
router.get('/listar', verificarToken, pontoController.listarRegistros);     // READ all
router.get('/buscar/:data', verificarToken, pontoController.buscarRegistro); // READ one by date
router.delete('/deletar/:id', verificarToken, pontoController.deletarRegistro); // DELETE
router.get('/banco-horas', verificarToken, pontoController.buscarBancoHoras);
router.get('/somatorio-30-dias', verificarToken, pontoController.buscarSomatorio30Dias);

module.exports = router;

