# Meta Pixel no app da AutomaLeads

Implementar em `app.automaleads.com` com o conjunto de dados **aleads** e o Pixel **1558882342729150**.

## Carregamento

1. Verificar se já existe uma instalação desse Pixel no app ou no gerenciador de tags. Manter uma única instalação.
2. Após o aceite de publicidade, carregar o código base do Meta Pixel no layout global, inicializar o ID acima uma vez e enviar `fbq('track', 'PageView')` por página. Em uma SPA, evitar repetir a visualização inicial ao escutar mudanças de rota.
3. O site salva a escolha em localStorage, que o subdomínio do app não consegue ler diretamente. Usar o consentimento do próprio app ou integrar um mecanismo compartilhado. Sem aceite, não carregar o Pixel.

## Criação de conta

Em `/criar-cadastro`, disparar o evento abaixo uma única vez quando a API confirmar a criação de uma nova conta, antes de redirecionar. Usar o estado de consentimento do app no lugar de `publicidadeAceita`.

```js
if (publicidadeAceita && typeof window.fbq === 'function') {
  window.fbq('track', 'CompleteRegistration');
}
```

O site já registra a solicitação de teste como `Lead`. Evitar repetir esse evento no app. Não enviar nome, telefone, e-mail ou senha como parâmetros.

## Validação

No Gerenciador de Eventos da Meta, abrir **aleads → Eventos de teste**. Com aceite, verificar o PageView e criar uma conta de teste. Espera-se um único CompleteRegistration. Abrir o formulário, falhar na validação, receber erro da API, entrar com conta existente ou recarregar a tela de sucesso não deve gerar cadastro. Com publicidade recusada, verificar que o Pixel não carrega.
