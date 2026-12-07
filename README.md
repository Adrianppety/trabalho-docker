# Lista de tarefas com Docker Compose

**Engenharia de Software II | Adrian Pety**

A página permite cadastrar, listar, concluir, reabrir e excluir tarefas.

## Como rodar

Com o Docker Desktop aberto, execute este comando no terminal, dentro da pasta do projeto.

```powershell
docker compose up --build --wait
```

Abra [localhost:8080](http://localhost:8080). Para parar, use `docker compose down`. As tarefas ficam salvas no volume do Redis.

## Serviços

- **Nginx** recebe os acessos do navegador e encaminha para o Node.js.
- **Node.js** exibe a página e processa as ações.
- **Redis** guarda as tarefas.

## Testes

- Usei o exemplo [Nginx, Node.js e Redis](https://github.com/docker/awesome-compose/tree/master/nginx-nodejs-redis) como base. Troquei o contador de visitas por uma lista de tarefas e adicionei um volume para guardar os dados.
- Nos testes locais, os contadores desse exemplo e do [Flask com Redis](https://github.com/docker/awesome-compose/tree/master/flask-redis) passaram de 1 para 2.
- Validei os três arquivos do Compose e confirmei que as tarefas continuaram salvas após reiniciar o Redis local. O teste com os três contêineres juntos ficou pendente.

## Como eu usaria Docker

No meu projeto de karatê, eu usaria o Docker Compose para subir a API e o PostgreSQL com um comando. Assim, cada pessoa pode testar o cadastro de alunos e o controle de presença com as mesmas versões dos serviços. O volume permite recriar os contêineres mantendo os dados.
