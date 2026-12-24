
import { AppError } from '../domain/errors/AppError.js';

// Os 4 parâmetros são obrigatórios para o Express reconhecer
// esta função como um middleware de tratamento de erros.
export function errorMiddleware(err, req, res, _next) {

    // 1. Erros esperados da aplicação (AppError)
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            code: err.code,
            message: err.message,
        });
    }

    // 2. JSON malformado enviado pelo cliente
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            code: 'INVALID_JSON',
            message: 'O JSON enviado na requisição é inválido.',
        });
    }

    // 3. Erros conhecidos do MySQL

    // Registro duplicado (UNIQUE)
    if (err?.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            code: 'CONFLICT',
            message: 'Já existe um registro com esses dados.',
        });
    }

    if (err?.code === 'ER_SIGNAL_EXCEPTION') {
        const message = err.sqlMessage || 'Dados inválidos.';
        const isNotFound = message.toLowerCase().includes('não encontrad');

        return res.status(isNotFound ? 404 : 400).json({
            code: isNotFound ? 'NOT_FOUND' : 'BUSINESS_RULE_VIOLATION',
            message,
        });
    }

    // Referência a um registro inexistente (FOREIGN KEY)
    if (err?.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({
            code: 'INVALID_REFERENCE',
            message: 'A referência informada não existe.',
        });
    }

    // Tentativa de excluir um registro que possui dependências
    if (err?.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({
            code: 'RESOURCE_IN_USE',
            message: 'Não é possível excluir este registro porque existem outros registros vinculados a ele.',
        });
    }

    // Valor ultrapassou o tamanho permitido pela coluna
    if (err?.code === 'ER_DATA_TOO_LONG') {
        return res.status(400).json({
            code: 'DATA_TOO_LONG',
            message: 'Um ou mais campos ultrapassaram o tamanho permitido.',
        });
    }

    // Valor incompatível com o tipo de dado esperado
    if (
        err?.code === 'ER_TRUNCATED_WRONG_VALUE' ||
        err?.code === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD' ||
        err?.code === 'ER_INCORRECT_TYPE'
    ) {
        return res.status(400).json({
            code: 'INVALID_FORMAT',
            message: 'Um ou mais campos possuem um formato inválido.',
        });
    }

    // 4. Fallback: erro inesperado
    console.error('[UNEXPECTED_ERROR]', err);

    return res.status(500).json({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Erro interno do servidor.',
    });
}
