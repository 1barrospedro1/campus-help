# Guia de teste

O Campus Help é uma rede de entreajuda para estudantes do IPVC: quem tem uma dúvida pede ajuda, quem domina a UC oferece-se, falam no chat e a resposta fica guardada para os próximos.

O percurso demora menos de 10 minutos. Não é preciso instalar nada nem criar conta.

## Antes de começar

- **Endereço:** <https://campus-help-kappa.vercel.app>
- **Se a primeira página demorar:** o servidor é gratuito e adormece quando ninguém o usa. O primeiro acesso pode demorar cerca de um minuto; se aparecer um erro, carrega em **Tentar outra vez**.
- **São precisas duas janelas**, porque vais ser duas pessoas: uma normal (quem pede) e uma **anónima** (quem ajuda). Dois separadores da mesma janela não servem, porque partilham a sessão. Também podes usar o telemóvel como segunda janela.

Escolhe um par de contas. Se estiverem vários a testar ao mesmo tempo, cada um usa um par diferente:

| Par | Quem pede (janela normal) | Quem ajuda (janela anónima) | UC a usar no pedido    |
| --- | ------------------------- | --------------------------- | ---------------------- |
| 1   | `demo.ana@ipvc.pt`        | `demo.bruno@ipvc.pt`        | Programação Imperativa |
| 2   | `demo.filipe@ipvc.pt`     | `demo.diogo@ipvc.pt`        | Redes de Computadores  |
| 3   | `demo.carla@ipvc.pt`      | `demo.eva@ipvc.pt`          | Estatística            |

A password é a mesma em todas e é dada à parte, por quem te convidou para testar. Não está aqui porque este repositório é público.

As contas são partilhadas: não escrevas dados pessoais nos pedidos nem no chat.

## Percurso

### 1. Procurar antes de perguntar (1 min)

1. Entra com a conta de **quem pede**.
2. Na barra de cima, pesquisa `recursividade` e carrega em Enter.

✅ Aparece uma dúvida já resolvida, com a resposta.

### 2. Pedir ajuda (2 min)

1. Entra na **janela anónima** com a conta de **quem ajuda** e deixa-a aberta ao lado.
2. Na janela de quem pede, carrega em **+ Pedir ajuda**.
3. Escolhe a UC do teu par e escreve no título `Dúvida sobre recursividade`. Por baixo aparecem dúvidas parecidas já resolvidas.
4. Escreve uma descrição qualquer, com pelo menos uma frase, e carrega em **Publicar pedido**.

✅ Na janela de quem ajuda, o número no sino sobe sozinho, sem recarregar a página.

### 3. Oferecer e aceitar ajuda (1 min)

1. Quem ajuda abre o sino, carrega no alerta e depois em **Oferecer ajuda**.
2. Quem pede vê a oferta aparecer na página do pedido e carrega em **Aceitar ajuda**.

✅ O pedido passa a **Em curso** nas duas janelas e aparece o chat.

### 4. Falar no chat (1 min)

1. Escreve uma mensagem de cada lado.

✅ As mensagens chegam logo ao outro lado, e aparece "A escrever…" enquanto a outra pessoa escreve.

### 5. Resolver e avaliar (1 min)

1. Quem pede escreve a **Resposta final** e carrega em **Marcar como resolvido**.
2. Escolhe uma avaliação e carrega em **Avaliar**.
3. Carrega em **Campus Help**, em cima, e depois em **Ver dúvidas resolvidas**.

✅ O chat fica só de leitura e a tua dúvida já está no arquivo.

### 6. Se ainda tiveres tempo

- Usa os filtros por UC, tema e estado na página inicial.
- Em **Perfil**, muda as UCs em que a pessoa pode ajudar: são elas que decidem quem recebe os alertas.
- Repete um dos passos no telemóvel.

**No fim, responde ao [formulário](https://docs.google.com/forms/d/e/1FAIpQLSdXbSeVKaEhtANGncg5ZPshw7ocL0v4yAaqmWl0t1JcTyhnZg/viewform).** São 3 minutos e é o que mais nos ajuda.

## O que está implementado

- Conta só com email do IPVC, confirmação por email e login
- Pedidos por curso, UC e tema: criar, editar, apagar, filtrar e sugerir temas novos
- Ofertas de ajuda: oferecer, retirar, aceitar e reabrir o pedido para escolher outra pessoa
- Chat em tempo real entre quem pede e quem ajuda
- Alertas em tempo real: pedidos nas UCs que se dominam, ofertas e mudanças no pedido
- Resposta final, avaliação e arquivo pesquisável
- Perfil com as UCs em que se pode ajudar, os próprios pedidos e as ajudas dadas

## Limitações conhecidas

Já sabemos destas, não é preciso reportá-las:

- **Só há um curso**, a Licenciatura em Engenharia Informática.
- **Não dá para recuperar nem mudar a password.**
- **A pesquisa só encontra palavras completas:** `recursiv` não encontra "recursividade".
- **As mensagens do chat não geram alerta no sino** nem email: só se veem com o pedido aberto.
- **O chat é só texto**, sem imagens nem ficheiros.
- **Ao reabrir um pedido**, a pessoa seguinte vê as mensagens trocadas com a anterior. A app avisa antes.
- **Não há moderação:** os temas sugeridos ficam logo visíveis e não há forma de denunciar conteúdo.
- **Há um limite de tentativas:** 20 logins falhados, ou 100 registos, em 15 minutos a partir da mesma rede. Se aparecer "Demasiadas tentativas", usa outra rede ou espera.

Pontos e reputação, sessões de grupo e ligação ao My IPVC ou ao Moodle são ideias por validar e não estão na app.

## Para a equipa

Antes de cada sessão de testes:

1. Abrir a app uns minutos antes, para o servidor acordar.
2. Repor os dados com `npm run seed:prod -w server`, com a password das contas no `server/.env.prod` (ver [`deploy.md`](deploy.md)). Repõe os pedidos, as contas e os alertas de demonstração, e não apaga contas nem pedidos reais. **Não o correr a meio de uma sessão:** apaga o que os colegas fizeram com as contas de demonstração.
3. Dar a password aos colegas por mensagem ou no ecrã, nunca no repositório.
4. Fazer o percurso uma vez com o par 1 e voltar a repor os dados.

As perguntas do formulário estão em [`formulario-feedback.md`](formulario-feedback.md).
