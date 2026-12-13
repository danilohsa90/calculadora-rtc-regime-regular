# Astrotur — sistema de simulação gerencial

Acesso: `/api/astrotur.html`. Cálculo de uma operação na API original:
`/api/operacao.html`. Documentação da API: `/api/swagger-ui.html`.

## Módulos incluídos

1. Visão mensal: receitas, débitos, créditos, comparação de PIS/Cofins e resultado
   gerencial antes de IRPJ/CSLL, quando os tributos remanescentes estão preenchidos.
2. Receitas e despesas: estrutura de contas sem valores no servidor, importação
   de base JSON, edição de valores, novas contas, exportação CSV. Subtotal e
   detalhe de pessoal são alternativas; não há dupla contagem.
3. Créditos: CBS e IBS separados, revisão por conta, ausência de documento
   visível como pendência e excedente sem restituição automática.
4. Preços: solução do preço total com IBS/CBS por fora, preservando o resultado
   em reais, sensibilidade a créditos e meta adicional de resultado comercial.
5. Contratos municipais/intermunicipais: dados atribuídos por contrato, preço
   alvo, resultado atual, edição/exclusão e exportação CSV. Não rateia créditos
   automaticamente nem presume tratamento tributário pela categoria da rota.
6. Motor da Receita: consulta por operação na API Java real deste serviço,
   com os dados informados pelo usuário. A simulação mensal é independente.
7. Cenários nomeados: até 20 cópias locais independentes e tabela comparativa.
8. Memória: JSON de base, cenário, contratos e parâmetros, CSV e impressão.

## Primeira utilização

- O servidor entrega apenas a estrutura de contas, sem faturamento ou despesas
  reais. Importe o arquivo privado `Base_Astrotur_Setembro_2026.json` fornecido
  separadamente no chat; ele não pertence a este repositório público.
- O arquivo contém a fotografia da DRE fornecida pelo usuário. Não se sincroniza
  com Google Drive. Os créditos começam pendentes e o PIS/Cofins percentual é
  somente a hipótese da planilha; substitua pelo valor líquido efetivo.
- Na seção de créditos, informe CBS e IBS utilizáveis e a conferência fiscal.
- Preencha os demais tributos dos cenários antigo e novo, inclusive zero se
  conferido. Sem isso, o módulo de preço continua bloqueado.
- Confirme que a receita é o preço total cobrado e leia os limites do cálculo.
- Use **Salvar cenário** para a sessão atual ou **Cenários salvos** para nomear
  alternativas. Exporte JSON para backup ou para outro computador.

## Dados locais e conexão

A escolha do usuário foi iniciar com armazenamento no navegador e exportação de
arquivos. Não há contas de usuários, login, banco financeiro compartilhado ou
sincronização entre dispositivos. Limpar os dados do navegador pode apagar cópias
locais. Os dados locais usam as chaves `astrotur-system-v3` e
`astrotur-scenarios-v3`. A importação é lida com File API, sem upload financeiro.

O módulo de operação envia à API somente os dados da operação preenchidos nele.
O status usa o endpoint de versão. Não há upload de DRE, contratos, cenários,
certificado ou senha, nem métricas externas nesta interface.

## Modelo de preço e limites

O alvo é preservar o resultado em reais, mantendo custos, volume e créditos
informados constantes. Não é preservação automática da margem percentual.

Para uma base b, os débitos são b × alíquota por tributo. Os créditos utilizados
são limitados ao débito de cada tributo, sem compensar CBS contra IBS. O solver
busca a base em que b + créditos utilizáveis corresponde à receita anterior
menos PIS/Cofins e tributos remanescentes antigos, mais tributos remanescentes
novos e eventual meta comercial adicional. O preço é b + débitos de IBS/CBS.

Os demais tributos são valores líquidos fixos em reais. Este módulo agregado
não exclui ISS/ICMS da base fiscal, não modela mudanças dos custos de fornecedores,
regimes específicos, benefícios por contrato ou variações na incidência dos
tributos remanescentes com o novo preço. Assim, o percentual é uma sensibilidade
gerencial, sujeita à revisão fiscal antes de qualquer proposta ao cliente.

Os parâmetros de 2027 são editáveis e não têm atualização automática. A consulta
por operação não valida os créditos mensais da empresa. Não há emissão de notas,
DARF, recolhimento ou transmissão de apuração nesta interface.

## Verificação

- `node tests/astrotur/model.cjs`: imposto por fora, créditos por tributo,
  excedentes, sensibilidade e meta de resultado, com dados fictícios.
- Para testar a interface com DOM: `cd tests/astrotur && npm install && npm test`.
- O teste de interface cobre oito módulos, importação, rejeição de base inválida,
  proteção de texto importado, preço, contratos, cópias independentes e rascunhos.
- O banco e o motor fiscal permanecem os originais do projeto; nenhuma regra
  tributária Java foi alterada nesta implementação.
