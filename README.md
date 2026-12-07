# Lista de tarefas com Docker Compose

**Engenharia de Software II · Adrian Pety**

A aplicação permite cadastrar, listar, concluir, reabrir e excluir tarefas. O **Nginx** recebe os acessos do navegador e encaminha as requisições para o **Node.js**. O Node.js serve a página e a API. O **Redis** armazena as tarefas em um volume, que conserva os dados quando os contêineres são recriados.

## Como executar

Com o motor Linux do Docker Desktop em execução, abra `Executar-e-testar.cmd`. O script testa os dois exemplos e a lista de tarefas. Ao final, use **Win + Shift + S** para capturar o terminal mostrando os resultados e os três serviços em `docker compose ps`.

Para subir apenas a lista de tarefas, execute `docker compose up --build --wait` nesta pasta e acesse [localhost:8080](http://localhost:8080). Use `docker compose down` para parar a aplicação.

## Exemplos e adaptações

- [Nginx, Node.js e Redis](https://github.com/docker/awesome-compose/tree/master/nginx-nodejs-redis) usa dois servidores Node.js atrás do Nginx. Ajustei o contador para usar o incremento atômico do Redis, adicionei uma verificação de inicialização e deixei apenas a porta local 8081 exposta.
- [Flask e Redis](https://github.com/docker/awesome-compose/tree/master/flask-redis) usa Flask para exibir um contador de visitas. Mantive a execução na porta local 8000, ajustei o contador para responder com o valor do incremento e usei os arquivos incluídos na imagem.
- Na aplicação principal, substituí o contador do primeiro exemplo por uma lista de tarefas, mantive uma instância de Node.js e adicionei um volume para persistir os dados.

O script confere se cada contador aumenta após um novo acesso. Na lista de tarefas, verifica a página, a conexão com o Redis, o cadastro, a conclusão, a persistência após recriar os contêineres e a exclusão.

## Como e onde posso aplicar o Docker nos meus projetos? Quais as vantagens?

No meu projeto de karatê, posso usar o Docker Compose para iniciar a API e o banco PostgreSQL com um comando. Isso facilita testar o cadastro de alunos, o controle de presença e o histórico de graduações. Também posso usar a mesma configuração para executar testes automatizados.

As principais vantagens são a facilidade de configurar o projeto em outro computador, o uso das mesmas versões dos serviços pela equipe e o isolamento das dependências de cada aplicação. Um volume no banco permite recriar o contêiner mantendo os dados.
