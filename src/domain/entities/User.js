
//Classe de dominio para classificar dados do usuário em memoria
//é validações a parte da camada service mais especificas aos dados do usuário
export default class User {
    #id
    #name;
    #email;

    constructor({ id, name, email }) {
        this.#id = id;
        this.setName(name);
        this.setEmail(email);
    }

    getId() {
        return this.#id;
    }

    getName() {
        return this.#name;
    }

    getEmail() {
        return this.#email;
    }

    setEmail(email) {
        if (typeof email !== 'string' || email.trim() === '') {
            throw new Error('nome e email devem está preenchidos');
        }

        this.#email = email.trim();
    }

    setName(name) {
        if (name.trim().length < 3) {
            throw new Error('O nome deve possuir pelo menos 3 caracteres');
        }

        this.#name = name.trim();
    }
}