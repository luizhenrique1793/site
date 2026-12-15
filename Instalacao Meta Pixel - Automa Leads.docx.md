# **Instalação do Meta Pixel – automaleads.com**

Guia para o desenvolvedor: onde colar cada código, em que ordem e como testar.

**ID do pixel (conjunto de dados “aleads”):** 1558882342729150

# **1\. Os 2 blocos de código**

| Bloco | O que faz | Onde vai | Páginas |
| :---- | :---- | :---- | :---- |
| **Bloco 1 – Código base** | Carrega o pixel e registra a **visita** (PageView) | Dentro do \<head\>, o mais alto possível | **Todas** |
| **Bloco 2 – Eventos** | Dispara **Lead** (formulário e botão de teste grátis) e **Contact** (WhatsApp) | Logo antes do \</body\> | Todas (ou as que têm formulário/botões) |

**Ordem importa:** o Bloco 1 precisa carregar antes do Bloco 2\.

# **2\. Os códigos**

## **Bloco 1 – Código base (visita / PageView)**

Colar dentro do \<head\> de **todas** as páginas. O ID já está preenchido.

\<script\>  
\!function(f,b,e,v,n,t,s)  
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?  
n.callMethod.apply(n,arguments):n.queue.push(arguments)};  
if(\!f.\_fbq)f.\_fbq=n;n.push=n;n.loaded=\!0;n.version='2.0';  
n.queue=\[\];t=b.createElement(e);t.async=\!0;  
t.src=v;s=b.getElementsByTagName(e)\[0\];  
s.parentNode.insertBefore(t,s)}(window, document,'script',  
'https\://connect.facebook.net/en\_US/fbevents.js');  
fbq('init', '1558882342729150');  
fbq('track', 'PageView');  
\</script\>  
\<noscript\>\<img height="1" width="1" style="display:none"  
src="https\://www\.facebook.com/tr?id=1558882342729150\&ev=PageView\&noscript=1"  
/\>\</noscript\>

## 

## **Bloco 2 – Eventos de conversão (Lead e Contact)**

Colar logo antes do \</body\>, depois do Bloco 1\.

\<script\>  
(function () {  
  if (typeof fbq \!== 'function') return;  
   
  // Evita disparar o mesmo evento 2x na mesma visita  
  var enviados \= {};  
  function track(evento, params) {  
    var chave \= evento \+ JSON.stringify(params \|\| {});  
    if (enviados\[chave\]) return;  
    enviados\[chave\] \= true;  
    fbq('track', evento, params \|\| {});  
  }  
   
  // \--- LEAD: envio do formulário "Solicitar teste gratuito" \---  
  // Dispara quando qualquer formulário da página é enviado.  
  // (Se o form for enviado via JS sem evento "submit", use a  
  //  opção manual descrita no final deste arquivo.)  
  document.addEventListener('submit', function () {  
    track('Lead', { content\_name: 'Solicitar teste gratuito' });  
  }, true);  
   
  // \--- Cliques nos botões/links \---  
  document.addEventListener('click', function (e) {  
    var a \= e.target.closest('a');  
    if (\!a \|\| \!a.href) return;  
    var href \= a.href;  
    var texto \= (a.innerText \|\| '').trim().slice(0, 60);  
   
    // WhatsApp (Tirar uma dúvida, Solicitar orçamento etc.) \-\> Contact  
    if (href.indexOf('wa.me/') \> \-1 \|\| href.indexOf('api.whatsapp.com') \> \-1) {  
      track('Contact', { content\_name: texto \|\| 'WhatsApp' });  
    }  
   
    // "Começar teste gratuito" \-\> intenção de cadastro (Lead)  
    if (href.indexOf('app.automaleads.com/criar-cadastro') \> \-1) {  
      track('Lead', { content\_name: texto \|\| 'Começar teste gratuito' });  
    }  
  }, true);  
})();  
\</script\>

O que esse bloco dispara:

* **Lead** – quando o formulário “Solicitar teste gratuito” é enviado e quando alguém clica em “Começar teste gratuito” (link para app.automaleads.com/criar-cadastro).

* **Contact** – em qualquer clique em link de WhatsApp (wa.me).

# **3\. Onde fica no HTML**

\<html\>  
\<head\>  
  \<meta charset="utf-8"\>  
  \<title\>Automa Leads\</title\>  
   
  \<\!-- ▼▼ BLOCO 1 AQUI (código base do Pixel) ▼▼ \--\>  
  \<script\> ... fbq('init','1558882342729150'); fbq('track','PageView'); \</script\>  
  \<noscript\> ... \</noscript\>  
  \<\!-- ▲▲ fim do bloco 1 ▲▲ \--\>  
   
  \<link rel="stylesheet" href="..."\>  
\</head\>  
\<body\>  
   
  ... conteúdo do site, formulário, botões ...  
   
  \<\!-- ▼▼ BLOCO 2 AQUI (eventos Lead e Contact) ▼▼ \--\>  
  \<script\> (function(){ ... })(); \</script\>  
  \<\!-- ▲▲ fim do bloco 2 ▲▲ \--\>  
   
