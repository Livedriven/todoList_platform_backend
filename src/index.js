import { app } from "./bootstrap/bootstrap.js";

const port = 8000;

app.listen(port, (error) => {
    if (error) {
        console.error('Erro ao iniciar o servidor:', error.message);
        process.exit(1);
    }

    console.log('servidor rodando na porta ' + port);
});