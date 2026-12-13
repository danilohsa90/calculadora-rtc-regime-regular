# Publicar o motor da Receita no Render

Esta configuração hospeda a API do projeto oficial e a interface gerencial Astrotur em `/api/astrotur.html`. Os dados financeiros reais não estão no repositório público. Não há autenticação ou banco financeiro compartilhado: o usuário escolheu começar com dados no navegador e exportação de arquivos. Veja `ASTROTUR-SISTEMA.md`.

## Pelo painel

1. Acesse https://dashboard.render.com e escolha **New > Web Service**.
2. Conecte o GitHub e selecione `danilohsa90/calculadora-rtc-regime-regular`.
3. Selecione a branch `main`, Language **Docker**, Dockerfile Path `./Dockerfile`
   e nome `astrotur-rtc-api`. Deixe Root Directory e Docker Command vazios.
4. Escolha **Free** para uma primeira avaliação, confira o custo exibido e
   clique em **Deploy Web Service**. Não é necessário banco externo.
5. Quando aparecer **Live**, use o endereço fornecido pelo Render:
   - `/api/swagger-ui.html`: documentação interativa para testar a API;
   - `/api/calculadora/dados-abertos/versao`: versão da aplicação e da base.
6. Em Settings, configure Health Check Path como
   `/api/calculadora/dados-abertos/versao`.

Como alternativa, **New > Blueprint** pode ler o arquivo `render.yaml`.

## O que a configuração faz

- Compila com Java 25 e Maven já instalado na imagem oficial `maven:3-eclipse-temurin-25-noble`, sem depender do JAR de bootstrap do Maven Wrapper.
- Gera o SQLite a partir das migrações oficiais antes de empacotar.
- Copia o banco para a imagem; o perfil `offline` o consulta em modo somente leitura.
- Executa como usuário sem privilégios e escuta na variável `PORT` do Render.
- Limita o heap a 60% da memória disponível. Isso não garante que 512 MB sejam
  suficientes para qualquer carga: acompanhe os logs e o consumo.
- Não modifica regras tributárias nem substitui as alíquotas das tabelas.

## Limites e verificação

A configuração foi revisada contra o código do repositório e a disponibilidade da imagem Maven para Linux amd64 foi confirmada no Docker Hub. A construção e a
inicialização precisam ser confirmadas nos logs do Render; não houve execução
local da imagem nesta preparação. O Dockerfile pula testes durante o deploy. A primeira tentativa no Render falhou por ausência de `MavenWrapperMain`; esta versão usa `mvn` diretamente para eliminar essa dependência.
Para validar o projeto antes de uso operacional, gere o banco conforme o README
e execute `./mvnw clean test` em ambiente com Java 25.

A API original permite acesso sem login. Não envie certificados, senhas ou dados
financeiros internos para este repositório público. A interface gerencial usa importação local e não recebe a DRE no servidor. Se houver necessidade de dados compartilhados, implemente autenticação e armazenamento adequados antes de adicioná-los.

O plano gratuito tem limites e pode suspender serviços ociosos. Não é uma
garantia de disponibilidade para a operação fiscal da empresa.

O banco é reconstruído com as migrações presentes na branch implantada. Um aviso
de nova versão não atualiza o código nem o banco automaticamente. Sincronize o
fork com a Receita, confira as alterações e faça novo deploy.