\</body\>  
\</html\>

# **4\. Passo a passo por plataforma**

## **HTML puro (index.html)**

Abrir o index.html e colar os blocos nos lugares da seção 3\. Se houver outras páginas .html, repetir em cada uma.

## **WordPress**

1. Instalar o plugin **WPCode** (Insert Headers and Footers).

2. Ir em **Code Snippets → Header & Footer**.

3. Colar o Bloco 1 em **Header** e o Bloco 2 em **Footer**. Salvar.

4. Se houver plugin de cache (WP Rocket, LiteSpeed etc.), **limpar o cache**.

## **Next.js (App Router – pasta app/)**

No arquivo app/layout.tsx:

import Script from 'next/script'  
   
export default function RootLayout({ children }) {  
  return (  
    \<html lang="pt-BR"\>  
      \<body\>  
        {children}  
        \<Script id="meta-pixel" strategy="afterInteractive"\>{\`  
          /\* conteúdo do BLOCO 1 – só o que está dentro de \<script\> \*/  
        \`}\</Script\>  
        \<Script id="meta-eventos" strategy="afterInteractive"\>{\`  
          /\* conteúdo do BLOCO 2 – só o que está dentro de \<script\> \*/  
        \`}\</Script\>  
      \</body\>  
    \</html\>  
  )  
}

A ordem dos dois \<Script\> garante que o Bloco 1 carrega primeiro.

## **React com Vite / Lovable / Bolt**

No index.html da raiz do projeto: Bloco 1 no \<head\> e Bloco 2 antes do \</body\>.

## **Webflow**

**Site settings → Custom code**: Bloco 1 em **Head code**, Bloco 2 em **Footer code**. Salvar e **publicar**.

## **Framer**

**Site Settings → General → Custom Code**: Bloco 1 em “End of \<head\> tag”, Bloco 2 em “End of \<body\> tag”. Publicar.

## **Google Tag Manager (se o site já usa)**

1. Criar tag **HTML personalizado** com o Bloco 1 – acionador **Initialization – All Pages**.

2. Criar tag **HTML personalizado** com o Bloco 2 – acionador **All Pages (DOM Ready)**.

3. **Enviar → Publicar**.

# **5\. Formulário “Solicitar teste gratuito” (ponto crítico)**

O Bloco 2 dispara o Lead escutando o evento submit do formulário. Verificar **como o formulário envia os dados**:

* **É um formulário HTML normal** (\<form\>) → o Bloco 2 já resolve, nada a fazer.

* **Envio é feito via JavaScript** (onClick no botão “Enviar e continuar” chamando uma API) → o disparo automático pode falhar. Nesse caso:

1. Apagar do Bloco 2 o trecho document.addEventListener('submit', ...).

2. No código do formulário, **dentro do retorno de sucesso** do envio, adicionar a linha abaixo.

fetch('/api/lead', { ... })  
  .then(() \=\> {  
    fbq('track', 'Lead', { content\_name: 'Solicitar teste gratuito' }); // ← ADICIONAR AQUI  
    // ...resto do código (redirecionar, abrir WhatsApp etc.)  
  })

Tem que ser **depois** que o envio deu certo e **antes** de qualquer redirecionamento – se a página trocar antes, o evento se perde.

# **6\. App (app.automaleads.com) – recomendado**

1. Colar o **Bloco 1** no \<head\> do app (mesma lógica da seção 4, conforme a tecnologia do app).

2. Na tela /criar-cadastro, quando o cadastro for **concluído com sucesso**, disparar:

fbq('track', 'CompleteRegistration');

Assim o Meta aprende com quem realmente criou conta, não só com quem clicou no botão.

# **7\. Publicar e testar**

1. **Publicar** o site e limpar cache, se houver.

2. No Gerenciador de Eventos do Meta, abrir o conjunto **aleads** → aba **Eventos de teste**.

3. Digitar https\://automaleads.com e clicar em **Abrir site**.

4. No site aberto: navegar (deve aparecer **PageView**), clicar no WhatsApp (**Contact**) e enviar o formulário do teste grátis (**Lead**).

5. Se algo não aparecer, usar a extensão **Meta Pixel Helper** no Chrome para ver se o pixel carregou e quais eventos dispararam.

**Testar sem AdBlock** (ou em aba anônima sem extensões) – bloqueadores impedem o pixel de carregar e parece que nada funciona.

## **Checklist final**

* Bloco 1 no \<head\> de todas as páginas

* Bloco 2 antes do \</body\>

* Formulário disparando Lead só após envio com sucesso

* PageView, Lead e Contact aparecendo em Eventos de teste

* (Opcional) Bloco 1 \+ CompleteRegistration no app

* Aviso de cookies e política de privacidade mencionando o Meta Pixel (LGPD)