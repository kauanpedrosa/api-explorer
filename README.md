# API Explorer

Bancada de requisições HTTP que roda inteiramente no navegador, construída
com HTML, CSS e JavaScript puro (Fetch API), sem frameworks, bibliotecas ou
etapa de build.

**Demo online:** https://kauanpedrosa.github.io/api-explorer/

![Tela inicial do API Explorer](docs/screenshot.png)

> A interface da página está em inglês; esta documentação está em português.

## Problema que resolve

Ao estudar ou depurar uma API, é comum precisar enviar uma requisição rápida
e inspecionar o que voltou — status HTTP, tempo de resposta e corpo — sem
instalar uma ferramenta pesada nem escrever um script descartável. O API
Explorer oferece isso em uma única página estática: você informa método, URL,
headers e corpo, envia a requisição direto do navegador e lê a resposta
formatada na tela.

## Tecnologias

- **HTML5** — estrutura da página (`index.html`)
- **CSS3** — layout responsivo em grade, tema escuro (`styles.css`)
- **JavaScript (ES2021+)** — lógica da aplicação (`app.js`), usando apenas
  APIs nativas do navegador:
  - **Fetch API** para enviar as requisições
  - **AbortController** para o timeout de 30 segundos
  - **Performance API** (`performance.now()`) para medir a duração
  - **Clipboard API** para copiar a resposta (quando disponível)

Nenhuma dependência externa é carregada.

## Funcionalidades

- Requisições **GET, POST, PUT, PATCH e DELETE** para uma URL editável
  (apenas endereços `http://` e `https://`).
- **Headers editáveis** em formato de objeto JSON, com validação antes do
  envio: JSON malformado, valores que não sejam texto/número/booleano e
  nomes de header inválidos geram mensagem de erro específica, sem disparar
  a requisição.
- **Corpo da requisição** para POST, PUT e PATCH: JSON válido é
  re-serializado e, se nenhum `Content-Type` for informado nos headers,
  `application/json` é definido automaticamente (um `Content-Type` informado
  pelo usuário nunca é sobrescrito). Texto que não é JSON é enviado
  exatamente como digitado. GET e DELETE não enviam corpo.
- Painel de resposta com:
  - **Status HTTP** (código e texto, com destaque de cor para sucesso/erro);
  - **Duração** da requisição em milissegundos, incluindo a leitura do
    corpo da resposta;
  - **Tamanho** do corpo em bytes (com unidade legível — KB/MB — quando
    passa de 1 KB);
  - **Corpo formatado**: JSON é exibido com indentação de 2 espaços;
    respostas que não são JSON são exibidas como texto puro; resposta vazia
    é indicada como `(empty response)`.
- **Copiar resposta** para a área de transferência com o botão
  *Copy response* (habilitado apenas quando há corpo na resposta).
- Tratamento de erros distinguindo as situações:
  - entrada inválida (URL ou headers) — erro apontado antes do envio;
  - **erro HTTP (4xx/5xx)** — o corpo da resposta continua visível e o
    estado indica `HTTP ERROR`;
  - **falha de rede/CORS** — mensagem orientando verificar URL, conexão e
    permissão de origem cruzada da API;
  - **timeout** — requisições sem resposta em 30 segundos são canceladas
    com mensagem própria.
- Layout responsivo (painéis lado a lado em telas largas, empilhados em
  telas estreitas) e foco visível para navegação por teclado.

## Estrutura do projeto

```
api-explorer/
├── index.html   # Estrutura da página (formulário de requisição e painel de resposta)
├── styles.css   # Tema escuro e layout responsivo
├── app.js       # Validação, envio via Fetch API e exibição da resposta
└── README.md    # Este arquivo
```

## Requisitos

- Um navegador moderno com suporte a Fetch API e AbortController
  (qualquer navegador atual).
- Conexão com a internet para alcançar o endpoint consultado.
- O botão de copiar depende da Clipboard API, disponível em contextos
  seguros (HTTPS ou `localhost`); fora deles, a página informa
  *Copy unavailable* e o restante continua funcionando.

Não é necessário instalar nada: não há dependências nem etapa de build.

## Como executar

Abra o arquivo `index.html` diretamente no navegador.

Se preferir servir a pasta localmente (o que também habilita a Clipboard
API via `localhost`), qualquer servidor estático serve. Por exemplo, com
Python instalado:

```bash
cd api-explorer
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000` no navegador.

## Exemplos de uso

### GET simples

A página já abre preenchida com um endpoint de exemplo público:

- **Método:** `GET`
- **URL:** `https://jsonplaceholder.typicode.com/posts/1`
- **Headers:**

  ```json
  {
    "Accept": "application/json"
  }
  ```

Clique em **Send request**. O painel de resposta mostra o status HTTP, a
duração, o tamanho e o JSON retornado já formatado.

### POST com corpo JSON

- **Método:** `POST`
- **URL:** `https://jsonplaceholder.typicode.com/posts`
- **Headers:** os mesmos do exemplo anterior (o `Content-Type:
  application/json` é adicionado automaticamente porque o corpo é JSON e
  nenhum `Content-Type` foi informado)
- **Request body:**

  ```json
  {
    "title": "hello",
    "body": "primeiro teste",
    "userId": 1
  }
  ```

### Testando um erro HTTP

Aponte para um recurso inexistente, por exemplo
`GET https://jsonplaceholder.typicode.com/posts/9999`. A resposta de erro
(404) é exibida normalmente, com o estado `HTTP ERROR` — o corpo retornado
pela API não é descartado.

## Limitações

- **CORS:** as requisições saem direto do navegador, sem proxy. APIs que não
  liberam origem cruzada serão bloqueadas pelo navegador e resultarão na
  mensagem de erro de rede/CORS.
- Não há histórico de requisições, coleções salvas, autenticação assistida
  (OAuth etc.), exibição dos headers da resposta nem destaque de sintaxe do
  JSON — o escopo é uma bancada simples de envio e inspeção.
- O corpo da resposta é carregado inteiro em memória e exibido como texto;
  respostas muito grandes podem deixar a página lenta.
- Nada é salvo: ao recarregar a página, formulário e resposta voltam ao
  estado inicial.

## Segurança

A ferramenta não armazena credenciais nem envia dados para nenhum servidor
além do endpoint que você informar. Ainda assim, evite colar tokens ou
segredos reais em ambientes que você não controla — os headers digitados são
enviados para a URL informada, como em qualquer cliente HTTP.

## Autor

Kauan Pedrosa Marques da Silva — projeto de portfólio para desenvolvimento
web júnior.
