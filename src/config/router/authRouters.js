const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verificarToken } = require('../authMiddleware');

router.post('/cadastro', authController.cadastrar);
router.post('/login', authController.login);
router.put('/alterar-senha', verificarToken, authController.alterarSenha); // Nova rota protegida
module.exports = router;