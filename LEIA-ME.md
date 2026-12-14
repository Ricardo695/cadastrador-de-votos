# Cadastrador de Votos — Eleição do Conselho Tutelar 2027 · Curuçá/PA

Controle interno da campanha. Desenvolvido por **RCMsistemas**.

O app funciona no celular e no computador, com ou sem internet. Ele tem duas partes:

- **o app**, que fica no seu GitHub (de graça, pelo GitHub Pages);
- **o servidor**, onde ficam os dados de todos, que fica no Supabase (plano grátis). Use um projeto **novo e só da campanha**, separado do Rede Protege.

---

## Parte 1 — Servidor (Supabase), uns 10 minutos

1. Entre em **supabase.com** com a sua conta. Na organização **RCMsistemas**, clique em **New project**.
   - Nome: `cadastrador-votos`
   - Região: **South America (São Paulo)**
   - Crie uma senha do banco e guarde.
2. Quando o projeto ficar pronto, abra **SQL Editor** > **New query**. Cole todo o conteúdo do arquivo `supabase/setup.sql` e clique em **Run**. A mensagem deve ser "Success". Depois rode, um de cada vez e nesta ordem, os arquivos `atualizacao-1.1.sql`, `atualizacao-1.2.sql`, `atualizacao-1.4.sql`, `atualizacao-1.5.sql`, `atualizacao-1.5-bairros.sql` , `atualizacao-1.5.1.sql` , `atualizacao-1.6.sql` , `atualizacao-1.7.sql` e `atualizacao-1.7.1.sql`.
3. Vá em **Authentication** > **Sign In / Providers** > **Email**. **Desligue** a opção **Confirm email** e salve. Ninguém recebe e-mail: o login é só por usuário e senha.
4. Vá em **Project Settings** > **API** e copie:
   - o **Project URL**, que começa com `https://` e termina em `.supabase.co`;
   - a chave **anon public**, ou **Publishable key**.

## Parte 2 — App (GitHub), uns 10 minutos

1. No GitHub (conta **Ricardo695**), clique em **New repository**.
   - Nome: `cadastrador-de-votos`
   - Marque **Public**, que é o que permite usar o GitHub Pages grátis.
2. Clique em **uploading an existing file** e arraste **todo o conteúdo** desta pasta. Envie as pastas também (css, js, vendor, icons, supabase), não a pasta de fora. Depois clique em **Commit changes**.
3. No repositório, abra `js/config.js`, clique no lápis (editar) e cole:
   - o Project URL entre as aspas de `SUPABASE_URL`;
   - a chave entre as aspas de `SUPABASE_ANON_KEY`.

   Clique em **Commit changes**. Essa chave pode ficar pública: quem protege os dados são as regras de segurança do banco.
4. Vá em **Settings** > **Pages**. Em **Branch**, escolha `main` e `/ (root)` e clique em **Save**. Em 1 ou 2 minutos aparece o link, algo como `https://ricardo695.github.io/cadastrador-de-votos/`.

## Parte 3 — Primeiro acesso (faça logo)

1. Abra o link terminado em `#primeiro-acesso` (ex.: `https://ricardo695.github.io/cadastrador-de-votos/#primeiro-acesso`). Não há mais botão na tela de entrada. Crie o seu usuário com uma senha de 4 letras ou números. Isso só funciona uma vez: quem fizer primeiro vira o administrador, por isso faça logo.
2. Em **Equipe** > **Criar acesso para a equipe**, crie o usuário e a senha de cada pessoa e mande para ela junto com o link.
3. Para instalar:
   - no celular, abra o link no Chrome e toque em **⋮** > **Adicionar à tela inicial**;
   - no computador, use o ícone de instalar na barra de endereço do Chrome ou do Edge.

---

## Como funciona

- **Sem internet:** o primeiro login precisa de internet. Depois disso, o app abre e cadastra sem sinal, e os cadastros sobem sozinhos quando a internet volta.
- **Pessoa repetida:** o celular identifica cada pessoa. Se alguém tentar cadastrar o mesmo celular, aparece "ELEITOR CADASTRADO POR (nome)".
  - Se dois aparelhos cadastrarem a mesma pessoa sem internet, isso aparece para você em **Equipe** > **Repetidos**.
  - Nome igual com celular diferente: o app pergunta se é outra pessoa.
- **O que só você tem:** painel com a meta, mapa e rotas, veículos, equipe e aparelhos, ECA, edição da página do candidato e exportação para planilha.
- **A equipe** cadastra e vê **só os cadastros que ela mesma fez**, além da página "Quem é o candidato". Ela pode **corrigir os próprios cadastros por 24 horas** depois de finalizar; depois disso, só você. Apagar e marcar "já votou" são só seus. Toda correção e toda tentativa bloqueada ficam registradas em **Equipe**.
- **O cadastro nunca se perde:** ao tocar em salvar, se faltar algum dado (ou o celular estiver errado), ele é salvo como **INCOMPLETO** e o app avisa o que falta. Basta o nome ou o celular, e a autorização da pessoa.
- **Rascunho (incompleto):** também dá para tocar em "Salvar como rascunho" de propósito. O rascunho fica aberto para quem fez até ser finalizado e não entra na contagem. No seu painel aparece "X cadastros incompletos".
- **Meta para todos:** no topo do Início (equipe) e do Painel (você): meta, quanto a pessoa conquistou e quanto **falta conquistar** somando a equipe toda. Ninguém da equipe vê os cadastros dos outros, só o número.
- **Mensagens no WhatsApp:** com a autorização da pessoa marcada no cadastro, ao finalizar aparece "Enviar boas-vindas no WhatsApp": o WhatsApp de quem cadastrou abre com o texto pronto e é só tocar em enviar (uma por vez, sem robô). Em **Mensagens no WhatsApp** ficam as listas de boas-vindas e dos lembretes (2 dias antes, 1 dia antes e no dia da eleição). A equipe só consegue mandar cada lembrete no dia dele; você pode mandar a qualquer hora para testar. Textos, número e data da eleição você muda em **Editar candidato**. Confira no edital se a mensagem do dia da votação é permitida.
- **Resultado das eleições (só você):** atalho no Painel que compara a eleição de 2023 (611 votos, fixo) com a de 2027, que você preenche quando sair o resultado.
- **Como é conhecido(a):** campo opcional (apelido) abaixo do nome completo. Na lista aparece o apelido; na ficha, o apelido e o nome completo embaixo. A busca acha pelos dois, e a mensagem do WhatsApp chama a pessoa pelo apelido.
- **Em campo agora:** no topo aparece o nome de quem está com o app aberto e com internet (dados do celular ou Wi-Fi). Some uns 2 minutos depois que a pessoa fecha o app.
- **Bloquear alguém:** em **Equipe**, toque em **Bloquear**. A pessoa sai do app na hora.
- **Senhas:** 4 letras ou números. Em **Equipe** você troca a senha de qualquer pessoa e a sua ("Trocar minha senha").
- **Localização da casa:** no celular, "Marcar pelo GPS" na porta da casa (funciona sem internet). No computador, ou se o GPS falhar, "Marcar no mapa" e toque no ponto da casa.
- **Bairros:** a Sede e a Vila de São João do Abade têm bairros próprios (Lei Municipal nº 2.206/2022). No cadastro, escreva a rua e o número em **Endereço** e, em **Bairro / interior**, digite as primeiras letras e toque no nome certo (bairro da cidade, bairro do Abade ou interior). Em **Editar localidades → Bairros** você acrescenta, renomeia ou apaga bairros.
- **Painel:** gráfico de rosca "De onde vêm os votos" (Tudo, Cidade, Abade, Interiores), que se atualiza a cada cadastro, e o botão **Cadastrar eleitor**.
- **Vai votar?** Só NÃO ou SIM. Depois: quantos votam na casa (contando a pessoa) e, desses, quantos **vão votar** no candidato. A contagem usa só o "vão votar".
- **Limites dos bairros:** os 16 bairros já vêm com um primeiro desenho, feito a partir da posição de cada bairro no OpenStreetMap. **É um rascunho:** confira e corrija em Editar localidades → Bairros → botão de mapa ao lado do bairro (toque em volta do bairro no satélite e salve). O contorno aparece colorido nos mapas, e ao marcar a casa no mapa o app já diz o bairro.
- **Lista de eleitores:** o filtro de localidades mostra tudo numa lista só: bairros da cidade "(cidade)", bairros do Abade "(Abade)" e os interiores. O filtro "Toda a equipe" mostra os cadastros de cada pessoa.
- **Mapa / Satélite:** no canto do mapa dá para trocar para a imagem de satélite, boa para achar a casa no interior.
- **Veículos (só você vê):** carro de passeio, van, micro-ônibus e ônibus, com filtro por tipo.
- **ECA:** texto consolidado do Planalto, copiado em 04/11/2026, que funciona sem internet. Quando a lei mudar, peça uma atualização.
- **Mapa sem internet:** mostra só as áreas que já foram abertas antes naquele aparelho. Abra o mapa das localidades com internet antes de ir para o interior.

## Cuidados

- **Plano grátis do Supabase:** se o projeto ficar **7 dias sem uso**, ele pausa. Para voltar, entre no supabase.com e clique em **Restore**. Os dados não se perdem.
- **Dados das pessoas (LGPD):** só cadastre quem autorizar (a caixa de autorização é obrigatória). Depois da eleição, apague os dados no Supabase.
- **No dia da eleição**, o transporte de eleitores é proibido (Resolução CONANDA 231/2022). O app não faz escala de carro para buscar eleitor.
- **Atualizações:** quando receber uma versão nova, envie os arquivos para o mesmo repositório. **Não troque o seu `js/config.js`.** Os aparelhos mostram "Nova versão do app — Atualizar agora".
